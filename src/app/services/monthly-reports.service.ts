import { Injectable, inject } from '@angular/core';
import { StorageService } from './storage.service';
import { MeasurementService } from './measurement.service';
import { SleepService } from './sleep.service';
import { FeedingService } from './feeding.service';
import { VaccineService } from './vaccine.service';
import { TreatmentService } from './treatment.service';
import { DiaperService } from './diaper.service';
import { TemperatureService } from './temperature.service';
import { WHOPercentileService } from './who-percentile.service';
import { WHODataService, WHODataType } from './who-data.service';
import { Measurement } from '../models/measurement.model';
import { SleepEntry } from '../models/sleep.model';
import { FeedingEntry } from '../models/feeding.model';
import { Temperature } from '../models/temperature.model';
import { TranslateService } from '@ngx-translate/core';
import { forkJoin, of } from 'rxjs';
import { map } from 'rxjs/operators';

export interface MonthlySleepStats {
  totalHours: number;
  totalNights: number;
  avgHoursPerNight: number;
  avgNightDuration: number;
  avgNapDuration: number;
  totalNaps: number;
  shortestNight: number;
  longestNight: number;
  trend: 'increasing' | 'decreasing' | 'stable';
}

export interface MonthlyFeedingStats {
  totalSessions: number;
  totalVolume: number;
  avgVolumePerSession: number;
  avgSessionsPerDay: number;
  breastfeedingSessions: number;
  formulaSessions: number;
  mixedSessions: number;
  trend: 'increasing' | 'decreasing' | 'stable';
}

export interface MonthlyMeasurementStats {
  latestWeight: number | null;
  latestHeight: number | null;
  latestHeadCircumference: number | null;
  weightChange: number | null; // kg
  weightChangePercent: number | null; // %
  heightChange: number | null; // cm
  headCircumferenceChange: number | null; // cm
  whoWeightPercentile: number | null;
  whoHeightPercentile: number | null;
  whoHeadCircumferencePercentile: number | null;
  totalMeasurements: number;
}

export interface MonthlyDiaperStats {
  totalDiapers: number;
  wetDiapers: number;
  dryDiapers: number;
  poopDiapers: number;
  avgPerDay: number;
  totalCost: number;
  trend: 'increasing' | 'decreasing' | 'stable';
}

export interface MonthlyTemperatureStats {
  totalReadings: number;
  avgTemperature: number | null;
  minTemperature: number | null;
  maxTemperature: number | null;
  feverCount: number; // Readings >= 37.5°C
  highFeverCount: number; // Readings >= 38.5°C
}

export interface MonthlySummary {
  year: number;
  month: number;
  monthName: string;
  childId: string;
  childName: string;
  ageInMonths: number;
  startDate: Date;
  endDate: Date;
  sleep: MonthlySleepStats;
  feeding: MonthlyFeedingStats;
  measurements: MonthlyMeasurementStats;
  diapers: MonthlyDiaperStats;
  temperatures: MonthlyTemperatureStats;
  vaccinesCompleted: number;
  treatmentsActive: number;
}

@Injectable({
  providedIn: 'root'
})
export class MonthlyReportsService {
  private storage = inject(StorageService);
  private measurementService = inject(MeasurementService);
  private sleepService = inject(SleepService);
  private feedingService = inject(FeedingService);
  private vaccineService = inject(VaccineService);
  private treatmentService = inject(TreatmentService);
  private diaperService = inject(DiaperService);
  private temperatureService = inject(TemperatureService);
  private whoService = inject(WHOPercentileService);
  private whoDataService = inject(WHODataService);
  private translate = inject(TranslateService);

  /**
   * Get monthly summary for a specific month
   */
  getMonthlySummary(childId: string, year: number, month: number): MonthlySummary {
    const child = this.storage.getChild(childId);
    if (!child) {
      throw new Error('Child not found');
    }

    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);
    
    const ageInMonths = this.calculateAgeInMonths(new Date(child.birthDate), startDate);
    const monthName = new Intl.DateTimeFormat(this.translate.currentLang ||'ro-RO', { month: 'long' }).format(startDate);

