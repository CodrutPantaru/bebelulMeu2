import { Injectable, inject } from '@angular/core';
import { UserScopedStorageService } from './user-scoped-storage.service';
import { MeasurementService } from './measurement.service';
import { FeedingService } from './feeding.service';
import { DiaperService } from './diaper.service';
import { SleepService } from './sleep.service';
import { TreatmentService } from './treatment.service';
import { StorageService } from './storage.service';
import { TemperatureService } from './temperature.service';
import { DiversificareService } from './diversificare.service';
import { DevelopmentService } from './development.service';
import { TeethingService } from './teething.service';
import { FormulaService } from './formula.service';
import { MedicineService } from './medicine.service';
import { FeedingEntry as AppFeedingEntry } from '../models/feeding.model';
import { DiaperChange } from './diaper.service';
import { SleepEntry as AppSleepEntry } from '../models/sleep.model';
import { TreatmentDose } from '../models/treatment.model';
import { Temperature } from '../models/temperature.model';
import { FoodItem } from '../models/diversificare.model';
import { ChildMilestone, MILESTONES } from '../models/development.model';
import { ChildTooth } from '../models/tooth.model';
import { Diaper, DIAPER_BRANDS, DIAPER_SIZES } from '../models/diaper.model';
import { FormulaStock } from '../models/formula.model';
import { Medicine } from '../models/medicine.model';
import {
  FeedingEntry,
  DiaperEntry,
  SleepEntry,
  TreatmentEntry,
  VaccineEntry,
  TemperatureEntry,
  DiversificareEntry,
  DevelopmentEntry,
  TeethingEntry,
  DiaperStockEntry,
  FormulaStockEntry,
  MedicineStockEntry,
} from '../models/report-types';
import { Measurement } from '../models/measurement.model';

/**
 * Service for loading report data from localStorage
 * Provides type-safe access to all data domains needed for reports
 */
@Injectable({ providedIn: 'root' })
export class ReportDataService {
  private scopedStorage = inject(UserScopedStorageService);
  private measurementService = inject(MeasurementService);
  private feedingService = inject(FeedingService);
  private diaperService = inject(DiaperService);
  private sleepService = inject(SleepService);
  private treatmentService = inject(TreatmentService);
  private storageService = inject(StorageService);
  private temperatureService = inject(TemperatureService);
  private diversificareService = inject(DiversificareService);
  private developmentService = inject(DevelopmentService);
  private teethingService = inject(TeethingService);
  private formulaService = inject(FormulaService);
  private medicineService = inject(MedicineService);

  // Storage keys for each data domain
  private readonly KEYS = {
    feeding: 'feeding_entries',
    diapers: 'diaper_entries',
    sleep: 'sleep_entries',
    treatments: 'treatment_entries',
    vaccines: 'vaccine_entries',
  };

  /**
   * Get all feeding entries from storage
   */
  getFeedingEntries(): FeedingEntry[] {
    const childId = this.getActiveChildId();
    if (!childId) return [];

    const feedings = this.feedingService.allFeedings().filter(f => f.childId === childId);
    return feedings.map(f => this.mapFeedingEntry(f));
  }

  /**
   * Get all diaper entries from storage
   */
  getDiaperEntries(): DiaperEntry[] {
    const childId = this.getActiveChildId();
    if (!childId) return [];

    const changes = this.diaperService.allDiaperChanges().filter(c => c.childId === childId);
    return changes.map(c => this.mapDiaperEntry(c)).filter((e): e is DiaperEntry => !!e);
  }

  /**
   * Get all sleep entries from storage
   */
  getSleepEntries(): SleepEntry[] {
    const childId = this.getActiveChildId();
    if (!childId) return [];

    const sleeps = this.sleepService.getAllSleep().filter(s => s.childId === childId);
    return sleeps.map(s => this.mapSleepEntry(s));
  }

