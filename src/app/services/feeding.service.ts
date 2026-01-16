import { Injectable, signal, computed, effect, inject } from '@angular/core';
import { FeedingEntry } from '../models/feeding.model';
import { UserScopedStorageService } from './user-scoped-storage.service';

@Injectable({ providedIn: 'root' })
export class FeedingService {
  private storageKey = 'feedings_by_child';
  private feedingsSignal = signal<FeedingEntry[]>([]);
  private scopedStorage = inject(UserScopedStorageService);

  allFeedings = computed(() => this.feedingsSignal());

  constructor() {
    this.loadFromStorage();
    effect(() => {
      this.scopedStorage.scope();
      this.loadFromStorage();
    });
    effect(() => {
      this.scopedStorage.setItem(this.storageKey, JSON.stringify(this.feedingsSignal()));
    });
  }

  private loadFromStorage() {
    try {
      const stored = this.scopedStorage.getItem(this.storageKey);
      console.log('[FeedingService] loadFromStorage - key:', this.storageKey, 'stored:', stored);
      if (!stored) {
        console.log('[FeedingService] No data in storage');
        return;
      }
      const parsed = JSON.parse(stored) as FeedingEntry[];
      const normalized = parsed.map(item => ({
        ...item,
        volumeMl: Number(item.volumeMl) || 0,
        preparedVolumeMl: item.preparedVolumeMl !== undefined ? Number(item.preparedVolumeMl) || 0 : undefined,
        preparedPortions: item.preparedPortions !== undefined ? Number(item.preparedPortions) || 0 : undefined,
        timestamp: typeof item.timestamp === 'string' ? item.timestamp : new Date(item.timestamp).toISOString()
      }));
      console.log('[FeedingService] Loaded', normalized.length, 'entries');
      this.feedingsSignal.set(normalized);
    } catch (err) {
      console.error('[FeedingService] Load failed:', err);
    }
  }

  refresh() {
    console.log('[FeedingService] refresh() called');
    this.scopedStorage.scope();
    this.loadFromStorage();
  }

  getFeedingsByChild(childId: string) {
    return computed(() =>
      this.feedingsSignal()
        .filter(f => f.childId === childId)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    );
  }

  addFeeding(entry: Omit<FeedingEntry, 'id'>): FeedingEntry {
    const newEntry: FeedingEntry = {
      ...entry,
      id: `feed-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      volumeMl: Number(entry.volumeMl) || 0,
      preparedVolumeMl: entry.preparedVolumeMl !== undefined ? Number(entry.preparedVolumeMl) || 0 : undefined,
      preparedPortions: entry.preparedPortions !== undefined ? Number(entry.preparedPortions) || 0 : undefined,
      timestamp: new Date(entry.timestamp).toISOString()
    };
    console.log('[FeedingService] addFeeding:', newEntry);
    this.feedingsSignal.update(list => [...list, newEntry]);
    console.log('[FeedingService] Signal updated, total entries:', this.feedingsSignal().length);
    return newEntry;
  }

  updateFeeding(id: string, updates: Partial<Omit<FeedingEntry, 'id'>>) {
    this.feedingsSignal.update(list =>
      list.map(item =>
        item.id === id
          ? {
              ...item,
              ...updates,
              volumeMl: updates.volumeMl !== undefined ? Number(updates.volumeMl) : item.volumeMl,
              preparedVolumeMl: updates.preparedVolumeMl !== undefined ? Number(updates.preparedVolumeMl) : item.preparedVolumeMl,
              preparedPortions: updates.preparedPortions !== undefined ? Number(updates.preparedPortions) : item.preparedPortions,
              timestamp: updates.timestamp ? new Date(updates.timestamp).toISOString() : item.timestamp
            }
          : item
      )
    );
  }

  deleteFeeding(id: string) {
    this.feedingsSignal.update(list => list.filter(item => item.id !== id));
  }

  deleteByChild(childId: string) {
    this.feedingsSignal.update(list => list.filter(item => item.childId !== childId));
  }

  getDailyTotal(childId: string, date: string): number {
    const targetDate = new Date(date);
    const yyyy = targetDate.getFullYear();
    const mm = targetDate.getMonth();
    const dd = targetDate.getDate();
    return this.feedingsSignal()
      .filter(f => f.childId === childId)
      .filter(f => {
        const d = new Date(f.timestamp);
        return d.getFullYear() === yyyy && d.getMonth() === mm && d.getDate() === dd;
      })
      .reduce((sum, f) => sum + (Number(f.volumeMl) || 0), 0);
  }

  getTotalsForLastNDays(childId: string, days: number): { date: string; total: number }[] {
    const now = new Date();
    const results: { date: string; total: number }[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const dateStr = day.toISOString().split('T')[0];
      results.push({ date: dateStr, total: this.getDailyTotal(childId, dateStr) });
    }
    return results;
  }

  setFeedingsFromDrive(feedings: FeedingEntry[]) {
    this.feedingsSignal.set((feedings || []).map(f => ({
      ...f,
      volumeMl: Number(f.volumeMl) || 0,
      preparedVolumeMl: f.preparedVolumeMl !== undefined ? Number(f.preparedVolumeMl) || 0 : undefined,
      preparedPortions: f.preparedPortions !== undefined ? Number(f.preparedPortions) || 0 : undefined,
      timestamp: f.timestamp ? (typeof f.timestamp === 'string' ? f.timestamp : new Date(f.timestamp).toISOString()) : new Date().toISOString()
    })));
  }

  exportData(): FeedingEntry[] {
    return this.feedingsSignal();
  }
}