    return {
      year,
      month,
      monthName: monthName.charAt(0).toUpperCase() + monthName.slice(1),
      childId,
      childName: child.name,
      ageInMonths,
      startDate,
      endDate,
      sleep: this.calculateSleepStats(childId, startDate, endDate),
      feeding: this.calculateFeedingStats(childId, startDate, endDate),
      measurements: this.calculateMeasurementStats(childId, startDate, endDate, year, month),
      diapers: this.calculateDiaperStats(childId, startDate, endDate),
      temperatures: this.calculateTemperatureStats(childId, startDate, endDate),
      vaccinesCompleted: this.countCompletedVaccines(childId),
      treatmentsActive: this.countActiveTreatments(childId, startDate, endDate)
    };
  }

  /**
   * Get summaries for last N months
   */
  getLastMonthsSummaries(childId: string, months: number = 6): MonthlySummary[] {
    const summaries: MonthlySummary[] = [];
    const today = new Date();

    for (let i = 0; i < months; i++) {
      const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const summary = this.getMonthlySummary(childId, date.getFullYear(), date.getMonth() + 1);
      summaries.push(summary);
    }

    return summaries;
  }

  /**
   * Compare two months
   */
  compareMonths(childId: string, year1: number, month1: number, year2: number, month2: number): any {
    const summary1 = this.getMonthlySummary(childId, year1, month1);
    const summary2 = this.getMonthlySummary(childId, year2, month2);

    return {
      current: summary2,
      previous: summary1,
      sleepDiff: summary2.sleep.totalHours - summary1.sleep.totalHours,
      feedingDiff: summary2.feeding.totalVolume - summary1.feeding.totalVolume,
      weightDiff: summary2.measurements.latestWeight && summary1.measurements.latestWeight
        ? summary2.measurements.latestWeight - summary1.measurements.latestWeight
        : null
    };
  }

  private calculateSleepStats(childId: string, startDate: Date, endDate: Date): MonthlySleepStats {
    const allSleep = this.sleepService.getAllSleep();
    
    const sleepEntries = allSleep.filter((s: SleepEntry) => {
      const sleepDate = s.date ? new Date(s.date) : new Date();
      return s.childId === childId && sleepDate >= startDate && sleepDate <= endDate;
    });

    let totalHours = 0;
    const uniqueDays = new Set<string>();
    let nightDurations: number[] = [];

    sleepEntries.forEach((entry: SleepEntry) => {
      const duration = entry.duration || 0; // duration is in minutes
      totalHours += duration / 60;

      // Approximate nights by counting distinct dates (max 1 "noapte" per zi)
      const day = entry.date?.slice(0, 10) || '';
      if (day) uniqueDays.add(day);

      nightDurations.push(duration);
    });

    const nightCount = uniqueDays.size;
    const avgHoursPerNight = nightCount > 0 ? totalHours / nightCount : 0;
    const avgNightDuration = nightDurations.length > 0 
      ? nightDurations.reduce((a, b) => a + b, 0) / nightDurations.length / 60 
      : 0;
    const avgNapDuration = 0;

    const shortestNight = nightDurations.length > 0 ? Math.min(...nightDurations) / 60 : 0;
    const longestNight = nightDurations.length > 0 ? Math.max(...nightDurations) / 60 : 0;

    // Calculate trend vs previous month
    const prevStartDate = new Date(startDate);
    prevStartDate.setMonth(prevStartDate.getMonth() - 1);
    const prevEndDate = new Date(startDate);
    prevEndDate.setDate(0);

    const prevSleepEntries = allSleep.filter((s: SleepEntry) => {
      const sleepDate = s.date ? new Date(s.date) : new Date();
      return s.childId === childId && sleepDate >= prevStartDate && sleepDate <= prevEndDate;
    });

    let prevTotalHours = 0;
    prevSleepEntries.forEach((entry: SleepEntry) => {
      prevTotalHours += (entry.duration || 0) / 60;
    });

    let trend: 'increasing' | 'decreasing' | 'stable' = 'stable';
    if (totalHours > prevTotalHours + 5) trend = 'increasing';
    else if (totalHours < prevTotalHours - 5) trend = 'decreasing';

    return {
      totalHours: Math.round(totalHours * 10) / 10,
      totalNights: nightCount,
      avgHoursPerNight: Math.round(avgHoursPerNight * 10) / 10,
      avgNightDuration: Math.round(avgNightDuration * 10) / 10,
      avgNapDuration: Math.round(avgNapDuration * 10) / 10,
      totalNaps: 0,
      shortestNight: Math.round(shortestNight * 10) / 10,
      longestNight: Math.round(longestNight * 10) / 10,
      trend
    };
  }

  private calculateFeedingStats(childId: string, startDate: Date, endDate: Date): MonthlyFeedingStats {
    const allFeeding = this.feedingService.exportData();

    const feedingEntries = allFeeding.filter((f: FeedingEntry) =>
      f.childId === childId &&
      new Date(f.timestamp) >= startDate &&
      new Date(f.timestamp) <= endDate
    );

    let totalSessions = feedingEntries.length;
    let totalVolume = 0;
    let breastfeedingSessions = 0;
    let formulaSessions = 0;
    let mixedSessions = 0;

    feedingEntries.forEach((entry: FeedingEntry) => {
      totalVolume += entry.volumeMl || 0;
      if (entry.type === 'breastmilk') breastfeedingSessions++;
      else if (entry.type === 'formula') formulaSessions++;
      else if (entry.type === 'pumped') mixedSessions++;
    });

    const daysInMonth = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    const avgVolumePerSession = totalSessions > 0 ? totalVolume / totalSessions : 0;
    const avgSessionsPerDay = totalSessions / Math.max(daysInMonth, 1);

    // Calculate trend vs previous month
    const prevStartDate = new Date(startDate);
    prevStartDate.setMonth(prevStartDate.getMonth() - 1);
    const prevEndDate = new Date(startDate);
    prevEndDate.setDate(0);

    const prevFeeding = allFeeding.filter((f: FeedingEntry) =>
      f.childId === childId &&
      new Date(f.timestamp) >= prevStartDate &&
      new Date(f.timestamp) <= prevEndDate
    );

    let prevTotalVolume = 0;
    prevFeeding.forEach((entry: FeedingEntry) => {
      prevTotalVolume += entry.volumeMl || 0;
    });

    let trend: 'increasing' | 'decreasing' | 'stable' = 'stable';
    if (totalVolume > prevTotalVolume * 1.1) trend = 'increasing';
    else if (totalVolume < prevTotalVolume * 0.9) trend = 'decreasing';

    return {
      totalSessions,
      totalVolume: Math.round(totalVolume),
      avgVolumePerSession: Math.round(avgVolumePerSession * 10) / 10,
      avgSessionsPerDay: Math.round(avgSessionsPerDay * 10) / 10,
      breastfeedingSessions,
      formulaSessions,
      mixedSessions,
      trend
    };
  }

  private calculateMeasurementStats(
    childId: string,
    startDate: Date,
    endDate: Date,
    year: number,
    month: number
  ): MonthlyMeasurementStats {
    const allMeasurements = this.measurementService.getAllMeasurements()();

    // Group measurements by type and get latest for this month
    const weightMeasurements = allMeasurements.filter((m: Measurement) =>
      m.childId === childId &&
      m.type === 'weight' &&
      new Date(m.date) >= startDate &&
      new Date(m.date) <= endDate
    ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const heightMeasurements = allMeasurements.filter((m: Measurement) =>
      m.childId === childId &&
      m.type === 'height' &&
      new Date(m.date) >= startDate &&
      new Date(m.date) <= endDate
    ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const headCircumferenceMeasurements = allMeasurements.filter((m: Measurement) =>
      m.childId === childId &&
      m.type === 'headCircumference' &&
      new Date(m.date) >= startDate &&
      new Date(m.date) <= endDate
    ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const latestWeight = weightMeasurements.length > 0 ? weightMeasurements[0].value / 1000 : null; // Convert grams to kg
    const latestHeight = heightMeasurements.length > 0 ? heightMeasurements[0].value : null;
    const latestHeadCircumference = headCircumferenceMeasurements.length > 0 ? headCircumferenceMeasurements[0].value : null;

    // Calculate changes vs previous month
    const prevStartDate = new Date(startDate);
    prevStartDate.setMonth(prevStartDate.getMonth() - 1);
    const prevEndDate = new Date(startDate);
    prevEndDate.setDate(0);

    const prevWeightMeasurements = allMeasurements.filter((m: Measurement) =>
      m.childId === childId &&
      m.type === 'weight' &&
      new Date(m.date) >= prevStartDate &&
      new Date(m.date) <= prevEndDate
    ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const prevHeightMeasurements = allMeasurements.filter((m: Measurement) =>
      m.childId === childId &&
      m.type === 'height' &&
      new Date(m.date) >= prevStartDate &&
      new Date(m.date) <= prevEndDate
    ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const prevWeight = prevWeightMeasurements.length > 0 ? prevWeightMeasurements[0].value / 1000 : null;
    const prevHeight = prevHeightMeasurements.length > 0 ? prevHeightMeasurements[0].value : null;

    const weightChange = latestWeight && prevWeight ? latestWeight - prevWeight : null;
    const weightChangePercent = latestWeight && prevWeight ? ((latestWeight - prevWeight) / prevWeight) * 100 : null;
    const heightChange = latestHeight && prevHeight ? latestHeight - prevHeight : null;
    const headCircumferenceChange = latestHeadCircumference && headCircumferenceMeasurements.length > 1
      ? latestHeadCircumference - (headCircumferenceMeasurements[1].value || 0)
      : null;

    // WHO Percentiles - use stored percentile from measurements if available
    const child = this.storage.getChild(childId);

    let whoWeightPercentile: number | null = null;
    let whoHeightPercentile: number | null = null;
    let whoHeadCircumferencePercentile: number | null = null;

    // Get percentile from the latest measurement if it was calculated
    if (weightMeasurements.length > 0 && weightMeasurements[0].percentile !== undefined) {
      whoWeightPercentile = Math.round(weightMeasurements[0].percentile);
    }
    if (heightMeasurements.length > 0 && heightMeasurements[0].percentile !== undefined) {
      whoHeightPercentile = Math.round(heightMeasurements[0].percentile);
    }
    if (headCircumferenceMeasurements.length > 0 && headCircumferenceMeasurements[0].percentile !== undefined) {
      whoHeadCircumferencePercentile = Math.round(headCircumferenceMeasurements[0].percentile);
    }

    return {
      latestWeight,
      latestHeight,
      latestHeadCircumference,
      weightChange,
      weightChangePercent,
      heightChange,
      headCircumferenceChange,
      whoWeightPercentile,
      whoHeightPercentile,
      whoHeadCircumferencePercentile,
      totalMeasurements: weightMeasurements.length + heightMeasurements.length + headCircumferenceMeasurements.length
    };
  }

  private calculateDiaperStats(childId: string, startDate: Date, endDate: Date): MonthlyDiaperStats {
    const changes = (this.diaperService.allDiaperChanges?.() || []).filter((c: any) =>
      c.childId === childId &&
      new Date(c.timestamp) >= startDate &&
      new Date(c.timestamp) <= endDate
    );

    if (!changes.length) {
      return {
        totalDiapers: 0,
        wetDiapers: 0,
        dryDiapers: 0,
        poopDiapers: 0,
        avgPerDay: 0,
        totalCost: 0,
        trend: 'stable'
      };
    }

    // Use actual days that have entries to avoid tiny averages when dataset is sparse
    const uniqueDays = new Set<string>();
    let wetCount = 0;
    let dryCount = 0;
    let poopCount = 0;

    changes.forEach((change: any) => {
      const day = change.timestamp?.slice(0, 10); // YYYY-MM-DD
      if (day) uniqueDays.add(day);
      if (change.type === 'wet') wetCount++;
      else if (change.type === 'dry') dryCount++;
      else if (change.type === 'poop') poopCount++;
    });

    const total = changes.length;
    const daysWithData = Math.max(1, uniqueDays.size);

    return {
      totalDiapers: total,
      wetDiapers: wetCount,
      dryDiapers: dryCount,
      poopDiapers: poopCount,
      avgPerDay: Math.round((total / daysWithData) * 10) / 10,
      totalCost: 0,
      trend: 'stable'
    };
  }

  private countCompletedVaccines(childId: string): number {
    // Placeholder - implement based on your vaccine service structure
    return 0;
  }

  private countActiveTreatments(childId: string, startDate: Date, endDate: Date): number {
    const allTreatments = this.treatmentService.allTreatments();
    return allTreatments.filter((t: any) =>
      t.childId === childId &&
      new Date(t.startDate) <= endDate &&
      (t.status === 'active' || new Date(t.lastModified) >= startDate)
    ).length;
  }

  private calculateTemperatureStats(childId: string, startDate: Date, endDate: Date): MonthlyTemperatureStats {
    const allTemperatures = this.temperatureService.getAllTemperatures()();
    
    const temperatures = allTemperatures.filter((t: Temperature) =>
      t.childId === childId &&
      new Date(t.date) >= startDate &&
      new Date(t.date) <= endDate
    );

    if (!temperatures.length) {
      return {
        totalReadings: 0,
        avgTemperature: null,
        minTemperature: null,
        maxTemperature: null,
        feverCount: 0,
        highFeverCount: 0
      };
    }

    const values = temperatures.map(t => t.value); // Values are stored in Celsius
    const sum = values.reduce((acc, val) => acc + val, 0);
    const avg = sum / values.length;
    const min = Math.min(...values);
    const max = Math.max(...values);
    
    const feverCount = values.filter(v => v >= 37.5).length;
    const highFeverCount = values.filter(v => v >= 38.5).length;

    return {
      totalReadings: temperatures.length,
      avgTemperature: Math.round(avg * 10) / 10,
      minTemperature: Math.round(min * 10) / 10,
      maxTemperature: Math.round(max * 10) / 10,
      feverCount,
      highFeverCount
    };
  }

  private calculateAgeInMonths(birthDate: Date, referenceDate: Date): number {
    const months = referenceDate.getMonth() - birthDate.getMonth() + 
      (referenceDate.getFullYear() - birthDate.getFullYear()) * 12;
    return Math.max(0, months);
  }
}
