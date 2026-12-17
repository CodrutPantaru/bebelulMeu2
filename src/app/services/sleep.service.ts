import { Injectable, inject } from '@angular/core';
import { signal, computed, effect } from '@angular/core';
import { SleepEntry, DailySleepSummary } from '../models/sleep.model';
import { localDateKey, manualSleepInterval, minutesInRange, sleepInterval, sleepMinutesInRange } from '../models/sleep-interval';
import { UserScopedStorageService } from './user-scoped-storage.service';

@Injectable({
  providedIn: 'root'
})
export class SleepService {
  private scopedStorage = inject(UserScopedStorageService);
  private sleepEntries = signal<SleepEntry[]>(this.loadFromStorage());
  private activeSleepTracking = signal<{ childId: string; startTime: string }[]>(this.loadActiveTracking());

  getAllSleep = computed(() => this.sleepEntries());

  constructor() {
    effect(() => {
      this.scopedStorage.scope();
      this.sleepEntries.set(this.loadFromStorage());
      this.activeSleepTracking.set(this.loadActiveTracking());
    });
  }

  private loadFromStorage(): SleepEntry[] {
    try {
      const stored = this.scopedStorage.getItem('sleep_entries');
      const entries = stored ? JSON.parse(stored) : [];
      return Array.isArray(entries) ? entries.map(withSleepTimestamps) : [];
    } catch {
      return [];
    }
  }

  private saveToStorage(): void {
    this.scopedStorage.setItem('sleep_entries', JSON.stringify(this.sleepEntries()));
  }

  refresh(): void {
    this.scopedStorage.scope();
    this.sleepEntries.set(this.loadFromStorage());
    this.activeSleepTracking.set(this.loadActiveTracking());
  }

  private loadActiveTracking(): { childId: string; startTime: string }[] {
    try {
      const stored = this.scopedStorage.getItem('active_sleep_tracking');
      const parsed = stored ? JSON.parse(stored) : [];
      if (!Array.isArray(parsed)) return [];

      const now = new Date();
      let needsSave = false;
      const normalized = parsed.flatMap(t => {
        if (!t?.childId || typeof t.startTime !== 'string') return [];
        if (/^\d{2}:\d{2}$/.test(t.startTime)) {
          // A clock-only start after the current time belongs to yesterday.
          const day = new Date(now);
          if (t.startTime > now.toTimeString().slice(0, 5)) day.setDate(day.getDate() - 1);
          const start = new Date(`${localDateKey(day)}T${t.startTime}`);
          if (!Number.isFinite(start.getTime())) return [];
          needsSave = true;
          return [{ ...t, startTime: start.toISOString() }];
        }
        return Number.isFinite(Date.parse(t.startTime)) ? [t] : [];
      });

      if (needsSave) {
        this.scopedStorage.setItem('active_sleep_tracking', JSON.stringify(normalized));
      }

      return normalized;
    } catch {
      return [];
    }
  }

  private saveActiveTracking(): void {
    const tracking = this.activeSleepTracking();
    if (tracking.length > 0) {
      this.scopedStorage.setItem('active_sleep_tracking', JSON.stringify(tracking));
    } else {
      this.scopedStorage.removeItem('active_sleep_tracking');
    }
  }

  isTrackingSleep(childId: string): boolean {
    const tracking = this.activeSleepTracking();
    return tracking.some(t => t.childId === childId);
  }

  getActiveTracking(childId: string): { childId: string; startTime: string } | null {
    const tracking = this.activeSleepTracking();
    const found = tracking.find(t => t.childId === childId);
    return found || null;
  }

  startSleepTracking(childId: string): void {
    const now = new Date();
    const startTime = now.toISOString(); // Full timestamp for duration calculation
    
    const current = this.activeSleepTracking();
    // Don't add if already tracking this child
    if (current.some(t => t.childId === childId)) {
      return;
    }
    
    this.activeSleepTracking.set([
      ...current,
      { childId, startTime }
    ]);
    this.saveActiveTracking();
  }

  stopSleepTracking(childId: string): SleepEntry | null {
    const tracking = this.activeSleepTracking();
    const childTracking = tracking.find(t => t.childId === childId);
    
    if (!childTracking) {
      return null;
    }

    const now = new Date();
    const startTimestamp = new Date(childTracking.startTime);
    if (!(startTimestamp <= now)) return null;

    const newEntry: SleepEntry = {
      id: Date.now().toString(),
      childId,
      ...sleepTimes(startTimestamp, now),
      quality: 'good',
      notes: 'Tracking automat',
      createdAt: now.toISOString()
    };

    this.sleepEntries.update(entries => [newEntry, ...entries]);
    this.saveToStorage();

    // Remove this child from active tracking
    this.activeSleepTracking.set(tracking.filter(t => t.childId !== childId));
    this.saveActiveTracking();

    return newEntry;
  }