  /**
   * Get all treatment entries from storage
   */
  getTreatmentEntries(): TreatmentEntry[] {
    const childId = this.getActiveChildId();
    if (!childId) return [];

    const doses = this.treatmentService.getDosesByChild(childId)();
    return doses.map(d => this.mapTreatmentEntry(d));
  }

  /**
   * Get all vaccine entries from storage
   */
  getVaccineEntries(): VaccineEntry[] {
    return this.getEntries<VaccineEntry>(this.KEYS.vaccines);
  }

  getTemperatureEntries(): TemperatureEntry[] {
    const childId = this.getActiveChildId();
    if (!childId) return [];

    const temps = this.temperatureService.getAllTemperatures()().filter(t => t.childId === childId);
    return temps.map(t => this.mapTemperatureEntry(t));
  }

  getDiversificareEntries(): DiversificareEntry[] {
    const childId = this.getActiveChildId();
    if (!childId) return [];

    const foods = this.diversificareService.getFoodsByChild(childId)();
    return foods.map(f => this.mapDiversificareEntry(f));
  }

  getDevelopmentEntries(): DevelopmentEntry[] {
    const childId = this.getActiveChildId();
    if (!childId) return [];

    const milestones = this.developmentService.getChildMilestones(childId)();
    return milestones.map(m => this.mapDevelopmentEntry(m));
  }

  getTeethingEntries(): TeethingEntry[] {
    const childId = this.getActiveChildId();
    if (!childId) return [];

    const teeth = this.teethingService.getChildTeeth(childId)();
    return teeth.map(t => this.mapTeethingEntry(t));
  }

  getDiaperStocks(): DiaperStockEntry[] {
    const childId = this.getActiveChildId();
    const diapers = this.diaperService.allDiapers();
    const filtered = childId
      ? diapers.filter(d => (d.usedBy || []).includes(childId) || d.childId === childId)
      : diapers;
    return filtered.map(d => this.mapDiaperStockEntry(d));
  }

  getFormulaStocks(): FormulaStockEntry[] {
    const childId = this.getActiveChildId();
    const formulas = this.formulaService.allFormula();
    const filtered = childId
      ? formulas.filter(f => (f.usedBy || []).includes(childId))
      : formulas;
    return filtered.map(f => this.mapFormulaStockEntry(f));
  }

  getMedicineStocks(): MedicineStockEntry[] {
    return this.medicineService.getAll()().map(m => this.mapMedicineStockEntry(m));
  }

  /**
   * Get all measurement entries for the active child
   */
  getMeasurementEntries(): Measurement[] {
    const activeChildId = this.getActiveChildId();
    const measurements = this.measurementService.getAllMeasurements()();

    const filtered = activeChildId
      ? measurements.filter((m) => m.childId === activeChildId)
      : measurements;

    return [...filtered].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }

  /**
   * Get active child's name from storage
   */
  getChildName(): string {
    return this.storageService.getActiveChild()?.name || 'Child';
  }

  private getActiveChildId(): string | null {
    return this.storageService.getActiveChild()?.id ?? null;
  }

  private mapFeedingEntry(entry: AppFeedingEntry): FeedingEntry {
    const typeMap: Record<AppFeedingEntry['type'], FeedingEntry['type']> = {
      breastmilk: 'natural',
      pumped: 'bottle_breastmilk',
      formula: 'formula',
    };

    return {
      id: entry.id,
      datetime: entry.timestamp,
      type: typeMap[entry.type],
      amountMl: Number(entry.volumeMl) || 0,
      notes: entry.notes || '',
    };
  }

  private mapDiaperEntry(change: DiaperChange): DiaperEntry | null {
    const typeMap: Record<DiaperChange['type'], DiaperEntry['kind']> = {
      wet: 'wet',
      poop: 'poop',
      dry: 'mixed',
    };

    return {
      id: change.id,
      datetime: change.timestamp,
      kind: typeMap[change.type],
      notes: change.notes || '',
    };
  }

