import { Component, signal, inject, OnInit, OnDestroy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ModalService } from './services/modal.service';
import { StorageService } from './services/storage.service';
import { GoogleDriveService } from './services/google-drive.service';
import { MeasurementService } from './services/measurement.service';
import { MedicineService } from './services/medicine.service';
import { DiaperService } from './services/diaper.service';
import { DiversificareService } from './services/diversificare.service';
import { TeethingService } from './services/teething.service';
import { Child } from './models/child.model';
import { Measurement } from './models/measurement.model';
import { Medicine } from './models/medicine.model';
import { Diaper } from './models/diaper.model';
import { FoodItem, ChildDiversificare } from './models/diversificare.model';
import { ChildTooth } from './models/tooth.model';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrls: ['./app.css']
})
export class AppComponent implements OnInit, OnDestroy {
  protected readonly title = signal('bebelulMeu2');
  modal = inject(ModalService);
  storage = inject(StorageService);
  googleDrive = inject(GoogleDriveService);
  measurementService = inject(MeasurementService);
  medicineService = inject(MedicineService);
  diaperService = inject(DiaperService);
  diversificareService = inject(DiversificareService);
  teethingService = inject(TeethingService);

  newName = '';
  newBirthDate = '';
  newSex: 'male' | 'female' = 'male';

  driveChildren = signal<Child[]>([]);
  driveMeasurements = signal<Measurement[]>([]);
  driveVaccineDoneMap = signal<Record<string, string[]>>({});
  driveActiveChildId = signal<string | null>(null);
  driveMedicines = signal<Medicine[]>([]);
  driveDiapers = signal<Diaper[]>([]);
  driveFoods = signal<FoodItem[]>([]);
  driveChildDiversificare = signal<ChildDiversificare[]>([]);
  driveChildTeeth = signal<ChildTooth[]>([]);

  private driveDataListener = (event: any) => {
    const detail = event.detail || {};
    this.driveChildren.set(detail.children || []);
    this.driveMeasurements.set((detail.measurements || []).map((m: any) => ({ ...m, date: new Date(m.date) })));
    this.driveVaccineDoneMap.set(detail.vaccineDoneMap || {});
    this.driveActiveChildId.set(detail.activeChildId || null);
    this.driveMedicines.set(detail.medicines || []);

    const localHasData =
      this.storage.children().length > 0 ||
      this.measurementService.getAllMeasurements()().length > 0 ||
      Object.keys(this.getLocalVaccines()).length > 0 ||
      this.medicineService.getAll()().length > 0;

    if (localHasData) {
      this.modal.openSyncMode();
    } else {
      this.applySyncChoice('drive');
    }
  };

  ngOnInit() {
    window.addEventListener('driveSyncData', this.driveDataListener);
  }

  ngOnDestroy() {
    window.removeEventListener('driveSyncData', this.driveDataListener);
  }

  addChild() {
    if (this.newName && this.newBirthDate && this.newSex) {
      const child: Child = {
        id: Date.now().toString(36) + Math.random().toString(36).substr(2),
        name: this.newName,
        birthDate: this.newBirthDate,
        sex: this.newSex,
        createdAt: new Date().toISOString(),
        lastModified: new Date().toISOString()
      };
      this.storage.addChild(child);
      this.storage.setActiveChild(child.id);
      this.modal.closeAddChild();
      this.newName = '';
      this.newBirthDate = '';
      this.newSex = 'male';
    }
  }

