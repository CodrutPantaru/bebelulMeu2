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

  exportAllDataForDrive(): any {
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
      exportedAt: new Date().toISOString()
    };
  }

  async loadDriveDataOnly(): Promise<any | null> {
    try {
      const data = await this.googleDrive.loadFromDrive(true);
      return data;
    } catch (err) {
      console.error('Error loading Drive data:', err);
      throw err;  // Re-throw to let the global error handler catch it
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
        temperatures: this.temperatureService.getAllTemperatures()().length,
        diaperChanges: this.diaperService.getAllDiaperChanges()().length,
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

      // Load diaper changes
      if (data.diaperChanges && Array.isArray(data.diaperChanges)) {
        this.diaperService.setDiaperChangesFromDrive(data.diaperChanges);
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

      // Load temperatures
      if (data.temperatures && Array.isArray(data.temperatures)) {
        this.temperatureService.setTemperaturesFromDrive(data.temperatures);
      }

      // Load developments
      if (data.developments && Array.isArray(data.developments)) {
        this.developmentService.importData(data.developments);
      }

      // Load vaccine records
      if (data.vaccineDoneMap && typeof data.vaccineDoneMap === 'object') {
        this.saveVaccineDoneMap(data.vaccineDoneMap);
      }

      if (data.familyMembers || data.shiftHandoffs || data.pediatricVisits) {
        this.careCoordinationService.setFromDrive({
          familyMembers: data.familyMembers,
          activeCaregiverId: data.activeCaregiverId,
          shiftHandoffs: data.shiftHandoffs,
          pediatricVisits: data.pediatricVisits,
        });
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
        temperatures: (data.temperatures || []).length,
        diaperChanges: (data.diaperChanges || []).length,
        developments: (data.developments || []).length,
        vaccines: data.vaccineDoneMap ? Object.keys(data.vaccineDoneMap).length : 0
      };

      window.dispatchEvent(new CustomEvent('driveDataSummary', { detail: { local: localSummary, drive: driveSummary } }));
    } catch (err) {
      // Failed to load from Drive
    }
  }

  async loadFromDriveFiltered(selectedChildIds: string[]): Promise<void> {
    let data: any;
    try {
      data = await this.googleDrive.loadFromDrive(true);
      if (!data) {
        return;
      }
    } catch (err) {
      console.error('Error loading data from Drive:', err);
      throw err;
    }

    try {
      // Filter children
      const filteredChildren = (data.children || []).filter((c: any) => selectedChildIds.includes(c.id));
      
      // Load filtered children
      if (filteredChildren.length > 0) {
        // Merge with existing children (keep those not in Drive)
        const existingChildren = this.children();
        const mergedChildren = [...existingChildren];
        
        for (const driveChild of filteredChildren) {
          const existingIndex = mergedChildren.findIndex(c => c.id === driveChild.id);
          if (existingIndex >= 0) {
            mergedChildren[existingIndex] = driveChild;
          } else {
            mergedChildren.push(driveChild);
          }
        }
        
        this.saveChildren(mergedChildren);
      }

      // Load activeChildId if it's in selected children
      if (data.activeChildId && selectedChildIds.includes(data.activeChildId)) {
        this.setActiveChild(data.activeChildId);
      }

      // Load and filter measurements
      if (data.measurements && Array.isArray(data.measurements)) {
        try {
          const filtered = data.measurements.filter((m: any) => selectedChildIds.includes(m.childId));
          this.measurementService.setMeasurementsFromDrive(filtered);
        } catch (err) {
          console.error('Error loading measurements from Drive:', err);
          throw err;
        }
      }

      // Medicines are not child-specific, load all
      if (data.medicines && Array.isArray(data.medicines)) {
        try {
          this.medicineService.setMedicinesFromDrive(data.medicines);
        } catch (err) {
          console.error('Error loading medicines from Drive:', err);
          throw err;
        }
      }

      // Load and filter treatments
      if (data.treatments && Array.isArray(data.treatments)) {
        try {
          const filtered = data.treatments.filter((t: any) => selectedChildIds.includes(t.childId));
          this.treatmentService.setTreatmentsFromDrive(filtered);
        } catch (err) {
          console.error('Error loading treatments from Drive:', err);
          throw err;
        }
      }

      // Load and filter treatment doses
      if (data.treatmentDoses && Array.isArray(data.treatmentDoses)) {
        try {
          const filtered = data.treatmentDoses.filter((d: any) => selectedChildIds.includes(d.childId));
          this.treatmentService.setDosesFromDrive(filtered);
        } catch (err) {
          console.error('Error loading treatment doses from Drive:', err);
          throw err;
        }
      }

      // Load and filter diapers
      if (data.diapers && Array.isArray(data.diapers)) {
        try {
          const filtered = data.diapers.filter((d: any) => selectedChildIds.includes(d.childId));
          this.diaperService.setDiapersFromDrive(filtered);
        } catch (err) {
          console.error('Error loading diapers from Drive:', err);
          throw err;
        }
      }

      // Foods are not child-specific, load all
      if (data.foods && Array.isArray(data.foods)) {
        try {
          this.diversificareService.setFoodsFromDrive(data.foods);
        } catch (err) {
          console.error('Error loading foods from Drive:', err);
          throw err;
        }
      }

      // Load and filter child diversificare
      if (data.childDiversificare && Array.isArray(data.childDiversificare)) {
        try {
          const filtered = data.childDiversificare.filter((cd: any) => selectedChildIds.includes(cd.childId));
          this.diversificareService.setChildDiversificareFromDrive(filtered);
        } catch (err) {
          console.error('Error loading child diversificare from Drive:', err);
          throw err;
        }
      }

      // Load and filter teething
      if (data.childTeeth && Array.isArray(data.childTeeth)) {
        try {
          const filtered = data.childTeeth.filter((ct: any) => selectedChildIds.includes(ct.childId));
          this.teethingService.importData(filtered);
        } catch (err) {
          console.error('Error loading teething from Drive:', err);
          throw err;
        }
      }

      // Load and filter feedings
      if (data.feedings && Array.isArray(data.feedings)) {
        try {
          const filtered = data.feedings.filter((f: any) => selectedChildIds.includes(f.childId));
          this.feedingService.setFeedingsFromDrive(filtered);
        } catch (err) {
          console.error('Error loading feedings from Drive:', err);
          throw err;
        }
      }

      if(data.diaperChanges && Array.isArray(data.diaperChanges)) {
        try {
          const filtered = data.diaperChanges.filter((dc: any) => selectedChildIds.includes(dc.childId));
          this.diaperService.setDiaperChangesFromDrive(filtered);
        } catch (err) {
          console.error('Error loading diaper changes from Drive:', err);
          throw err;
        }
      }

      if(data.temperatures && Array.isArray(data.temperatures)) {
        try {
          const filtered = data.temperatures.filter((t: any) => selectedChildIds.includes(t.childId));
          this.temperatureService.setTemperaturesFromDrive(filtered);
        } catch (err) {
          console.error('Error loading temperatures from Drive:', err);
          throw err;
        }
      }

      // Formulas are not child-specific, load all
      if (data.formulas && Array.isArray(data.formulas)) {
        try {
          this.formulaService.setFormulaFromDrive(data.formulas);
        } catch (err) {
          console.error('Error loading formulas from Drive:', err);
          throw err;
        }
      }

      // Load and filter sleeps
      if (data.sleeps && Array.isArray(data.sleeps)) {
        try {
          const filtered = data.sleeps.filter((s: any) => selectedChildIds.includes(s.childId));
          this.sleepService.setFromDrive(filtered);
        } catch (err) {
          console.error('Error loading sleeps from Drive:', err);
          throw err;
        }
      }

      // Load and filter developments
      if (data.developments && Array.isArray(data.developments)) {
        try {
          const filtered = data.developments.filter((d: any) => selectedChildIds.includes(d.childId));
          this.developmentService.importData(filtered);
        } catch (err) {
          console.error('Error loading developments from Drive:', err);
          throw err;
        }
      }

      // Load and filter vaccine records
      if (data.vaccineDoneMap && typeof data.vaccineDoneMap === 'object') {
        try {
          const filteredVaccineMap: Record<string, any> = {};
          for (const childId of selectedChildIds) {
            if (data.vaccineDoneMap[childId]) {
              filteredVaccineMap[childId] = data.vaccineDoneMap[childId];
            }
          }
          if (Object.keys(filteredVaccineMap).length > 0) {
            this.saveVaccineDoneMap(filteredVaccineMap);
          }
        } catch (err) {
          console.error('Error loading vaccine records from Drive:', err);
          throw err;
        }
      }

      if (data.familyMembers || data.shiftHandoffs || data.pediatricVisits) {
        this.careCoordinationService.setFromDrive({
          familyMembers: data.familyMembers,
          activeCaregiverId: data.activeCaregiverId,
          shiftHandoffs: Array.isArray(data.shiftHandoffs)
            ? data.shiftHandoffs.filter((handoff: any) => selectedChildIds.includes(handoff.childId))
            : undefined,
          pediatricVisits: Array.isArray(data.pediatricVisits)
            ? data.pediatricVisits.filter((visit: any) => selectedChildIds.includes(visit.childId))
            : undefined,
        });
      }
    } catch (err) {
      console.error('Error processing Drive data:', err);
      throw err;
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
