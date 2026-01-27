import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { UserScopedStorageService } from './user-scoped-storage.service';
import { ActiveTummyTimeSession, TummyTimeEntry } from '../models/tummy-time.model';

@Injectable({ providedIn: 'root' })
export class TummyTimeService {
  private scopedStorage = inject(UserScopedStorageService);
  private entries = signal<TummyTimeEntry[]>(this.loadEntries());
  private activeSessions = signal<ActiveTummyTimeSession[]>(this.loadActiveSessions());

  getAll = computed(() => this.entries());

  constructor() {
    effect(() => {
      this.scopedStorage.scope();
      this.entries.set(this.loadEntries());
      this.activeSessions.set(this.loadActiveSessions());
    });
  }

  refresh(): void {
    this.entries.set(this.loadEntries());
    this.activeSessions.set(this.loadActiveSessions());
  }

  private loadEntries(): TummyTimeEntry[] {
    try {
      const stored = this.scopedStorage.getItem('tummy_time_entries');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }

  private saveEntries(): void {
    this.scopedStorage.setItem('tummy_time_entries', JSON.stringify(this.entries()));
  }

  private loadActiveSessions(): ActiveTummyTimeSession[] {
    try {
      const stored = this.scopedStorage.getItem('active_tummy_time_sessions');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }

  private saveActiveSessions(): void {
    const sessions = this.activeSessions();
    if (sessions.length === 0) {
      this.scopedStorage.removeItem('active_tummy_time_sessions');
    } else {
      this.scopedStorage.setItem('active_tummy_time_sessions', JSON.stringify(sessions));
    }
  }

  getEntriesForChild(childId: string) {
    return computed(() =>
      this.entries()
        .filter(e => e.childId === childId)
        .sort((a, b) => new Date(`${b.date}T${b.endTime}`).getTime() - new Date(`${a.date}T${a.endTime}`).getTime())
    );
  }

  getActiveSession(childId: string): ActiveTummyTimeSession | null {
    return this.activeSessions().find(s => s.childId === childId) || null;
  }

  startSession(childId: string, notes = ''): void {
    const active = this.activeSessions();
    if (active.some(s => s.childId === childId)) {
      return;
    }

    const startTime = new Date().toISOString();
    this.activeSessions.set([...active, { childId, startTime, notes }]);
    this.saveActiveSessions();
  }

  stopSession(childId: string, note = ''): TummyTimeEntry | null {
    const active = this.activeSessions();
    const session = active.find(s => s.childId === childId);
    if (!session) {
      return null;
    }

    const startDate = new Date(session.startTime);
    const endDate = new Date();
    const duration = Math.max(1, Math.round((endDate.getTime() - startDate.getTime()) / 60000));
    const date = endDate.toISOString().split('T')[0];

    const entry: TummyTimeEntry = {
      id: Date.now().toString(36),
      childId,
      date,
      startTime: this.formatTime(startDate),
      endTime: this.formatTime(endDate),
      duration,
      notes: note || session.notes,
      createdAt: new Date().toISOString()
    };

    this.entries.update(list => [entry, ...list]);
    this.saveEntries();

    this.activeSessions.set(active.filter(s => s.childId !== childId));
    this.saveActiveSessions();

    return entry;
  }

  addManualEntry(childId: string, minutes: number, note = ''): TummyTimeEntry {
    const now = new Date();
    const endDate = new Date(now);
    const startDate = new Date(now.getTime() - Math.max(1, minutes) * 60000);
    const date = endDate.toISOString().split('T')[0];

    const entry: TummyTimeEntry = {
      id: Date.now().toString(36),
      childId,
      date,
      startTime: this.formatTime(startDate),
      endTime: this.formatTime(endDate),
      duration: Math.max(1, Math.round(minutes)),
      notes: note,
      createdAt: new Date().toISOString()
    };

    this.entries.update(list => [entry, ...list]);
    this.saveEntries();
    return entry;
  }

  getTodayTotalMinutes(childId: string, todayIso: string): number {
    return this.entries()
      .filter(e => e.childId === childId && e.date === todayIso)
      .reduce((sum, e) => sum + e.duration, 0);
  }

  deleteByChild(childId: string): void {
    this.entries.update(list => list.filter(e => e.childId !== childId));
    this.activeSessions.set(this.activeSessions().filter(s => s.childId !== childId));
    this.saveEntries();
    this.saveActiveSessions();
  }

  exportData(): TummyTimeEntry[] {
    return this.entries();
  }

  setFromDrive(entries: TummyTimeEntry[]): void {
    this.entries.set(entries || []);
    this.saveEntries();
  }

  private formatTime(date: Date): string {
    const h = date.getHours().toString().padStart(2, '0');
    const m = date.getMinutes().toString().padStart(2, '0');
    return `${h}:${m}`;
  }
}
