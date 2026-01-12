import { Injectable, signal, computed, effect, inject } from '@angular/core';
import { FormulaStock } from '../models/formula.model';
import { UserScopedStorageService } from './user-scoped-storage.service';

@Injectable({ providedIn: 'root' })
export class FormulaService {
  private storageKey = 'formula_by_child';
  formulaSignal = signal<FormulaStock[]>([]);
  private scopedStorage = inject(UserScopedStorageService);

  allFormula = computed(() => this.formulaSignal());

  constructor() {
    this.loadFromStorage();
    effect(() => {
      this.scopedStorage.scope();
      this.loadFromStorage();
    });
    effect(() => {
      this.scopedStorage.setItem(this.storageKey, JSON.stringify(this.formulaSignal()));
    });
  }

  private loadFromStorage() {
    try {
      const stored = this.scopedStorage.getItem(this.storageKey);
      if (!stored) return;
      const parsed = JSON.parse(stored);
      const normalized = this.normalizeList(Array.isArray(parsed) ? parsed : this.flattenLegacy(parsed));
      this.formulaSignal.set(normalized);
    } catch (err) {
      // Load failed
    }
  }

  private flattenLegacy(data: any): FormulaStock[] {
    if (!data || typeof data !== 'object') return [];
    // Older versions stored by childId. Flatten to a single list.
    const list: FormulaStock[] = [];
    Object.values(data).forEach((childList: any) => {
      if (!Array.isArray(childList)) return;
      childList.forEach(item => list.push(item as FormulaStock));
    });
    return list;
  }

  private normalizeList(items: any[]): FormulaStock[] {
    return (items || []).map(item => ({
      ...item,
      variant: item.variant ?? undefined,
      packageGrams: item.packageGrams !== undefined ? Number(item.packageGrams) : undefined,
      doseMl: Number(item.doseMl) || 150,
      stockCount: Number(item.stockCount) || 0,
      avgDailyUsage: Number(item.avgDailyUsage) || 0,
      lastRestockDate: item.lastRestockDate ? (typeof item.lastRestockDate === 'string' ? item.lastRestockDate : new Date(item.lastRestockDate).toISOString()) : new Date().toISOString(),
      lastModified: item.lastModified ? (typeof item.lastModified === 'string' ? item.lastModified : new Date(item.lastModified).toISOString()) : new Date().toISOString(),
      usedBy: Array.isArray(item.usedBy) ? item.usedBy : []
    }));
  }

  addFormula(entry: Omit<FormulaStock, 'id' | 'lastModified'>) {
    const now = new Date().toISOString();
    const record: FormulaStock = {
      ...entry,
      id: `formula-${Date.now()}`,
      variant: entry.variant,
      packageGrams: entry.packageGrams ?? undefined,
      doseMl: Number(entry.doseMl) || 150,
      stockCount: Number(entry.stockCount) || 0,
      avgDailyUsage: Number(entry.avgDailyUsage) || 0,
      lastRestockDate: entry.lastRestockDate || now,
      lastModified: now
    };
    this.formulaSignal.update(list => [...list, record]);
    return record;
  }

  updateFormula(id: string, updates: Partial<Omit<FormulaStock, 'id'>>) {
    this.formulaSignal.update(list =>
      list.map(item =>
        item.id === id
          ? {
              ...item,
              ...updates,
              variant: updates.variant !== undefined ? updates.variant : item.variant,
              packageGrams: updates.packageGrams !== undefined ? updates.packageGrams : item.packageGrams,
              doseMl: updates.doseMl !== undefined ? Number(updates.doseMl) : item.doseMl,
              stockCount: updates.stockCount !== undefined ? Number(updates.stockCount) : item.stockCount,
              avgDailyUsage: updates.avgDailyUsage !== undefined ? Number(updates.avgDailyUsage) : item.avgDailyUsage,
              lastRestockDate: updates.lastRestockDate || item.lastRestockDate,
              lastModified: new Date().toISOString()
            }
          : item
      )
    );
  }

  deleteFormula(id: string) {
    this.formulaSignal.update(list => list.filter(item => item.id !== id));
  }

