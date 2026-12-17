import { Injectable, effect, inject, signal, untracked } from '@angular/core';
import { ParentCareData, MilkContainer } from '../models/parent-care.model';
import { UserScopedStorageService } from './user-scoped-storage.service';

const emptyData = (): ParentCareData => ({ pumping: [], milk: [], episodes: [], symptoms: [], mother: [] });

@Injectable({ providedIn: 'root' })
export class ParentCareService {
  private storage = inject(UserScopedStorageService);
  private readonly key = 'parent_care_v1';
  readonly data = signal<ParentCareData>(emptyData());
  constructor() {
    this.reload();
    effect(() => { this.storage.scope(); untracked(() => this.reload()); });
  }
  private reload(): void {
    try {
      const parsed = JSON.parse(this.storage.getItem(this.key) || '{}');
      const data = emptyData();
      for (const key of Object.keys(data) as (keyof ParentCareData)[]) {
        if (Array.isArray(parsed[key])) (data[key] as unknown[]) = parsed[key];
      }
      this.data.set(data);
    } catch { this.data.set(emptyData()); }
  }
  private persist(data: ParentCareData): void {
    this.storage.setItem(this.key, JSON.stringify(data));
    this.data.set(data);
  }
  replaceData(data: ParentCareData): void {
    this.persist(data);
  }
  save<K extends keyof ParentCareData>(key: K, entry: ParentCareData[K][number]): void {
    const rows = this.data()[key] as { id: string }[];
    const next = rows.some(row => row.id === entry.id)
      ? rows.map(row => row.id === entry.id ? entry : row) : [entry, ...rows];
    this.persist({ ...this.data(), [key]: next });
  }
  remove(key: keyof ParentCareData, id: string): void {
    const next = { ...this.data(), [key]: this.data()[key].filter(row => row.id !== id) };
    if (key === 'episodes') next.symptoms = next.symptoms.filter(row => row.episodeId !== id);
    this.persist(next);
  }
  availableMilk(childId: string, now = Date.now()): MilkContainer[] {
    return this.data().milk.filter(row => row.childId === childId && row.remainingMl > 0 && Date.parse(row.expiresAt) > now)
      .sort((a, b) => Date.parse(a.expressedAt) - Date.parse(b.expressedAt));
  }
  consume(id: string, volume: number): void {
    const row = this.data().milk.find(item => item.id === id);
    if (!row || !Number.isFinite(volume) || volume <= 0 || volume > row.remainingMl || Date.parse(row.expiresAt) <= Date.now()) throw new Error('invalid');
    this.save('milk', { ...row, remainingMl: row.remainingMl - volume, updatedAt: new Date().toISOString() });
  }
  importData(input: Partial<ParentCareData>, childIds?: string[]): void {
    const next = { ...this.data() };
    for (const key of Object.keys(next) as (keyof ParentCareData)[]) {
      const incoming = input[key];
      if (!Array.isArray(incoming)) continue;
      const accepted = incoming.filter(row => key === 'mother' || !childIds || childIds.includes((row as {childId: string}).childId));
      const merged = new Map<string, any>(next[key].map(row => [row.id, row]));
      for (const row of accepted) {
        const old = merged.get(row.id);
        if (!old || Date.parse(row.updatedAt) >= Date.parse(old.updatedAt)) merged.set(row.id, row);
      }
      (next[key] as unknown[]) = [...merged.values()];
    }
    this.persist(next);
  }
}
