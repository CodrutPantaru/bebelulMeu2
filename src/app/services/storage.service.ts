import { Injectable, signal, inject, effect } from '@angular/core';
import { Child } from '../models/child.model';
import { Measurement } from '../models/measurement.model';
import { Medicine } from '../models/medicine.model';
import { Diaper } from '../models/diaper.model';
import { FoodItem, ChildDiversificare } from '../models/diversificare.model';
import { ChildTooth } from '../models/tooth.model';
import { FeedingEntry } from '../models/feeding.model';
import { FormulaStock } from '../models/formula.model';
import { GoogleDriveService } from './google-drive.service';
import { MeasurementService } from './measurement.service';
import { MedicineService } from './medicine.service';
import { DiaperService } from './diaper.service';
import { DiversificareService } from './diversificare.service';
import { TeethingService } from './teething.service';
import { FeedingService } from './feeding.service';
import { FormulaService } from './formula.service';

export interface StorageData {
  children: Child[];
  activeChildId: string | null;
}

@Injectable({ providedIn: 'root' })
export class StorageService {
  private googleDrive = inject(GoogleDriveService);
  private measurementService = inject(MeasurementService);
  private medicineService = inject(MedicineService);
  private diaperService = inject(DiaperService);
  private diversificareService = inject(DiversificareService);
  private teethingService = inject(TeethingService);
  private feedingService = inject(FeedingService);
  private formulaService = inject(FormulaService);

  // Folosim semnale pentru a monitoriza copiii și copilul activ
  children = signal<Child[]>(this.loadChildren());
  activeChildId = signal<string | null>(this.loadActiveChildId());

  constructor() {
    // Auto-sync to Drive when in sync mode and data changes
    effect(() => {
      const syncMode = this.googleDrive.syncMode();
      const isLoggedIn = this.googleDrive.isLoggedIn();
      const children = this.children();
      const activeChildId = this.activeChildId();
      const measurements = this.measurementService.getAllMeasurements()();
      const vaccineDoneMap = this.getVaccineDoneMap();
      const medicines = this.medicineService.getAll()();
      const diapers = this.diaperService.allDiapers();
      const foods = this.diversificareService.getFoods()();
      const childDiversificare = this.diversificareService.getChildDiversificare()();
      const childTeeth = this.teethingService.exportData();
      const feedings = this.feedingService.exportData();
      const formulas = this.formulaService.exportData();
      
      if (syncMode === 'sync' && isLoggedIn && children.length > 0) {
        // Debounce syncing to avoid excessive API calls
        const timeout = setTimeout(() => {
          this.autoSyncToDrive(children, activeChildId, measurements, vaccineDoneMap, medicines, diapers, foods, childDiversificare, childTeeth, feedings, formulas);
        }, 500);
        
        return () => clearTimeout(timeout);
      }
      return () => {};
    });
  }

  private getVaccineDoneMap(): Record<string, string[]> {
    try {
      return JSON.parse(localStorage.getItem('vaccines_done_by_child') || '{}');
    } catch {
      return {};
    }
  }

  private async autoSyncToDrive(children: Child[], activeChildId: string | null, measurements: Measurement[], vaccineDoneMap: Record<string, string[]>, medicines: Medicine[], diapers: Diaper[], foods: FoodItem[], childDiversificare: ChildDiversificare[], childTeeth: ChildTooth[], feedings: FeedingEntry[], formulas: FormulaStock[]) {
    try {
      const data = {
        children,
        activeChildId,
        measurements,
        vaccineDoneMap,
        medicines,
        diapers,
        foods,
        childDiversificare,
        childTeeth,
        feedings,
        formulas
      };
      console.log('📤 Syncing to Google Drive...', { measurements: measurements.length, diapers: diapers.length, foods: foods.length, feedings: feedings.length });
      await this.googleDrive.syncToDrive(data);
      console.log('✅ Sync completed successfully');
    } catch (err) {
      console.error('❌ Auto-sync failed:', err);
    }
  }

  private loadChildren(): Child[] {
    const data = JSON.parse(localStorage.getItem('baby_app_data') || '{"children":[],"activeChildId":null}') as StorageData;
    const now = new Date().toISOString();
    return (data.children || []).map(child => ({
      ...child,
      lastModified: child.lastModified || child.createdAt || now
    }));
  }

  private loadActiveChildId(): string | null {
    const data = JSON.parse(localStorage.getItem('baby_app_data') || '{"children":[],"activeChildId":null}') as StorageData;
    return data.activeChildId || null;
  }

  saveChildren(children: Child[]) {
    const now = new Date().toISOString();
    const normalized = children.map(child => ({
      ...child,
      lastModified: child.lastModified || child.createdAt || now
    }));
    const data = this.getData();
    data.children = normalized;
    localStorage.setItem('baby_app_data', JSON.stringify(data));
    this.children.set(normalized);
  }

  addChild(child: Child) {
    const now = new Date().toISOString();
    const children = this.children();
    children.push({ ...child, lastModified: now });
    this.saveChildren(children);
  }

  updateChild(childId: string, child: Child) {
    const children = this.children();
    const index = children.findIndex(c => c.id === childId);
    if (index !== -1) {
      children[index] = { ...child, lastModified: new Date().toISOString() };
      this.saveChildren(children);
    }
  }

  deleteChild(childId: string) {
    const children = this.children().filter(c => c.id !== childId);
    this.saveChildren(children);

    // Purge related data
    this.measurementService.deleteByChild(childId);
    this.diaperService.deleteByChild(childId);
    this.diversificareService.deleteByChild(childId);
    this.teethingService.deleteByChild(childId);
    this.feedingService.deleteByChild(childId);
    this.removeVaccinesForChild(childId);
    // Formula/medicines are global, no per-child data to purge
    
    // If deleted child was active, switch to another
    if (this.activeChildId() === childId) {
      this.setActiveChild(children.length > 0 ? children[0].id : null);
    }
  }

  getChild(childId: string): Child | undefined {
    return this.children().find(c => c.id === childId);
  }

  setActiveChild(childId: string | null) {
    const data = this.getData();
    data.activeChildId = childId;
    localStorage.setItem('baby_app_data', JSON.stringify(data));
    this.activeChildId.set(childId);
  }

  getActiveChild(): Child | undefined {
    const id = this.activeChildId();
    return id ? this.getChild(id) : undefined;
  }

  private getData(): StorageData {
    return JSON.parse(localStorage.getItem('baby_app_data') || '{"children":[],"activeChildId":null}') as StorageData;
  }

  private removeVaccinesForChild(childId: string) {
    try {
      const map = this.getVaccineDoneMap();
      if (map[childId]) {
        delete map[childId];
        localStorage.setItem('vaccines_done_by_child', JSON.stringify(map));
      }
    } catch (err) {
      console.error('Failed to remove vaccines for child', err);
    }
  }

  hasChildren(): boolean {
    return this.children().length > 0;
  }

  // Legacy support for single child (BabyProfile)
  saveProfile(profile: { name: string; birthDate: string; sex?: 'male' | 'female' }) {
    const child: Child = {
      id: this.generateId(),
      name: profile.name,
      birthDate: profile.birthDate,
      sex: profile.sex || 'male',
      createdAt: new Date().toISOString(),
      lastModified: new Date().toISOString()
    };
    this.addChild(child);
    this.setActiveChild(child.id);
  }

  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }
}