  private mapSleepEntry(entry: AppSleepEntry): SleepEntry {
    const start = new Date(`${entry.date}T${entry.startTime}:00`);
    let end = new Date(`${entry.date}T${entry.endTime}:00`);

    if (end.getTime() < start.getTime()) {
      end = new Date(end.getTime() + 24 * 60 * 60 * 1000);
    }

    return {
      id: entry.id,
      start: start.toISOString(),
      end: end.toISOString(),
      notes: entry.notes || '',
      quality: entry.quality,
    };
  }

  private mapTreatmentEntry(dose: TreatmentDose): TreatmentEntry {
    const treatment = this.treatmentService.allTreatments().find(t => t.id === dose.treatmentId);
    const parsed = this.parseDosage(dose.dosage);

    return {
      id: dose.id,
      datetime: dose.takenAt,
      name: treatment?.medicineName || '',
      dose: parsed.amount,
      unit: parsed.unit,
      notes: dose.notes || '',
    };
  }

  private parseDosage(raw: string): { amount: number; unit: string } {
    const trimmed = (raw || '').trim();
    if (!trimmed) return { amount: 0, unit: '' };

    const match = trimmed.match(/^(\d+(?:[.,]\d+)?)\s*(.*)$/);
    if (!match) return { amount: 0, unit: trimmed };

    const amount = parseFloat(match[1].replace(',', '.'));
    const unit = (match[2] || '').trim();
    return { amount: Number.isFinite(amount) ? amount : 0, unit };
  }

  private mapTemperatureEntry(entry: Temperature): TemperatureEntry {
    const date = entry.date instanceof Date ? entry.date : new Date(entry.date);
    return {
      id: entry.id,
      datetime: date.toISOString(),
      valueC: Number(entry.value) || 0,
      notes: entry.notes || '',
    };
  }

  private mapDiversificareEntry(entry: FoodItem): DiversificareEntry {
    const introduced = entry.introducedAt instanceof Date ? entry.introducedAt : new Date(entry.introducedAt);
    const lastTried = entry.lastTried ? (entry.lastTried instanceof Date ? entry.lastTried : new Date(entry.lastTried)) : undefined;
    return {
      id: entry.id,
      name: entry.name,
      categoryKey: entry.category,
      stage: entry.stage,
      introducedAt: introduced.toISOString(),
      liked: !!entry.liked,
      rejected: !!entry.rejected,
      allergens: entry.allergens || [],
      notes: entry.notes || '',
      lastTried: lastTried ? lastTried.toISOString() : undefined,
    };
  }

  private mapDevelopmentEntry(entry: ChildMilestone): DevelopmentEntry {
    const milestone = MILESTONES.find(m => m.id === entry.milestoneId);
    return {
      id: entry.id,
      milestoneId: entry.milestoneId,
      category: milestone?.category || 'motor-gross',
      ageMonths: milestone?.ageMonths || 0,
      completedAt: entry.completedAt,
      notes: entry.notes || '',
    };
  }

  private mapTeethingEntry(entry: ChildTooth): TeethingEntry {
    return {
      id: entry.id,
      toothId: entry.toothId,
      emergedAt: entry.emergedAt,
      notes: entry.notes || '',
    };
  }

  private mapDiaperStockEntry(entry: Diaper): DiaperStockEntry {
    const brand = DIAPER_BRANDS.find(b => b.value === entry.brand);
    const size = DIAPER_SIZES.find(s => s.value === entry.size);
    return {
      id: entry.id,
      brandLabel: brand ? brand.labelKey : entry.brand,
      sizeLabel: size ? size.labelKey : entry.size,
      stockCount: Number(entry.stockCount) || 0,
      avgDailyUsage: Number(entry.avgDailyUsage) || 0,
      lastRestockDate: entry.lastRestockDate ? (entry.lastRestockDate instanceof Date ? entry.lastRestockDate.toISOString() : entry.lastRestockDate) : undefined,
    };
  }

