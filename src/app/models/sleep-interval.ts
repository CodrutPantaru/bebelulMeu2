import type { SleepEntry } from './sleep.model';

export function localDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function manualSleepInterval({ date, startTime, endTime }: Pick<SleepEntry, 'date' | 'startTime' | 'endTime'>) {
  const start = new Date(`${date}T${startTime}`);
  const wakeDay = new Date(`${date}T00:00`);
  // Advance the calendar date before setting the clock to allow for a daylight saving change.
  if (endTime < startTime) wakeDay.setDate(wakeDay.getDate() + 1);
  const end = new Date(`${localDateKey(wakeDay)}T${endTime}`);
  return { start, end };
}

export function sleepInterval(entry: SleepEntry): { start: Date; end: Date } {
  if (entry.startAt && entry.endAt) {
    const start = new Date(entry.startAt);
    const end = new Date(entry.endAt);
    if (end >= start) return { start, end };
  }

  // The old timer saved the UTC wake date with local clock times. Use the creation
  // instant to recover the local wake day when it still agrees with the record.
  if (entry.notes === 'Tracking automat') {
    const created = new Date(entry.createdAt ?? '');
    const matchesWake = Number.isFinite(created.getTime()) &&
      created.toTimeString().slice(0, 5) === entry.endTime &&
      (created.toISOString().slice(0, 10) === entry.date || localDateKey(created) === entry.date);
    const wakeDate = matchesWake ? localDateKey(created) : entry.date;
    const end = new Date(`${wakeDate}T${entry.endTime}`);
    const startDay = new Date(`${wakeDate}T00:00`);
    if (entry.startTime > entry.endTime || entry.duration >= 1440) {
      startDay.setDate(startDay.getDate() - 1);
    }
    return { start: new Date(`${localDateKey(startDay)}T${entry.startTime}`), end };
  }
  return manualSleepInterval(entry);
}

/** Whole elapsed minutes in [from, until). Keep the same minute boundary across adjacent days. */
export function minutesInRange(start: Date, end: Date, from: Date, until: Date): number {
  const elapsed = (at: Date) =>
    Math.floor(Math.max(0, Math.min(end.getTime(), at.getTime()) - start.getTime()) / 60_000);
  const minutes = elapsed(until) - elapsed(from);
  return minutes > 0 ? minutes : 0;
}

export function sleepMinutesInRange(entry: SleepEntry, from: Date, until: Date): number {
  const { start, end } = sleepInterval(entry);
  return minutesInRange(start, end, from, until);
}
