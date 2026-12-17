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
  FeedingType,
  DiaperKind,
  VaccineStatus,
  ReportSummary,
  FeedingDailyData,
  SleepDailyData,
  DiaperDailyData,
  MeasurementSummaryEntry,
} from '../models/report-types';
import { Measurement } from '../models/measurement.model';
import { minutesInRange } from '../models/sleep-interval';

/**
 * Parse a date string to a Date object (timezone-safe)
 */
export function parseDate(dateStr: string): Date {
  return new Date(dateStr);
}

/**
 * Format a Date object to YYYY-MM-DD
 */
export function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Format a Date object to DD/MM/YYYY HH:mm
 */
export function formatDateTime(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day}/${month}/${year} ${hours}:${minutes}`;
}

/**
 * Filter items by date range (inclusive)
 * @param items Array of items to filter
 * @param getDate Function to extract date from item
 * @param from Start date (inclusive, from 00:00:00)
 * @param to End date (inclusive, to 23:59:59)
 */
export function filterByDateRange<T>(
  items: T[],
  getDate: (item: T) => string,
  from: Date,
  to: Date
): T[] {
  const fromTime = new Date(from).setHours(0, 0, 0, 0);
  const toTime = new Date(to).setHours(23, 59, 59, 999);

  return items.filter((item) => {
    const itemDate = parseDate(getDate(item)).getTime();
    return itemDate >= fromTime && itemDate <= toTime;
  });
}

/**
 * Group items by day (YYYY-MM-DD)
 * @param items Array of items to group
 * @param getDate Function to extract date from item
 */
export function groupByDay<T>(items: T[], getDate: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();

  items.forEach((item) => {
    const date = parseDate(getDate(item));
    const dayKey = formatDate(date);

    if (!groups.has(dayKey)) {
      groups.set(dayKey, []);
    }
    groups.get(dayKey)!.push(item);
  });

  return groups;
}

/**
 * Calculate duration in hours between two date strings
 */
export function calculateDurationHours(start: string, end: string): number {
  const startTime = parseDate(start).getTime();
  const endTime = parseDate(end).getTime();
  return (endTime - startTime) / (1000 * 60 * 60);
}

/**
 * Calculate duration in minutes between two date strings
 */
export function calculateDurationMinutes(start: string, end: string): number {
  const startTime = parseDate(start).getTime();
  const endTime = parseDate(end).getTime();
  return (endTime - startTime) / (1000 * 60);
}

function sleepBounds(from: Date, to: Date) {
  const first = new Date(from);
  first.setHours(0, 0, 0, 0);
  const until = new Date(to);
  until.setHours(24, 0, 0, 0);
  return { first, until };
}

export function filterSleepByDateRange(entries: SleepEntry[], from: Date, to: Date) {
  const { first, until } = sleepBounds(from, to);
  return entries.filter(entry => {
    const start = parseDate(entry.start);
    const end = parseDate(entry.end);
    return start < until && end > first && end > start;
  });
}

// Keep a single record per session in the summary, but split it at each
// local midnight for the chart and the daily subtotals in the PDF.
export function sleepSlicesByDay(entries: SleepEntry[], from: Date, to: Date) {
  const { first, until } = sleepBounds(from, to);
  return entries.flatMap(entry => {
    const start = parseDate(entry.start);
    const end = parseDate(entry.end);
    let cursor = new Date(Math.max(+first, +start));
    const parts = [];
    while (cursor < end && cursor < until) {
      const midnight = new Date(cursor);
      midnight.setHours(24, 0, 0, 0);
      const limit = end < midnight ? end : midnight;
      const minutes = minutesInRange(start, end, cursor, limit);
      if (minutes > 0) parts.push({ start: cursor, end: limit, minutes, quality: entry.quality });
      cursor = limit;
    }
    return parts;
  });
}

/**
 * Compute summary statistics for the report
 */
export function computeSummary(
  feedingEntries: FeedingEntry[],
  diaperEntries: DiaperEntry[],
  sleepEntries: SleepEntry[],
  treatmentEntries: TreatmentEntry[],
  vaccineEntries: VaccineEntry[],
  measurementEntries: Measurement[],
  temperatureEntries: TemperatureEntry[],
  diversificationEntries: DiversificareEntry[],
  developmentEntries: DevelopmentEntry[],
  teethingEntries: TeethingEntry[],
  diaperStocks: DiaperStockEntry[],
  formulaStocks: FormulaStockEntry[],
  medicineStocks: MedicineStockEntry[],
  dateFrom: Date,
  dateTo: Date
): ReportSummary {
  // Filter entries by date range
  const feeding = filterByDateRange(feedingEntries, (e) => e.datetime, dateFrom, dateTo);
  const diapers = filterByDateRange(diaperEntries, (e) => e.datetime, dateFrom, dateTo);
  const sleep = filterSleepByDateRange(sleepEntries, dateFrom, dateTo);
  const treatments = filterByDateRange(treatmentEntries, (e) => e.datetime, dateFrom, dateTo);
  const vaccines = filterByDateRange(vaccineEntries, (e) => e.date, dateFrom, dateTo);
  const measurements = filterByDateRange(
    measurementEntries,
    (e) => (e.date instanceof Date ? e.date.toISOString() : new Date(e.date).toISOString()),
    dateFrom,
    dateTo
  );
  const temps = filterByDateRange(temperatureEntries, (e) => e.datetime, dateFrom, dateTo);
  const diversification = filterByDateRange(diversificationEntries, (e) => e.introducedAt, dateFrom, dateTo);
  const development = filterByDateRange(developmentEntries.filter(d => !!d.completedAt) as any, (e: any) => e.completedAt, dateFrom, dateTo);
  const teething = filterByDateRange(teethingEntries.filter(t => !!t.emergedAt) as any, (e: any) => e.emergedAt, dateFrom, dateTo);

  // Feeding summary
  const feedingByType: Record<FeedingType, number> = {
    natural: 0,
    bottle_breastmilk: 0,
    formula: 0,
  };
  feeding.forEach((entry) => {
    feedingByType[entry.type]++;
  });

  // Diaper summary
  const diapersByKind: Record<DiaperKind, number> = {
    wet: 0,
    poop: 0,
    mixed: 0,
  };
  diapers.forEach((entry) => {
    diapersByKind[entry.kind]++;
  });

  // Sleep summary
  const { first, until } = sleepBounds(dateFrom, dateTo);
  const totalSleepHours = sleep.reduce((minutes, entry) =>
    minutes + minutesInRange(parseDate(entry.start), parseDate(entry.end), first, until), 0) / 60;
  const calendarDay = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
  const daysDiff = Math.max(1, calendarDay(until) - calendarDay(first));
  const avgSleepPerDay = totalSleepHours / daysDiff;

  // Vaccine summary
  const vaccineDone = vaccines.filter((v) => v.status === 'done').length;
  const vaccinePlanned = vaccines.filter((v) => v.status === 'planned').length;

  const measurementUnits: Record<Measurement['type'], string> = {
    height: 'cm',
    weight: 'g',
    headCircumference: 'cm',
  };

  const latestMeasurements = computeLatestMeasurements(measurements, measurementUnits);

  const tempAvg = temps.length > 0 ? temps.reduce((sum, t) => sum + t.valueC, 0) / temps.length : 0;
  const tempMax = temps.length > 0 ? Math.max(...temps.map(t => t.valueC)) : 0;

  const likedFoods = diversification.filter(f => f.liked).length;
  const rejectedFoods = diversification.filter(f => f.rejected).length;

  const devCompleted = development.filter(d => d.completedAt).length;
  const devTotal = developmentEntries.length;

  const teethEmerged = teething.filter(t => t.emergedAt).length;

  return {
    feeding: {
      total: feeding.length,
      byType: feedingByType,
    },
    diapers: {
      total: diapers.length,
      byKind: diapersByKind,
    },
    sleep: {
      totalDurationHours: totalSleepHours,
      averageDurationPerDayHours: avgSleepPerDay,
      entriesCount: sleep.length,
    },
    treatments: {
      total: treatments.length,
    },
    vaccinations: {
      done: vaccineDone,
      planned: vaccinePlanned,
    },
    measurements: {
      total: measurements.length,
      latestByType: latestMeasurements,
    },
    temperature: {
      total: temps.length,
      avgCelsius: tempAvg,
      maxCelsius: tempMax,
    },
    diversification: {
      total: diversification.length,
      liked: likedFoods,
      rejected: rejectedFoods,
    },
    development: {
      completed: devCompleted,
      total: devTotal,
    },
    teething: {
      emerged: teethEmerged,
      total: teethingEntries.length,
    },
    stocks: {
      diapers: diaperStocks.length,
      formulas: formulaStocks.length,
      medicines: medicineStocks.length,
    },
  };
}

function computeLatestMeasurements(
  measurements: Measurement[],
  measurementUnits: Record<Measurement['type'], string>
): MeasurementSummaryEntry[] {
  const latestByType = new Map<Measurement['type'], Measurement>();

  measurements.forEach((measurement) => {
    const existing = latestByType.get(measurement.type);
    const measurementDate = measurement.date instanceof Date ? measurement.date : new Date(measurement.date);

    if (!existing) {
      latestByType.set(measurement.type, measurement);
      return;
    }

    const existingDate = existing.date instanceof Date ? existing.date : new Date(existing.date);
    if (measurementDate.getTime() > existingDate.getTime()) {
      latestByType.set(measurement.type, measurement);
    }
  });

  return Array.from(latestByType.values()).map((measurement) => {
    const date = measurement.date instanceof Date ? measurement.date : new Date(measurement.date);
    return {
      type: measurement.type,
      value: measurement.value,
      unit: measurementUnits[measurement.type],
      date: date.toISOString(),
    };
  });
}

/**
 * Compute daily feeding data for charts
 */
export function computeFeedingSeriesByDay(
  entries: FeedingEntry[],
  dateFrom: Date,
  dateTo: Date
): FeedingDailyData[] {
  const filtered = filterByDateRange(entries, (e) => e.datetime, dateFrom, dateTo);
  const grouped = groupByDay(filtered, (e) => e.datetime);

  const result: FeedingDailyData[] = [];
  const currentDate = new Date(dateFrom);

  while (currentDate <= dateTo) {
    const dayKey = formatDate(currentDate);
    const dayEntries = grouped.get(dayKey) || [];

    const data: FeedingDailyData = {
      date: dayKey,
      natural: 0,
      bottle_breastmilk: 0,
      formula: 0,
      totalEntries: 0,
      totalMl: 0,
    };

    dayEntries.forEach((entry) => {
      data[entry.type]++;
      data.totalEntries++;
      data.totalMl += entry.amountMl || 0;
    });

    result.push(data);
    currentDate.setDate(currentDate.getDate() + 1);
  }

  return result;
}

/**
 * Compute daily sleep data for charts
 */
export function computeSleepSeriesByDay(
  entries: SleepEntry[],
  dateFrom: Date,
  dateTo: Date
): SleepDailyData[] {
  const totals = new Map<string, number>();
  for (const part of sleepSlicesByDay(entries, dateFrom, dateTo)) {
    const day = formatDate(part.start);
    totals.set(day, (totals.get(day) ?? 0) + part.minutes);
  }

  const result: SleepDailyData[] = [];
  const { first: currentDate, until } = sleepBounds(dateFrom, dateTo);

  while (currentDate < until) {
    const dayKey = formatDate(currentDate);
    result.push({ date: dayKey, totalHours: (totals.get(dayKey) ?? 0) / 60 });

    currentDate.setDate(currentDate.getDate() + 1);
  }

  return result;
}

/**
 * Compute daily diaper data for charts
 */
export function computeDiaperSeriesByDay(
  entries: DiaperEntry[],
  dateFrom: Date,
  dateTo: Date
): DiaperDailyData[] {
  const filtered = filterByDateRange(entries, (e) => e.datetime, dateFrom, dateTo);
  const grouped = groupByDay(filtered, (e) => e.datetime);

  const result: DiaperDailyData[] = [];
  const currentDate = new Date(dateFrom);

  while (currentDate <= dateTo) {
    const dayKey = formatDate(currentDate);
    const dayEntries = grouped.get(dayKey) || [];

    const wet = dayEntries.filter((e) => e.kind === 'wet').length;
    const poop = dayEntries.filter((e) => e.kind === 'poop').length;
    const mixed = dayEntries.filter((e) => e.kind === 'mixed').length;

    result.push({
      date: dayKey,
      wet,
      poop,
      mixed,
    });

    currentDate.setDate(currentDate.getDate() + 1);
  }

  return result;
}

/**
 * Format duration for display
 */
export function formatDuration(durationMinutes: number): string {
  const hours = Math.floor(durationMinutes / 60);
  const minutes = Math.round(durationMinutes % 60);

  if (hours === 0) {
    return `${minutes}min`;
  }
  if (minutes === 0) {
    return `${hours}h`;
  }
  return `${hours}h ${minutes}min`;
}