  getSleepByChild(childId: string) {
    return computed(() => 
      this.sleepEntries().filter(entry => entry.childId === childId)
        .sort((a, b) => sleepInterval(b).end.getTime() - sleepInterval(a).end.getTime())
    );
  }

  getDailySummary(childId: string, date: string): DailySleepSummary {
    const from = new Date(`${date}T00:00`);
    const until = new Date(from);
    until.setDate(until.getDate() + 1);
    const entries: SleepEntry[] = [];
    let totalMinutes = 0;
    for (const entry of this.sleepEntries()) {
      if (entry.childId !== childId) continue;
      const minutes = sleepMinutesInRange(entry, from, until);
      if (!minutes) continue;
      entries.push(entry);
      totalMinutes += minutes;
    }
    const qualities = entries.filter(e => e.quality).map(e => {
      const qualityMap = { excellent: 5, good: 4, fair: 3, poor: 2 };
      return qualityMap[e.quality as keyof typeof qualityMap] || 0;
    });
    const avgQuality = qualities.length > 0 ? qualities.reduce((a, b) => a + b, 0) / qualities.length : 0;

    return {
      date,
      totalMinutes,
      totalHours: Math.round((totalMinutes / 60) * 10) / 10,
      entries,
      quality: Math.round(avgQuality * 10) / 10
    };
  }

  getWeeklySummary(childId: string): DailySleepSummary[] {
    const summaries: DailySleepSummary[] = [];
    const today = new Date();

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = localDateKey(date);
      summaries.push(this.getDailySummary(childId, dateStr));
    }

    return summaries;
  }

  // Build chart totals in one pass over the sessions instead of rescanning all history per day.
  getMinutesByDay(childId: string, from: Date, until: Date): Map<string, number> {
    const totals = new Map<string, number>();
    for (const entry of this.sleepEntries()) {
      if (entry.childId !== childId) continue;
      const { start, end } = sleepInterval(entry);
      let cursor = new Date(Math.max(start.getTime(), from.getTime()));
      while (cursor < end && cursor < until) {
        const key = localDateKey(cursor);
        const nextDay = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1);
        const minutes = minutesInRange(start, end, cursor, nextDay < until ? nextDay : until);
        totals.set(key, (totals.get(key) ?? 0) + minutes);
        cursor = nextDay;
      }
    }
    return totals;
  }

  addSleep(entry: Omit<SleepEntry, 'id' | 'createdAt' | 'duration' | 'startAt' | 'endAt'>): SleepEntry {
    const { start, end } = manualSleepInterval(entry);
    const newEntry: SleepEntry = {
      ...entry,
      id: Date.now().toString(),
      ...sleepTimes(start, end),
      createdAt: new Date().toISOString()
    };

    this.sleepEntries.update(entries => [newEntry, ...entries]);
    this.saveToStorage();
    return newEntry;
  }

  updateSleep(id: string, updates: Partial<SleepEntry>): void {
    this.sleepEntries.update(entries =>
      entries.map(entry => {
        if (entry.id !== id) return entry;

        const updated = { ...entry, ...updates };
        // A notes-only edit must retain a tracked session's exact seconds and elapsed time.
        if (entry.date === updated.date && entry.startTime === updated.startTime &&
            entry.endTime === updated.endTime) return updated;
        const { start, end } = manualSleepInterval(updated);
        return { ...updated, ...sleepTimes(start, end) };
      })
    );
    this.saveToStorage();
  }

  deleteSleep(id: string): void {
    this.sleepEntries.update(entries => entries.filter(e => e.id !== id));
    this.saveToStorage();
  }

  getSleepById(id: string): SleepEntry | undefined {
    return this.sleepEntries().find(e => e.id === id);
  }

  exportData(): SleepEntry[] {
    return this.sleepEntries();
  }

  setFromDrive(entries: SleepEntry[]): void {
    this.sleepEntries.set(entries.map(withSleepTimestamps));
    this.saveToStorage();
  }

  deleteByChild(childId: string): void {
    this.sleepEntries.update(entries => entries.filter(e => e.childId !== childId));
    
    // Remove tracking for this child if exists
    const tracking = this.activeSleepTracking();
    this.activeSleepTracking.set(tracking.filter(t => t.childId !== childId));
    this.saveActiveTracking();
    
    this.saveToStorage();
  }
}

function sleepTimes(start: Date, end: Date) {
  return {
    date: localDateKey(start),
    startTime: start.toTimeString().slice(0, 5),
    endTime: end.toTimeString().slice(0, 5),
    startAt: start.toISOString(),
    endAt: end.toISOString(),
    duration: Math.floor((end.getTime() - start.getTime()) / 60_000),
  };
}

function withSleepTimestamps(entry: SleepEntry): SleepEntry {
  if (entry.startAt && entry.endAt) return entry;
  const { start, end } = sleepInterval(entry);
  if (!(end >= start)) return entry;
  return { ...entry, date: localDateKey(start), startAt: start.toISOString(), endAt: end.toISOString() };
}
