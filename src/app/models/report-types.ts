/**
 * Type definitions for report data domains
 */
import { Measurement } from './measurement.model';
import { DevelopmentCategory } from './development.model';
export type FeedingType = 'natural' | 'bottle_breastmilk' | 'formula';
export type ChartMode = 'stacked' | 'separate';
export type SleepQuality = 'excellent' | 'good' | 'fair' | 'poor' | 'very-poor';

export interface FeedingEntry {
  id: string;
  datetime: string; // ISO 8601 datetime
  type: FeedingType;
  amountMl?: number;
  durationMin?: number;
  notes?: string;
}

export type DiaperKind = 'wet' | 'poop' | 'mixed';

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
  quality?: SleepQuality;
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

export interface TemperatureEntry {
  id: string;
  datetime: string; // ISO 8601 datetime
  valueC: number; // Stored in Celsius
  notes?: string;
}

export interface DiversificareEntry {
  id: string;
  name: string;
  categoryKey: string;
  stage: string;
  introducedAt: string; // ISO date
  liked: boolean;
  rejected: boolean;
  allergens?: string[];
  notes?: string;
  lastTried?: string;
}

export interface DevelopmentEntry {
  id: string;
  milestoneId: string;
  category: DevelopmentCategory;
  ageMonths: number;
  completedAt?: string;
  notes?: string;
}

export interface TeethingEntry {
  id: string;
  toothId: string;
  emergedAt?: string;
  notes?: string;
}

export interface DiaperStockEntry {
  id: string;
  brandLabel: string;
  sizeLabel: string;
  stockCount: number;
  avgDailyUsage: number;
  lastRestockDate?: string;
}

export interface FormulaStockEntry {
  id: string;
  label: string;
  remainingPortions: number;
  avgDailyUsage: number;
  lastRestockDate?: string;
}

export interface MedicineStockEntry {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  status: string;
  openedAt?: string;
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
    temperature: boolean;
    diversification: boolean;
    development: boolean;
    teething: boolean;
    stocks: boolean;
  };
  feedingFilters: {
    types: FeedingType[];
    includeChart: boolean;
    chartMode: ChartMode;
  };
  diaperFilters: {
    includeChart: boolean;
    chartMode: ChartMode;
  };
  sleepFilters: {
    includeChart: boolean;
    qualities: SleepQuality[];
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
  temperature: {
    total: number;
    avgCelsius: number;
    maxCelsius: number;
  };
  diversification: {
    total: number;
    liked: number;
    rejected: number;
  };
  development: {
    completed: number;
    total: number;
  };
  teething: {
    emerged: number;
    total: number;
  };
  stocks: {
    diapers: number;
    formulas: number;
    medicines: number;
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
  totalEntries: number;
  totalMl: number;
}

export interface SleepDailyData extends DailyData {
  totalHours: number;
}

export interface DiaperDailyData extends DailyData {
  wet: number;
  poop: number;
  mixed: number;
}
