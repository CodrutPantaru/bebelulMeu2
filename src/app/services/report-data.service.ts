import { Injectable, inject } from '@angular/core';
import { UserScopedStorageService } from './user-scoped-storage.service';
import { MeasurementService } from './measurement.service';
import {
  FeedingEntry,
  DiaperEntry,
  SleepEntry,
  TreatmentEntry,
  VaccineEntry,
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
    return this.getEntries<FeedingEntry>(this.KEYS.feeding);
  }

  /**
   * Get all diaper entries from storage
   */
  getDiaperEntries(): DiaperEntry[] {
    return this.getEntries<DiaperEntry>(this.KEYS.diapers);
  }

  /**
   * Get all sleep entries from storage
   */
  getSleepEntries(): SleepEntry[] {
    return this.getEntries<SleepEntry>(this.KEYS.sleep);
  }

  /**
   * Get all treatment entries from storage
   */
  getTreatmentEntries(): TreatmentEntry[] {
    return this.getEntries<TreatmentEntry>(this.KEYS.treatments);
  }

  /**
   * Get all vaccine entries from storage
   */
  getVaccineEntries(): VaccineEntry[] {
    return this.getEntries<VaccineEntry>(this.KEYS.vaccines);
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
    const parsed = this.getBabyData();
    if (!parsed?.children || !parsed.activeChildId) return 'Child';

    const activeChild = parsed.children.find((c: any) => c.id === parsed.activeChildId);
    return activeChild?.name || 'Child';
  }

  private getActiveChildId(): string | null {
    const parsed = this.getBabyData();
    return parsed?.activeChildId ?? null;
  }

  private getBabyData(): any | null {
    try {
      const data = this.scopedStorage.getItem('baby_app_data');
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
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
            kind: 'pee',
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
            kind: 'poo',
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
