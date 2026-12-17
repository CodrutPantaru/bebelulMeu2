import { Injectable, signal, inject, effect } from '@angular/core';
import { Child } from '../models/child.model';
import { prepareDriveRestore, type Backup } from './drive-restore';
import { UsefulNumber, DEFAULT_USEFUL_NUMBERS_RO, DEFAULT_USEFUL_NUMBERS_EN, DEFAULT_USEFUL_NUMBERS_IT, DEFAULT_USEFUL_NUMBERS_FR, DEFAULT_USEFUL_NUMBERS_ES, DEFAULT_USEFUL_NUMBERS_DE, DEFAULT_USEFUL_NUMBERS_NL, DEFAULT_USEFUL_NUMBERS_PL, DEFAULT_USEFUL_NUMBERS_PT } from '../models/useful-number.model';
import { GoogleDriveService } from './google-drive.service';
import { MeasurementService } from './measurement.service';
import { MedicineService } from './medicine.service';
import { DiaperService } from './diaper.service';
import { DiversificareService } from './diversificare.service';
import { TeethingService } from './teething.service';
import { FeedingService } from './feeding.service';
import { FormulaService } from './formula.service';
import { SleepService } from './sleep.service';
import { TemperatureService } from './temperature.service';
import { DevelopmentService } from './development.service';
import { TreatmentService } from './treatment.service';
import { UserScopedStorageService } from './user-scoped-storage.service';
import { I18nService } from './i18n.service';
import { CareCoordinationService } from './care-coordination.service';
import { ParentCareService } from './parent-care.service';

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
  private temperatureService = inject(TemperatureService);
  private developmentService = inject(DevelopmentService);
  private treatmentService = inject(TreatmentService);
  private scopedStorage = inject(UserScopedStorageService);
  private i18nService = inject(I18nService);
  private careCoordinationService = inject(CareCoordinationService);
  private parentCareService = inject(ParentCareService);

  // Folosim semnale pentru a monitoriza copiii și copilul activ
  children = signal<Child[]>(this.loadChildren());
  activeChildId = signal<string | null>(this.loadActiveChildId());
  vaccineDoneMap = signal<Record<string, Array<{vaccineId: string, dateAdministered: string | null}>>>(this.loadVaccineDoneMap());

  constructor() {
    // Reload user-scoped data whenever auth scope changes
    effect(() => {
      this.scopedStorage.scope();
      this.children.set(this.loadChildren());
      this.activeChildId.set(this.loadActiveChildId());
      this.vaccineDoneMap.set(this.loadVaccineDoneMap());
    });

  }

  // Exposed refresh for cases when data is merged externally (e.g., guest -> user)
  reloadFromScopedStorage() {
    this.children.set(this.loadChildren());
    this.activeChildId.set(this.loadActiveChildId());
    this.vaccineDoneMap.set(this.loadVaccineDoneMap());
  }

  private getVaccineDoneMap(): Record<string, Array<{vaccineId: string, dateAdministered: string | null}>> {
    return this.vaccineDoneMap();
  }
  
  private loadVaccineDoneMap(): Record<string, Array<{vaccineId: string, dateAdministered: string | null}>> {
    try {
      const data = JSON.parse(this.scopedStorage.getItem('vaccines_done_by_child') || '{}');
      
      // Migrate from old format (array of strings) to new format (array of objects)
      const migratedData: Record<string, Array<{vaccineId: string, dateAdministered: string | null}>> = {};
      
      for (const [childId, value] of Object.entries(data)) {
        if (Array.isArray(value)) {
          // Check if it's old format (array of strings) or new format (array of objects)
          if (value.length > 0 && typeof value[0] === 'string') {
            // Old format: convert strings to objects
            migratedData[childId] = value.map((vaccineId: string) => ({
              vaccineId,
              dateAdministered: null // Will be replaced with dueDate when building vaccine entries
            }));
          } else if (value.length > 0 && typeof value[0] === 'object') {
            // New format: keep as is
            migratedData[childId] = value;
          } else {
            // Empty array
            migratedData[childId] = [];
          }
        }
      }
      
      // If data was migrated, save it back
      if (JSON.stringify(data) !== JSON.stringify(migratedData)) {
        this.scopedStorage.setItem('vaccines_done_by_child', JSON.stringify(migratedData));
      }
      
      return migratedData;
    } catch {
      return {};
    }
  }
  
  saveVaccineDoneMap(map: Record<string, Array<{vaccineId: string, dateAdministered: string | null}>>) {
    this.scopedStorage.setItem('vaccines_done_by_child', JSON.stringify(map));
    this.vaccineDoneMap.set(map);
  }

  /**
   * Save vaccine entries for reports
   */
  saveVaccineEntries(entries: any[]): void {
    this.scopedStorage.setItem('vaccine_entries', JSON.stringify(entries));
  }

  /**
   * Get vaccine entries from storage
   */
  getVaccineEntries(): any[] {
    try {
      const data = this.scopedStorage.getItem('vaccine_entries');
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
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
      return this.getDefaultNumbersByLanguage();
    } catch (err) {
      return this.getDefaultNumbersByLanguage();
    }
  }

  private getDefaultNumbersByLanguage(): UsefulNumber[] {
    const lang = this.i18nService.getLanguage();
    switch (lang) {
      case 'en':
        return DEFAULT_USEFUL_NUMBERS_EN;
      case 'it':
        return DEFAULT_USEFUL_NUMBERS_IT;
      case 'fr':
        return DEFAULT_USEFUL_NUMBERS_FR;
      case 'es':
        return DEFAULT_USEFUL_NUMBERS_ES;
      case 'de':
        return DEFAULT_USEFUL_NUMBERS_DE;
      case 'nl':
        return DEFAULT_USEFUL_NUMBERS_NL;
      case 'pl':
        return DEFAULT_USEFUL_NUMBERS_PL;
      case 'pt':
        return DEFAULT_USEFUL_NUMBERS_PT;
      case 'ro':
      default:
        return DEFAULT_USEFUL_NUMBERS_RO;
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
    this.saveUsefulNumbers(this.getDefaultNumbersByLanguage());
  }

  exportAllDataForDrive() {
    const careData = this.careCoordinationService.exportData();
    return {
      children: this.children(),
      activeChildId: this.activeChildId(),
      measurements: this.measurementService.getAllMeasurements()(),
      medicines: this.medicineService.getAll()(),
      treatments: this.treatmentService.allTreatments(),
      treatmentDoses: this.treatmentService.allDoses(),
      diapers: this.diaperService.allDiapers(),
      diaperChanges: this.diaperService.getAllDiaperChanges()(),
      foods: this.diversificareService.getFoods()(),
      childDiversificare: this.diversificareService.getChildDiversificare()(),
      childTeeth: this.teethingService.exportData(),
      feedings: this.feedingService.exportData(),
      formulas: this.formulaService.exportData(),
      sleeps: this.sleepService.exportData(),
      temperatures: this.temperatureService.getAllTemperatures()(),
      developments: this.developmentService.exportData(),
      vaccineDoneMap: this.vaccineDoneMap(),
      ...careData,
      parentCare: this.parentCareService.data(),
      exportedAt: new Date().toISOString()
    };
  }

  loadDriveDataOnly(): Promise<Partial<Backup> | null> {
    return this.googleDrive.loadFromDrive(true);
  }

  async loadFromDrive(): Promise<void> {
    await this.restoreFromDrive();
  }

  async loadFromDriveFiltered(selectedChildIds: string[]): Promise<void> {
    if (!selectedChildIds.length) throw new Error('EMPTY_DRIVE_SELECTION');
    await this.restoreFromDrive(selectedChildIds);
  }

  private async restoreFromDrive(selection?: string[]): Promise<void> {
    const scope = this.scopedStorage.scope();
    const data = await this.googleDrive.loadFromDrive(true);
    if (scope !== this.scopedStorage.scope()) throw new Error('AUTH_EXPIRED');
    if (!data) throw new Error('MISSING_DRIVE_BACKUP');

    const before = this.exportAllDataForDrive();
    const next = prepareDriveRestore(before, data, selection);
    this.applyRestore(before, next);

    if (!selection) {
      const counts = (backup: Partial<Backup>) => ({
        ...Object.fromEntries(Object.entries(backup)
          .flatMap(([key, rows]) => Array.isArray(rows) ? [[key, rows.length]] : [])),
        vaccines: Object.keys(backup.vaccineDoneMap ?? {}).length,
      });
      window.dispatchEvent(new CustomEvent('driveDataSummary', {
        detail: { local: counts(before), drive: counts(data) },
      }));
    }
  }

  private applyRestore(before: Backup, next: Backup): void {
    const undo: Array<() => void> = [];
    // Some services persist immediately, others only in a deferred Angular effect.
    // Flush the latter inside the restore so a quota failure cannot report success.
    const change = <K extends keyof Backup>(
      key: K, apply: (rows: Backup[K]) => void, deferredKey?: string,
    ) => {
      if (before[key] === next[key]) return;
      undo.push(() => {
        // A setter may fail either before or after updating its signal.
        if (this.exportAllDataForDrive()[key] !== before[key]) apply(before[key]);
      });
      apply(next[key]);
      if (deferredKey) {
        const previous = this.scopedStorage.getItem(deferredKey);
        const value = JSON.stringify(this.exportAllDataForDrive()[key]);
        this.scopedStorage.setItem(deferredKey, value);
        undo.push(() => previous === null
          ? this.scopedStorage.removeItem(deferredKey)
          : this.scopedStorage.setItem(deferredKey, previous));
      }
    };

    try {
      change('children', rows => this.saveChildren(rows));
      change('measurements', rows => this.measurementService.setMeasurementsFromDrive(rows), 'measurements_by_child');
      change('medicines', rows => this.medicineService.setMedicinesFromDrive(rows), 'medicines_cabinet');
      change('treatments', rows => this.treatmentService.setTreatmentsFromDrive(rows));
      change('treatmentDoses', rows => this.treatmentService.setDosesFromDrive(rows));
      change('diapers', rows => this.diaperService.setDiapersFromDrive(rows), 'diapers_by_child');
      change('diaperChanges', rows => this.diaperService.setDiaperChangesFromDrive(rows), 'diaper_changes');
      change('foods', rows => this.diversificareService.setFoodsFromDrive(rows), 'diversificare_foods');
      change('childDiversificare', rows => this.diversificareService.setChildDiversificareFromDrive(rows), 'diversificare_records');
      change('childTeeth', rows => this.teethingService.importData(rows), 'child_teeth');
      change('feedings', rows => this.feedingService.setFeedingsFromDrive(rows), 'feedings_by_child');
      change('formulas', rows => this.formulaService.setFormulaFromDrive(rows), 'formula_by_child');
      change('sleeps', rows => this.sleepService.setFromDrive(rows));
      change('temperatures', rows => this.temperatureService.setTemperaturesFromDrive(rows), 'temperatures_by_child');
      change('developments', rows => this.developmentService.importData(rows), 'child_milestones');
      change('vaccineDoneMap', map => this.saveVaccineDoneMap(map));
      change('familyMembers', familyMembers => this.careCoordinationService.setFromDrive({ familyMembers }));
      change('shiftHandoffs', shiftHandoffs => this.careCoordinationService.setFromDrive({ shiftHandoffs }));
      change('pediatricVisits', pediatricVisits => this.careCoordinationService.setFromDrive({ pediatricVisits }));
      change('activeCaregiverId', id => this.careCoordinationService.setActiveCaregiver(id));
      change('parentCare', rows => this.parentCareService.replaceData(rows));
      change('activeChildId', id => this.setActiveChild(id));
    } catch (error) {
      const failures = [error];
      for (const restore of undo.reverse()) {
        try { restore(); } catch (failure) { failures.push(failure); }
      }
      if (failures.length > 1) throw new AggregateError(failures, 'DRIVE_ROLLBACK_FAILED');
      throw error;
    }
  }

  // Quick Feeding Preferences
  getDefaultFeedingType(): 'breastmilk' | 'pumped' | 'formula' {
    try {
      const stored = this.scopedStorage.getItem('quick_feeding_default_type');
      if (stored && ['breastmilk', 'pumped', 'formula'].includes(stored)) {
        return stored as 'breastmilk' | 'pumped' | 'formula';
      }
    } catch (err) {
      // Ignore errors
    }
    return 'breastmilk'; // Default
  }

  setDefaultFeedingType(type: 'breastmilk' | 'pumped' | 'formula') {
    this.scopedStorage.setItem('quick_feeding_default_type', type);
  }

  // Report preferences (AppReports)
  getReportPrefs(): any | null {
    try {
      const raw = this.scopedStorage.getItem('report_prefs');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  saveReportPrefs(prefs: any): void {
    try {
      this.scopedStorage.setItem('report_prefs', JSON.stringify(prefs));
    } catch {
      // ignore storage errors
    }
  }
}
