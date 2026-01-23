import { Injectable, inject } from '@angular/core';
import { signal, computed, effect } from '@angular/core';
import { SleepEntry, DailySleepSummary } from '../models/sleep.model';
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
      return stored ? JSON.parse(stored) : [];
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
  }

  private loadActiveTracking(): { childId: string; startTime: string }[] {
    try {
      const stored = this.scopedStorage.getItem('active_sleep_tracking');
      const parsed = stored ? JSON.parse(stored) : [];
      // Normalize legacy entries that stored only HH:MM into ISO timestamps for today
      if (!Array.isArray(parsed)) return [];

      let needsSave = false;
      const normalized = parsed.map(t => {
        if (t?.startTime && typeof t.startTime === 'string' && !t.startTime.includes('T')) {
          const today = new Date().toISOString().split('T')[0];
          needsSave = true;
          return { ...t, startTime: `${today}T${t.startTime}:00` };
        }
        return t;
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

    // Ensure we always persist ISO timestamps (guard against legacy HH:MM writes)
    const normalized = tracking.map(t => {
      if (t?.startTime && typeof t.startTime === 'string' && !t.startTime.includes('T')) {
        const today = new Date().toISOString().split('T')[0];
        return { ...t, startTime: `${today}T${t.startTime}:00` };
      }
      return t;
    });

    if (normalized.length > 0) {
      this.scopedStorage.setItem('active_sleep_tracking', JSON.stringify(normalized));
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
    const endTime = now.toTimeString().slice(0, 5); // HH:MM for display
    const startTimeFormatted = startTimestamp.toTimeString().slice(0, 5); // HH:MM for display
    const date = now.toISOString().split('T')[0];

    // Calculate duration from timestamps
    const durationMs = now.getTime() - startTimestamp.getTime();
    const duration = Math.floor(durationMs / 1000 / 60); // minutes

    const newEntry: SleepEntry = {
      id: Date.now().toString(),
      childId,
      date,
      startTime: startTimeFormatted,
      endTime,
      duration,
      quality: 'good',
      notes: 'Tracking automat',
      createdAt: new Date().toISOString()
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
        .sort((a, b) => {
          const dateA = new Date(`${a.date}T${a.endTime}`);
          const dateB = new Date(`${b.date}T${b.endTime}`);
          return dateB.getTime() - dateA.getTime();
        })
    );
  }

  getDailySummary(childId: string, date: string): DailySleepSummary {
    const entries = this.sleepEntries().filter(e => e.childId === childId && e.date === date);
    const totalMinutes = entries.reduce((sum, e) => sum + e.duration, 0);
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
      const dateStr = date.toISOString().split('T')[0];
      summaries.push(this.getDailySummary(childId, dateStr));
    }

    return summaries;
  }

  addSleep(entry: Omit<SleepEntry, 'id' | 'createdAt' | 'duration'>): SleepEntry {
    // Calculate duration
    const [startHour, startMin] = entry.startTime.split(':').map(Number);
    const [endHour, endMin] = entry.endTime.split(':').map(Number);
    
    let startTotalMin = startHour * 60 + startMin;
    let endTotalMin = endHour * 60 + endMin;

    // Handle overnight sleep
    if (endTotalMin < startTotalMin) {
      endTotalMin += 24 * 60; // Add 24 hours
    }

    const duration = endTotalMin - startTotalMin;

    const newEntry: SleepEntry = {
      ...entry,
      id: Date.now().toString(),
      duration,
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

        let duration = entry.duration;
        if (updates.startTime || updates.endTime) {
          const [startHour, startMin] = (updates.startTime || entry.startTime).split(':').map(Number);
          const [endHour, endMin] = (updates.endTime || entry.endTime).split(':').map(Number);
          
          let startTotalMin = startHour * 60 + startMin;
          let endTotalMin = endHour * 60 + endMin;

          if (endTotalMin < startTotalMin) {
            endTotalMin += 24 * 60;
          }

          duration = endTotalMin - startTotalMin;
        }

        return { ...entry, ...updates, duration };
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
    this.sleepEntries.set(entries);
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
