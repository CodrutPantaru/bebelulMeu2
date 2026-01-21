/**
 * Type definitions for report data domains
 */
import { Measurement } from './measurement.model';
export type FeedingType = 'natural' | 'bottle_breastmilk' | 'formula';

export interface FeedingEntry {
  id: string;
  datetime: string; // ISO 8601 datetime
  type: FeedingType;
  amountMl?: number;
  durationMin?: number;
  notes?: string;
}

export type DiaperKind = 'pee' | 'poo' | 'mixed';

export interface DiaperEntry {
  id: string;
  datetime: string; // ISO 8601 datetime
  kind: DiaperKind;
  notes?: string;
}

export interface SleepEntry {
  id: string;
  start: string; // ISO 8601 datetime
  end: string; // ISO 8601 datetime
  notes?: string;
}

export interface TreatmentEntry {
  id: string;
  datetime: string; // ISO 8601 datetime
  name: string;
  dose: number;
  unit: string;
  notes?: string;
}

export type VaccineStatus = 'done' | 'planned' | 'scheduled';

export interface VaccineEntry {
  id: string;
  date: string; // ISO 8601 date or datetime
  name: string;
  status: VaccineStatus;
  notes?: string;
}

export interface MeasurementSummaryEntry {
  type: Measurement['type'];
  value: number;
  unit: string;
  date: string; // ISO 8601 datetime
}

/**
 * Report generation options
 */
export interface ReportOptions {
  dateFrom: Date;
  dateTo: Date;
  includeSections: {
    feeding: boolean;
    diapers: boolean;
    sleep: boolean;
    treatments: boolean;
    vaccinations: boolean;
    measurements: boolean;
  };
  feedingFilters: {
    types: FeedingType[];
    includeChart: boolean;
  };
  sleepFilters: {
    includeChart: boolean;
  };
}

/**
 * Summary statistics for the report
 */
export interface ReportSummary {
  feeding: {
    total: number;
    byType: Record<FeedingType, number>;
  };
  diapers: {
    total: number;
    byKind: Record<DiaperKind, number>;
  };
  sleep: {
    totalDurationHours: number;
    averageDurationPerDayHours: number;
    entriesCount: number;
  };
  treatments: {
    total: number;
  };
  vaccinations: {
    done: number;
    planned: number;
  };
  measurements: {
    total: number;
    latestByType: MeasurementSummaryEntry[];
  };
}

/**
 * Daily aggregated data for charts
 */
export interface DailyData {
  date: string; // YYYY-MM-DD
  [key: string]: any;
}

export interface FeedingDailyData extends DailyData {
  natural: number;
  bottle_breastmilk: number;
  formula: number;
}

export interface SleepDailyData extends DailyData {
  totalHours: number;
}

export interface DiaperDailyData extends DailyData {
  pee: number;
  poo: number;
  mixed: number;
}
