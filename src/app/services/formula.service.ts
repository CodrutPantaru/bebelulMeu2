import { Injectable, signal, computed, effect } from '@angular/core';
import { FormulaStock } from '../models/formula.model';

@Injectable({ providedIn: 'root' })
export class FormulaService {
  private storageKey = 'formula_by_child';
  private formulaSignal = signal<FormulaStock[]>([]);

  allFormula = computed(() => this.formulaSignal());

  constructor() {
    this.loadFromStorage();
    effect(() => {
      localStorage.setItem(this.storageKey, JSON.stringify(this.formulaSignal()));
    });
  }

  private loadFromStorage() {
    try {
      const stored = localStorage.getItem(this.storageKey);
      if (!stored) return;
      const parsed = JSON.parse(stored);
      const normalized = this.normalizeList(Array.isArray(parsed) ? parsed : this.flattenLegacy(parsed));
      this.formulaSignal.set(normalized);
    } catch (err) {
      console.error('Error loading formula from storage', err);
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
      lastRestockDate: typeof item.lastRestockDate === 'string' ? item.lastRestockDate : new Date(item.lastRestockDate).toISOString(),
      lastModified: typeof item.lastModified === 'string' ? item.lastModified : new Date(item.lastModified || Date.now()).toISOString()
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
          ? { ...item, stockCount: Math.max(0, (item.stockCount || 0) - portions), lastModified: now }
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

  setFormulaFromDrive(items: FormulaStock[]) {
    this.formulaSignal.set(this.normalizeList(items));
  }

  exportData(): FormulaStock[] {
    return this.formulaSignal();
  }
}