  applySyncChoice(choice: 'drive' | 'local' | 'merge') {
    const driveChildren = this.driveChildren();
    const driveMeasurements = this.driveMeasurements();
    const driveVaccines = this.driveVaccineDoneMap();
    const driveMedicines = this.driveMedicines();
    const driveActive = this.driveActiveChildId();

    const localChildren = this.storage.children();
    const localMeasurements = this.measurementService.getAllMeasurements()();
    const localVaccines = this.getLocalVaccines();
    const localMedicines = this.medicineService.getAll()();
    const localActive = this.storage.activeChildId();

    if (choice === 'drive') {
      this.persistSyncResult(driveChildren, driveMeasurements, driveVaccines, driveMedicines, driveActive ?? driveChildren[0]?.id ?? null);
      return;
    }

    if (choice === 'local') {
      this.persistSyncResult(localChildren, localMeasurements, localVaccines, localMedicines, localActive ?? localChildren[0]?.id ?? null);
      return;
    }

    // merge by latest child.lastModified
    const { mergedChildren, winnerByChild } = this.mergeChildrenByRecency(localChildren, driveChildren);

    const mergedMeasurements: Measurement[] = [];
    mergedChildren.forEach(child => {
      const winner = winnerByChild[child.id];
      if (winner === 'drive') {
        mergedMeasurements.push(...driveMeasurements.filter(m => m.childId === child.id));
      } else {
        mergedMeasurements.push(...localMeasurements.filter(m => m.childId === child.id));
      }
    });

    const mergedVaccines: Record<string, string[]> = {};
    mergedChildren.forEach(child => {
      const winner = winnerByChild[child.id];
      mergedVaccines[child.id] = winner === 'drive'
        ? (driveVaccines[child.id] || [])
        : (localVaccines[child.id] || []);
    });

    const mergedMedicines = this.mergeMedicinesByRecency(localMedicines, driveMedicines);

    const mergedActive = localActive || driveActive || (mergedChildren[0]?.id ?? null);
    this.persistSyncResult(mergedChildren, mergedMeasurements, mergedVaccines, mergedMedicines, mergedActive);
  }

  private mergeChildrenByRecency(localChildren: Child[], driveChildren: Child[]) {
    const mergedChildren: Child[] = [];
    const winnerByChild: Record<string, 'local' | 'drive'> = {};
    const ids = new Set<string>([...localChildren.map(c => c.id), ...driveChildren.map(c => c.id)]);

    ids.forEach(id => {
      const localChild = localChildren.find(c => c.id === id);
      const driveChild = driveChildren.find(c => c.id === id);

      if (localChild && !driveChild) {
        mergedChildren.push(localChild);
        winnerByChild[id] = 'local';
        return;
      }
      if (!localChild && driveChild) {
        mergedChildren.push(driveChild);
        winnerByChild[id] = 'drive';
        return;
      }
      if (localChild && driveChild) {
        const localTs = new Date(localChild.lastModified || localChild.createdAt).getTime();
        const driveTs = new Date(driveChild.lastModified || driveChild.createdAt).getTime();
        if (driveTs > localTs) {
          mergedChildren.push(driveChild);
          winnerByChild[id] = 'drive';
        } else {
          mergedChildren.push(localChild);
          winnerByChild[id] = 'local';
        }
      }
    });

    return { mergedChildren, winnerByChild };
  }

  private persistSyncResult(children: Child[], measurements: Measurement[], vaccines: Record<string, string[]>, medicines: Medicine[], activeChildId: string | null) {
    this.storage.saveChildren(children);
    this.measurementService.setMeasurementsFromDrive(measurements);
    localStorage.setItem('vaccines_done_by_child', JSON.stringify(vaccines));
    this.medicineService.setMedicinesFromDrive(medicines);
    if (activeChildId) {
      this.storage.setActiveChild(activeChildId);
    }
    this.googleDrive.syncMode.set('sync');
    this.modal.closeSyncMode();
  }

  private mergeMedicinesByRecency(localMeds: Medicine[], driveMeds: Medicine[]) {
    const byId = new Map<string, Medicine>();
    const all = [...localMeds, ...driveMeds];
    all.forEach(med => {
      const existing = byId.get(med.id);
      if (!existing) {
        byId.set(med.id, med);
        return;
      }
      const currentTs = new Date(existing.lastModified || existing.openedAt).getTime();
      const incomingTs = new Date(med.lastModified || med.openedAt).getTime();
      if (incomingTs > currentTs) {
        byId.set(med.id, med);
      }
    });
    return Array.from(byId.values());
  }

  private getLocalVaccines(): Record<string, string[]> {
    try {
      return JSON.parse(localStorage.getItem('vaccines_done_by_child') || '{}');
    } catch {
      return {};
    }
  }
}