  private mapFormulaStockEntry(entry: FormulaStock): FormulaStockEntry {
    const totalPortions = entry.numberOfPackages && entry.packageGrams && entry.doseMl
      ? Math.floor((entry.numberOfPackages * entry.packageGrams) / entry.doseMl)
      : 0;
    const remainingPortions = Math.max(0, totalPortions - (entry.consumedPortions || 0));
    const label = `${entry.brand}${entry.variant ? ` ${entry.variant}` : ''}`;
    return {
      id: entry.id,
      label,
      remainingPortions,
      avgDailyUsage: Number(entry.avgDailyUsage) || 0,
      lastRestockDate: entry.lastRestockDate || undefined,
    };
  }

  private mapMedicineStockEntry(entry: Medicine): MedicineStockEntry {
    return {
      id: entry.id,
      name: entry.name,
      quantity: Number(entry.quantity) || 0,
      unit: entry.unit,
      status: entry.status,
      openedAt: entry.openedAt || undefined,
    };
  }

  /**
   * Generic method to load entries from storage
   * Returns empty array if key doesn't exist or data is invalid
   * Includes mock data for development if storage is empty
   */
  private getEntries<T>(key: string): T[] {
    try {
      const data = this.scopedStorage.getItem(key);
      if (!data) {
        // Return mock data for development
        return this.getMockData<T>(key);
      }
      const parsed = JSON.parse(data);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.error(`Error loading ${key}:`, error);
      return this.getMockData<T>(key);
    }
  }

  /**
   * Provide minimal mock data for development/demo purposes
   */
  private getMockData<T>(key: string): T[] {
    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const twoDaysAgo = new Date(now);
    twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

    switch (key) {
      case this.KEYS.feeding:
        return [
          {
            id: '1',
            datetime: twoDaysAgo.toISOString(),
            type: 'natural',
            durationMin: 15,
            notes: 'Left breast',
          },
          {
            id: '2',
            datetime: yesterday.toISOString(),
            type: 'bottle_breastmilk',
            amountMl: 120,
            notes: 'Pumped milk',
          },
          {
            id: '3',
            datetime: now.toISOString(),
            type: 'formula',
            amountMl: 150,
            notes: 'Standard formula',
          },
        ] as T[];

      case this.KEYS.diapers:
        return [
          {
            id: '1',
            datetime: twoDaysAgo.toISOString(),
            kind: 'wet',
            notes: 'Normal',
          },
          {
            id: '2',
            datetime: yesterday.toISOString(),
            kind: 'mixed',
            notes: '',
          },
          {
            id: '3',
            datetime: now.toISOString(),
            kind: 'poop',
            notes: 'Yellow',
          },
        ] as T[];

      case this.KEYS.sleep:
        return [
          {
            id: '1',
            start: twoDaysAgo.toISOString(),
            end: new Date(twoDaysAgo.getTime() + 2 * 60 * 60 * 1000).toISOString(),
            notes: 'Good nap',
          },
          {
            id: '2',
            start: yesterday.toISOString(),
            end: new Date(yesterday.getTime() + 1.5 * 60 * 60 * 1000).toISOString(),
            notes: 'Short nap',
          },
        ] as T[];

      case this.KEYS.treatments:
        return [
          {
            id: '1',
            datetime: yesterday.toISOString(),
            name: 'Vitamin D',
            dose: 400,
            unit: 'IU',
            notes: 'Daily supplement',
          },
        ] as T[];

      case this.KEYS.vaccines:
        return [
          {
            id: '1',
            date: twoDaysAgo.toISOString().split('T')[0],
            name: 'BCG',
            status: 'done',
            notes: 'At birth',
          },
          {
            id: '2',
            date: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
              .toISOString()
              .split('T')[0],
            name: 'DTP',
            status: 'planned',
            notes: 'First dose',
          },
        ] as T[];

      default:
        return [];
    }
  }
}
