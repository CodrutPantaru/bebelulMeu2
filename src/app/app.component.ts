import { Component, signal, inject, OnInit, OnDestroy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Header } from "./components/header/header";
import { ModalService } from './services/modal.service';
import { StorageService } from './services/storage.service';
import { GoogleDriveService } from './services/google-drive.service';
import { MeasurementService } from './services/measurement.service';
import { Child } from './models/child.model';
import { Measurement } from './models/measurement.model';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrls: ['./app.css']
})
export class AppComponent implements OnInit, OnDestroy {
  protected readonly title = signal('bebelulMeu2');
  modal = inject(ModalService);
  storage = inject(StorageService);
  googleDrive = inject(GoogleDriveService);
  measurementService = inject(MeasurementService);

  newName = '';
  newBirthDate = '';
  newSex: 'male' | 'female' = 'male';
  driveChildren = signal<Child[]>([]);
  driveMeasurements = signal<Measurement[]>([]);
  driveVaccineDoneMap = signal<Record<string, string[]>>({});
  selectedChildrenIds = signal<Set<string>>(new Set());

  private driveChildrenListener = (event: any) => {
    const children = event.detail?.children ?? [];
    if (!children.length) return;
    const measurements = event.detail?.measurements ?? [];
    const vaccineDoneMap = event.detail?.vaccineDoneMap ?? {};
    this.driveChildren.set(children);
    this.driveMeasurements.set(measurements);
    this.driveVaccineDoneMap.set(vaccineDoneMap);
    this.selectedChildrenIds.set(new Set(children.map((c: Child) => c.id)));
    this.modal.openSelectDriveChildren();
  };

  ngOnInit() {
    window.addEventListener('driveChildrenLoaded', this.driveChildrenListener);
  }

  ngOnDestroy() {
    window.removeEventListener('driveChildrenLoaded', this.driveChildrenListener);
  }

  toggleChildSelection(childId: string) {
    this.selectedChildrenIds.update(ids => {
      const newSet = new Set(ids);
      if (newSet.has(childId)) {
        newSet.delete(childId);
      } else {
        newSet.add(childId);
      }
      return newSet;
    });
  }

  confirmDriveSelection() {
    const selectedIds = this.selectedChildrenIds();
    const allDriveChildren = this.driveChildren();
    const allDriveMeasurements = this.driveMeasurements();
    const allDriveVaccines = this.driveVaccineDoneMap();
    const selectedChildren = allDriveChildren.filter(child => selectedIds.has(child.id));
    const selectedMeasurements = allDriveMeasurements.filter(m => selectedIds.has(m.childId));
    const selectedVaccines = Object.fromEntries(
      Object.entries(allDriveVaccines).filter(([childId]) => selectedIds.has(childId))
    );
    
    if (selectedChildren.length === 0) {
      alert('Selectați cel puțin un copil');
      return;
    }

    // Merge selected children with local children
    const localChildren = this.storage.children();
    const mergedChildren = [...localChildren];
    
    selectedChildren.forEach(driveChild => {
      const existsLocally = localChildren.find(local => local.id === driveChild.id);
      if (!existsLocally) {
        mergedChildren.push(driveChild);
      }
    });

    // Merge measurements for selected children, keep local data for others
    const localMeasurements = this.measurementService.getAllMeasurements()();
    const mergedMeasurements = [
      ...localMeasurements.filter(m => !selectedIds.has(m.childId)),
      ...selectedMeasurements
    ];

    // Merge vaccines for selected children
    const localVaccines = JSON.parse(localStorage.getItem('vaccines_done_by_child') || '{}');
    const mergedVaccines = { ...localVaccines };
    selectedIds.forEach(childId => {
      if (selectedVaccines[childId]) {
        mergedVaccines[childId] = selectedVaccines[childId];
      }
    });

    this.storage.saveChildren(mergedChildren);
    this.measurementService.setMeasurementsFromDrive(mergedMeasurements);
    localStorage.setItem('vaccines_done_by_child', JSON.stringify(mergedVaccines));
    this.googleDrive.syncMode.set('sync');
    this.modal.closeSelectDriveChildren();
  }

  addChild() {
    if (this.newName && this.newBirthDate && this.newSex) {
      const child: Child = {
        id: Date.now().toString(36) + Math.random().toString(36).substr(2),
        name: this.newName,
        birthDate: this.newBirthDate,
        sex: this.newSex,
        createdAt: new Date().toISOString()
      };
      this.storage.addChild(child);
      this.storage.setActiveChild(child.id);
      this.modal.closeAddChild();
      this.newName = '';
      this.newBirthDate = '';
      this.newSex = 'male';
    }
  }
}
