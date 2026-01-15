import { Injectable, inject, computed } from '@angular/core';
import { StorageService } from './storage.service';
import { MeasurementService } from './measurement.service';
import { SleepService } from './sleep.service';
import { FeedingService } from './feeding.service';
import { VaccineService } from './vaccine.service';
import { TreatmentService } from './treatment.service';
import { DiaperService } from './diaper.service';
import { Measurement } from '../models/measurement.model';
import { SleepEntry } from '../models/sleep.model';
import { FeedingEntry } from '../models/feeding.model';
import { Treatment, TreatmentDose } from '../models/treatment.model';
import { Diaper } from '../models/diaper.model';
import { UserScopedStorageService } from './user-scoped-storage.service';
import { TranslateService } from '@ngx-translate/core';

export interface ExportData {
  child: any;
  dateRange: { start: Date; end: Date };
  measurements: Measurement[];
  sleepEntries: SleepEntry[];
  feedingEntries: FeedingEntry[];
  vaccinations: any[];
  treatments: Treatment[];
  treatmentDoses: TreatmentDose[];
  diapers: Diaper[];
  stats: ExportStats;
}

export interface ExportStats {
  totalMeasurements: number;
  avgWeightGain: number | null;
  totalSleepHours: number;
  avgSleepPerNight: number;
  totalFeedingSessions: number;
  avgFeedingVolume: number;
  totalDiaperCost: number;
  avgDailyCost: number;
  estimatedMonthlyCost: number;
}

const VACCINE_SCHEDULE: Record<string, { name: string; ageInMonths: number }> = {
  v1: { name: 'HepB (Hepatitic B)', ageInMonths: 0 },
  v2: { name: 'BCG (Tuberculoză)', ageInMonths: 0 },
  v3: { name: 'Hexavalent 1 (DTPa-VPI-Hib-HepB)', ageInMonths: 2 },
  v4: { name: 'Pneumococic 1', ageInMonths: 2 },
  v5: { name: 'Hexavalent 2', ageInMonths: 4 },
  v6: { name: 'Pneumococic 2', ageInMonths: 4 },
  v7: { name: 'Hexavalent 3', ageInMonths: 11 },
  v8: { name: 'Pneumococic 3', ageInMonths: 11 },
  v9: { name: 'ROR 1 (Rujeolă-Oreion-Rubeolă)', ageInMonths: 12 },
  v10: { name: 'DTPa 1 (Tetravalent)', ageInMonths: 60 }
};

@Injectable({ providedIn: 'root' })
export class ExportService {
  private storage = inject(StorageService);
  private measurementService = inject(MeasurementService);
  private sleepService = inject(SleepService);
  private feedingService = inject(FeedingService);
  private vaccineService = inject(VaccineService);
  private treatmentService = inject(TreatmentService);
  private diaperService = inject(DiaperService);
  private scopedStorage = inject(UserScopedStorageService);
  private translate = inject(TranslateService);