  consumePortionsFromLot(lotId: string, portions: number) {
    if (!lotId || !portions || portions <= 0) return;
    const now = new Date().toISOString();
    this.formulaSignal.update(list =>
      list.map(item =>
        item.id === lotId
          ? { 
              ...item, 
              consumedPortions: (item.consumedPortions || 0) + portions,
              stockCount: Math.max(0, (item.stockCount || 0) - portions), 
              lastModified: now 
            }
          : item
      )
    );
  }

  consumePortions(portions: number) {
    if (!portions || portions <= 0) return;
    const now = new Date().toISOString();

    this.formulaSignal.update(list => {
      let remaining = portions;
      // Use the most recent restock first (assumed cana deschisă)
      const ordered = list
        .map((item, idx) => ({ item, idx }))
        .sort((a, b) => new Date(b.item.lastRestockDate).getTime() - new Date(a.item.lastRestockDate).getTime());

      for (const entry of ordered) {
        if (remaining <= 0) break;
        const current = Math.max(0, entry.item.stockCount);
        if (current <= 0) continue;
        const toRemove = Math.min(current, remaining);
        entry.item.stockCount = current - toRemove;
        entry.item.lastModified = now;
        remaining -= toRemove;
      }

      // Rebuild list in original order with updated items
      const updated = [...list];
      for (const entry of ordered) {
        updated[entry.idx] = entry.item;
      }
      return updated;
    });
  }

  calculateDaysUntilRestock(stockCount: number, avgDailyUsage: number): number {
    if (!avgDailyUsage || avgDailyUsage <= 0) return Infinity;
    return Math.ceil(stockCount / avgDailyUsage);
  }

  calculateAveragePortionsPerDayFromFeedings(feedingService: any, formulaLotId: string, days: number = 7): number {
    try {
      const allFeedings = feedingService.allFeedings();
      const now = new Date();
      const startDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
      
      // Filter feedings for this formula lot in the last N days
      const relevantFeedings = allFeedings.filter((f: any) => {
        const feedDate = new Date(f.timestamp);
        return f.formulaLotId === formulaLotId && feedDate >= startDate && feedDate <= now;
      });
      
      if (relevantFeedings.length === 0) return 0;
      
      // Group by day and count portions (assuming 1 portion = roughly 30ml)
      const dayGroups: { [key: string]: number } = {};
      relevantFeedings.forEach((f: any) => {
        const date = new Date(f.timestamp).toISOString().split('T')[0];
        const portions = Math.ceil((f.volumeMl || 0) / 30); // Estimate portions from ml
        dayGroups[date] = (dayGroups[date] || 0) + portions;
      });
      
      const uniqueDays = Object.keys(dayGroups).length;
      if (uniqueDays === 0) return 0;
      
      const totalPortions = Object.values(dayGroups).reduce((sum, val) => sum + val, 0);
      return Math.round(totalPortions / uniqueDays);
    } catch (err) {
      return 0;
    }
  }

  // Assign children to a formula lot
  assignChildrenToFormula(id: string, childIds: string[]) {
    this.formulaSignal.update(list => list.map(item => {
      if (item.id === id) {
        return { ...item, usedBy: [...childIds], lastModified: new Date().toISOString() };
      }
      // Remove these children from other lots
      const remaining = (item.usedBy || []).filter(cid => !childIds.includes(cid));
      return { ...item, usedBy: remaining };
    }));
  }

  addChildToFormula(id: string, childId: string) {
    this.formulaSignal.update(list => list.map(item => {
      if (item.id === id) {
        const next = Array.from(new Set([...(item.usedBy || []), childId]));
        return { ...item, usedBy: next, lastModified: new Date().toISOString() };
      }
      // Remove child from other lots
      const remaining = (item.usedBy || []).filter(cid => cid !== childId);
      return { ...item, usedBy: remaining };
    }));
  }

  getActiveFormulaByChild(childId: string) {
    return computed(() => this.formulaSignal().find(f => (f.usedBy || []).includes(childId)) ?? null);
  }

  setFormulaFromDrive(items: FormulaStock[]) {
    this.formulaSignal.set(this.normalizeList(items));
  }

  exportData(): FormulaStock[] {
    return this.formulaSignal();
  }
}
