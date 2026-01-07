import { Injectable, signal, inject, effect } from '@angular/core';
import { Child } from '../models/child.model';
import { Measurement } from '../models/measurement.model';
import { Medicine } from '../models/medicine.model';
import { Diaper } from '../models/diaper.model';
import { FoodItem, ChildDiversificare } from '../models/diversificare.model';
import { ChildTooth } from '../models/tooth.model';
import { FeedingEntry } from '../models/feeding.model';
import { FormulaStock } from '../models/formula.model';
import { SleepEntry } from '../models/sleep.model';
import { ChildMilestone } from '../models/development.model';
import { Treatment, TreatmentDose } from '../models/treatment.model';
import { UsefulNumber, DEFAULT_USEFUL_NUMBERS } from '../models/useful-number.model';
import { GoogleDriveService } from './google-drive.service';
import { MeasurementService } from './measurement.service';
import { MedicineService } from './medicine.service';
import { DiaperService } from './diaper.service';
import { DiversificareService } from './diversificare.service';
import { TeethingService } from './teething.service';
import { FeedingService } from './feeding.service';
import { FormulaService } from './formula.service';
import { SleepService } from './sleep.service';
import { DevelopmentService } from './development.service';
import { TreatmentService } from './treatment.service';
import { UserScopedStorageService } from './user-scoped-storage.service';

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
  private sleepService = inject(SleepService);
  private developmentService = inject(DevelopmentService);
  private treatmentService = inject(TreatmentService);
  private scopedStorage = inject(UserScopedStorageService);

  // Folosim semnale pentru a monitoriza copiii și copilul activ
  children = signal<Child[]>(this.loadChildren());
  activeChildId = signal<string | null>(this.loadActiveChildId());
  vaccineDoneMap = signal<Record<string, string[]>>(this.loadVaccineDoneMap());

  constructor() {
    // Reload user-scoped data whenever auth scope changes
    effect(() => {
      this.scopedStorage.scope();
      this.children.set(this.loadChildren());
      this.activeChildId.set(this.loadActiveChildId());
      this.vaccineDoneMap.set(this.loadVaccineDoneMap());
    });

    // Auto-sync to Drive when in sync mode and data changes
    effect(() => {
      const syncMode = this.googleDrive.syncMode();
      const isLoggedIn = this.googleDrive.isLoggedIn();
      const children = this.children();
      const measurements = this.measurementService.getAllMeasurements()();
      const vaccineDoneMap = this.vaccineDoneMap();
      const medicines = this.medicineService.getAll()();
      const diapers = this.diaperService.allDiapers();
      const foods = this.diversificareService.getFoods()();
      const childDiversificare = this.diversificareService.getChildDiversificare()();
      const childTeeth = this.teethingService.getAllChildTeeth();
      const feedings = this.feedingService.allFeedings();
      const formulas = this.formulaService.allFormula();
      const sleeps = this.sleepService.getAllSleep();
      const developments = this.developmentService.getAllDevelopments();
      const treatments = this.treatmentService.allTreatments();
      const treatmentDoses = this.treatmentService.allDoses();
      if (syncMode === 'sync' && isLoggedIn) {
        // Debounce syncing to avoid excessive API calls
        const timeout = setTimeout(() => {
          this.autoSyncToDrive(children, measurements, vaccineDoneMap, medicines, diapers, foods, childDiversificare, childTeeth, feedings, formulas, sleeps, developments, treatments, treatmentDoses);
        }, 1500);
        
        return () => clearTimeout(timeout);
      }
      return () => {};
    });
  }

  private getVaccineDoneMap(): Record<string, string[]> {
    return this.vaccineDoneMap();
  }
  
  private loadVaccineDoneMap(): Record<string, string[]> {
    try {
      return JSON.parse(this.scopedStorage.getItem('vaccines_done_by_child') || '{}');
    } catch {
      return {};
    }
  }
  
  saveVaccineDoneMap(map: Record<string, string[]>) {
    this.scopedStorage.setItem('vaccines_done_by_child', JSON.stringify(map));
    this.vaccineDoneMap.set(map);
  }

  private async autoSyncToDrive(children: Child[], measurements: Measurement[], vaccineDoneMap: Record<string, string[]>, medicines: Medicine[], diapers: Diaper[], foods: FoodItem[], childDiversificare: ChildDiversificare[], childTeeth: ChildTooth[], feedings: FeedingEntry[], formulas: FormulaStock[], sleeps: SleepEntry[], developments: ChildMilestone[], treatments: Treatment[], treatmentDoses: TreatmentDose[]) {
    try {
      const data = {
        children,
        measurements,
        vaccineDoneMap,
        medicines,
        diapers,
        foods,
        childDiversificare,
        childTeeth,
        feedings,
        formulas,
        sleeps,
        developments,
        treatments,
        treatmentDoses
      };
      await this.googleDrive.syncToDrive(data);
    } catch (err) {
      // Sync failed
    }
  }

  private loadChildren(): Child[] {
    const raw = this.scopedStorage.getItem('baby_app_data') || '{"children":[],"activeChildId":null}';
    const data = JSON.parse(raw) as StorageData;
    const now = new Date().toISOString();
    return (data.children || []).map(child => ({
      ...child,
      lastModified: child.lastModified || child.createdAt || now
    }));
  }

  private loadActiveChildId(): string | null {
    const raw = this.scopedStorage.getItem('baby_app_data') || '{"children":[],"activeChildId":null}';
    const data = JSON.parse(raw) as StorageData;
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
    this.scopedStorage.setItem('baby_app_data', JSON.stringify(data));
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
    this.scopedStorage.setItem('baby_app_data', JSON.stringify(data));
    this.activeChildId.set(childId);
  }

  getActiveChild(): Child | undefined {
    const id = this.activeChildId();
    return id ? this.getChild(id) : undefined;
  }

  private getData(): StorageData {
    const raw = this.scopedStorage.getItem('baby_app_data') || '{"children":[],"activeChildId":null}';
    return JSON.parse(raw) as StorageData;
  }

  private removeVaccinesForChild(childId: string) {
    try {
      const map = this.getVaccineDoneMap();
      if (map[childId]) {
        delete map[childId];
        this.saveVaccineDoneMap(map);
      }
    } catch (err) {
      // Failed to remove vaccines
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

  // Useful Numbers Management
  getUsefulNumbers(): UsefulNumber[] {
    try {
      const storedScoped = this.scopedStorage.getItem('useful_numbers');
      if (storedScoped) {
        return JSON.parse(storedScoped);
      }
      const stored = localStorage.getItem('useful_numbers');
      if (stored) {
        return JSON.parse(stored);
      }
      return DEFAULT_USEFUL_NUMBERS;
    } catch (err) {
      return DEFAULT_USEFUL_NUMBERS;
    }
  }

  saveUsefulNumbers(numbers: UsefulNumber[]): void {
    try {
      this.scopedStorage.setItem('useful_numbers', JSON.stringify(numbers));
    } catch (err) {
      // Failed to save
    }
  }

  addUsefulNumber(number: Omit<UsefulNumber, 'id' | 'createdAt'>): UsefulNumber {
    const newNumber: UsefulNumber = {
      ...number,
      id: this.generateId(),
      createdAt: new Date().toISOString()
    };
    const numbers = this.getUsefulNumbers();
    numbers.push(newNumber);
    this.saveUsefulNumbers(numbers);
    return newNumber;
  }

  updateUsefulNumber(id: string, updates: Partial<UsefulNumber>): void {
    const numbers = this.getUsefulNumbers();
    const index = numbers.findIndex(n => n.id === id);
    if (index !== -1) {
      numbers[index] = { ...numbers[index], ...updates };
      this.saveUsefulNumbers(numbers);
    }
  }

  deleteUsefulNumber(id: string): void {
    const numbers = this.getUsefulNumbers();
    const filtered = numbers.filter(n => n.id !== id);
    this.saveUsefulNumbers(filtered);
  }

  resetUsefulNumbers(): void {
    this.saveUsefulNumbers(DEFAULT_USEFUL_NUMBERS);
  }

  async loadDriveDataOnly(): Promise<any | null> {
    try {
      const data = await this.googleDrive.loadFromDrive(true);
      return data;
    } catch (_err) {
      return null;
    }
  }

  async loadFromDrive(): Promise<void> {
    try {
      const localSummary = {
        children: this.children().length,
        measurements: this.measurementService.getAllMeasurements()().length,
        medicines: this.medicineService.getAll()().length,
        treatments: this.treatmentService.allTreatments().length,
        treatmentDoses: this.treatmentService.allDoses().length,
        diapers: this.diaperService.allDiapers().length,
        foods: this.diversificareService.getFoods()().length,
        childDiversificare: this.diversificareService.getChildDiversificare()().length,
        childTeeth: this.teethingService.exportData().length,
        feedings: this.feedingService.exportData().length,
        formulas: this.formulaService.exportData().length,
        sleeps: this.sleepService.exportData().length,
        developments: this.developmentService.exportData().length,
        vaccines: Object.keys(this.getVaccineDoneMap()).length
      };

      const data = await this.googleDrive.loadFromDrive(true);
      if (!data) {
        return;
      }

      // Load children and activeChildId
      if (data.children && Array.isArray(data.children)) {
        this.saveChildren(data.children);
      }
      if (data.activeChildId) {
        this.setActiveChild(data.activeChildId);
      }

      // Load measurements
      if (data.measurements && Array.isArray(data.measurements)) {
        this.measurementService.setMeasurementsFromDrive(data.measurements);
      }

      // Load medicines
      if (data.medicines && Array.isArray(data.medicines)) {
        this.medicineService.setMedicinesFromDrive(data.medicines);
      }

      if (data.treatments && Array.isArray(data.treatments)) {
        this.treatmentService.setTreatmentsFromDrive(data.treatments);
      }

      if (data.treatmentDoses && Array.isArray(data.treatmentDoses)) {
        this.treatmentService.setDosesFromDrive(data.treatmentDoses);
      }

      // Load diapers
      if (data.diapers && Array.isArray(data.diapers)) {
        this.diaperService.setDiapersFromDrive(data.diapers);
      }

      // Load diversificare foods
      if (data.foods && Array.isArray(data.foods)) {
        this.diversificareService.setFoodsFromDrive(data.foods);
      }

      // Load diversificare child records
      if (data.childDiversificare && Array.isArray(data.childDiversificare)) {
        this.diversificareService.setChildDiversificareFromDrive(data.childDiversificare);
      }

      // Load teething
      if (data.childTeeth && Array.isArray(data.childTeeth)) {
        this.teethingService.importData(data.childTeeth);
      }

      // Load feedings
      if (data.feedings && Array.isArray(data.feedings)) {
        this.feedingService.setFeedingsFromDrive(data.feedings);
      }

      // Load formulas
      if (data.formulas && Array.isArray(data.formulas)) {
        this.formulaService.setFormulaFromDrive(data.formulas);
      }

      // Load sleeps
      if (data.sleeps && Array.isArray(data.sleeps)) {
        this.sleepService.setFromDrive(data.sleeps);
      }

      // Load developments
      if (data.developments && Array.isArray(data.developments)) {
        this.developmentService.importData(data.developments);
      }

      // Load vaccine records
      if (data.vaccineDoneMap && typeof data.vaccineDoneMap === 'object') {
        this.saveVaccineDoneMap(data.vaccineDoneMap);
      }

      const driveSummary = {
        children: (data.children || []).length,
        measurements: (data.measurements || []).length,
        medicines: (data.medicines || []).length,
        treatments: (data.treatments || []).length,
        treatmentDoses: (data.treatmentDoses || []).length,
        diapers: (data.diapers || []).length,
        foods: (data.foods || []).length,
        childDiversificare: (data.childDiversificare || []).length,
        childTeeth: (data.childTeeth || []).length,
        feedings: (data.feedings || []).length,
        formulas: (data.formulas || []).length,
        sleeps: (data.sleeps || []).length,
        developments: (data.developments || []).length,
        vaccines: data.vaccineDoneMap ? Object.keys(data.vaccineDoneMap).length : 0
      };

      window.dispatchEvent(new CustomEvent('driveDataSummary', { detail: { local: localSummary, drive: driveSummary } }));
    } catch (err) {
      // Failed to load from Drive
    }
  }
}