  /**
   * Get export data for a child in date range
   */
  getExportData(childId: string, startDate: Date, endDate: Date): ExportData {
    const child = this.storage.getChild(childId);
    
    if (!child) {
      throw new Error('Child not found');
    }

    // Get all data - note: these are computed signals that return the data
    const allMeasurements = this.measurementService.getAllMeasurements()();
    const allSleep = this.sleepService.getAllSleep();
    const allFeeding = this.feedingService.exportData();
    
    // Get done vaccines for child
    const vaccineDoneMap = this.getVaccineDoneMap();
    const doneVaccineIds = vaccineDoneMap[childId] || [];

    // Filter by child and date range
    const measurements = allMeasurements
      .filter((m: Measurement) =>
        m.childId === childId &&
        new Date(m.date) >= startDate &&
        new Date(m.date) <= endDate
      )
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const sleepEntries = allSleep
      .filter((s: SleepEntry) => {
        const sleepDate = s.date ? new Date(s.date) : new Date();
        return s.childId === childId && sleepDate >= startDate && sleepDate <= endDate;
      })
      .sort((a, b) => {
        const da = a.date ? new Date(a.date).getTime() : 0;
        const db = b.date ? new Date(b.date).getTime() : 0;
        if (db !== da) return db - da;
        // If same day, order by start time descending
        return (b.startTime || '').localeCompare(a.startTime || '');
      });

    const feedingEntries = allFeeding
      .filter((f: FeedingEntry) =>
        f.childId === childId &&
        new Date(f.timestamp) >= startDate &&
        new Date(f.timestamp) <= endDate
      )
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    // Get treatments and doses
    const allTreatments = this.treatmentService.allTreatments();
    const allDoses = this.treatmentService.allDoses();

    const treatments = allTreatments
      .filter((t: Treatment) =>
        t.childId === childId &&
        new Date(t.startDate) <= endDate &&
        (t.status === 'active' || new Date(t.lastModified) >= startDate)
      )
      .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());

    const treatmentIds = treatments.map(t => t.id);
    const treatmentDoses = allDoses
      .filter((d: TreatmentDose) =>
        d.childId === childId &&
        treatmentIds.includes(d.treatmentId) &&
        new Date(d.takenAt) >= startDate &&
        new Date(d.takenAt) <= endDate
      )
      .sort((a, b) => new Date(b.takenAt).getTime() - new Date(a.takenAt).getTime());

    const vaccinations = doneVaccineIds.map((vaccineId: string) => {
      const meta = VACCINE_SCHEDULE[vaccineId];
      const optional = this.getOptionalVaccine(childId, vaccineId);

      const scheduledDate = meta
        ? this.computeDueDate(new Date(child.birthDate), meta.ageInMonths)
        : optional?.dueDate ?? new Date();

      return {
        id: vaccineId,
        childId: childId,
        name: meta?.name || optional?.name || vaccineId,
        completed: true,
        completedDate: scheduledDate,
        scheduledDate
      };
    }).sort((a, b) => b.scheduledDate.getTime() - a.scheduledDate.getTime());

    // Get diapers data for child
    const allDiapers = this.diaperService.allDiapers();
    const diapers = allDiapers.filter((d: Diaper) => 
      d.usedBy && d.usedBy.includes(childId)
    );

    // Calculate stats
    const stats = this.calculateStats(measurements, sleepEntries, feedingEntries, diapers);

    return {
      child,
      dateRange: { start: startDate, end: endDate },
      measurements,
      sleepEntries,
      feedingEntries,
      vaccinations,
      treatments,
      treatmentDoses,
      diapers,
      stats
    };
  }

  private getVaccineDoneMap(): Record<string, string[]> {
    try {
      return JSON.parse(this.scopedStorage.getItem('vaccines_done_by_child') || '{}');
    } catch {
      return {};
    }
  }

  private getOptionalVaccine(childId: string, vaccineId: string): any | null {
    try {
      const stored = this.scopedStorage.getItem('optional_vaccines');
      if (!stored) return null;
      const allOptional = JSON.parse(stored) as any[];
      const found = allOptional.find(v => v.id === vaccineId && v.childId === childId);
      if (!found) return null;
      return { ...found, dueDate: new Date(found.dueDate) };
    } catch {
      return null;
    }
  }

  private computeDueDate(birthDate: Date, ageInMonths: number): Date {
    const d = new Date(birthDate);
    d.setMonth(d.getMonth() + ageInMonths);
    return d;
  }

  private calculateStats(
    measurements: Measurement[],
    sleepEntries: SleepEntry[],
    feedingEntries: FeedingEntry[],
    diapers: Diaper[]
  ): ExportStats {
    // Weight gain (store in grams/day for display clarity)
    let avgWeightGain: number | null = null;
    if (measurements.length >= 2) {
      const weightMeasurements = measurements
        .filter((m: Measurement) => m.type === 'weight')
        .sort((a: Measurement, b: Measurement) => new Date(a.date).getTime() - new Date(b.date).getTime());
      
      if (weightMeasurements.length >= 2) {
        const firstWeight = weightMeasurements[0].value;
        const lastWeight = weightMeasurements[weightMeasurements.length - 1].value;
        const daysCount = Math.ceil(
          (new Date(weightMeasurements[weightMeasurements.length - 1].date).getTime() - 
           new Date(weightMeasurements[0].date).getTime()) / 
          (1000 * 60 * 60 * 24)
        );
        if (daysCount > 0) {
          const deltaKg = lastWeight - firstWeight;
          avgWeightGain = (deltaKg / daysCount) * 1000; // grams per day
        }
      }
    }

    if (avgWeightGain !== null) {
      avgWeightGain = Math.round(avgWeightGain * 10) / 10; // one decimal gram precision
    }

    // Sleep stats
    let totalSleepHours = 0;
    sleepEntries.forEach((s: SleepEntry) => {
      // Prefer durata calculată (minute) dacă există; altfel calculăm din start/end folosind data intrării
      if (typeof s.duration === 'number') {
        totalSleepHours += s.duration / 60;
        return;
      }

      const dateStr = s.date || new Date().toISOString().split('T')[0];
      const start = new Date(`${dateStr}T${s.startTime}`);
      const end = new Date(`${dateStr}T${s.endTime}`);
      const hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
      totalSleepHours += hours;
    });
    const avgSleepPerNight = sleepEntries.length > 0 ? totalSleepHours / sleepEntries.length : 0;

    // Feeding stats
    const totalFeedingSessions = feedingEntries.length;
    let totalVolume = 0;
    feedingEntries.forEach((f: FeedingEntry) => {
      if (typeof f.volumeMl === 'number') {
        totalVolume += f.volumeMl;
      }
    });
    const avgFeedingVolume = feedingEntries.length > 0 ? totalVolume / feedingEntries.length : 0;

    // Diaper cost stats
    let totalDiaperCost = 0;
    let totalDailyUsage = 0;
    let countWithPrice = 0;

    diapers.forEach((d: Diaper) => {
      if (d.price && d.price > 0) {
        totalDiaperCost += d.price;
        countWithPrice++;
      }
      totalDailyUsage += d.avgDailyUsage;
    });

    const avgDailyCost = diapers.length > 0 && totalDailyUsage > 0
      ? (totalDiaperCost / diapers.length) * (totalDailyUsage / diapers.length) / (diapers.reduce((sum, d) => sum + d.stockCount, 0) / diapers.length)
      : 0;
    
    const estimatedMonthlyCost = avgDailyCost * 30;

    return {
      totalMeasurements: measurements.length,
      avgWeightGain,
      totalSleepHours: Math.round(totalSleepHours * 100) / 100,
      avgSleepPerNight: Math.round(avgSleepPerNight * 100) / 100,
      totalFeedingSessions,
      avgFeedingVolume: Math.round(avgFeedingVolume * 100) / 100,
      totalDiaperCost: Math.round(totalDiaperCost * 100) / 100,
      avgDailyCost: Math.round(avgDailyCost * 100) / 100,
      estimatedMonthlyCost: Math.round(estimatedMonthlyCost * 100) / 100
    };
  }

  /**
   * Format date for display
   */
  formatDate(date: Date | string): string {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleDateString(this.translate.currentLang ||'ro-RO', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  }

  /**
   * Format time for display
   */
  formatTime(date: Date | string): string {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleTimeString(this.translate.currentLang ||'ro-RO', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  }

  /**
   * Get child age in months at date
   */
  getAgeInMonths(birthDate: Date, atDate: Date = new Date()): number {
    const months = 
      (atDate.getFullYear() - birthDate.getFullYear()) * 12 + 
      (atDate.getMonth() - birthDate.getMonth());
    return Math.max(0, months);
  }
}
