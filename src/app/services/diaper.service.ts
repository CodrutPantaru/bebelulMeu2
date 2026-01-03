import { Injectable } from '@angular/core';
import { signal, computed, effect } from '@angular/core';
import { Diaper, DiaperSize, DiaperBrand, DiaperStatus } from '../models/diaper.model';

@Injectable({
  providedIn: 'root'
})
export class DiaperService {
  private storageKey = 'diapers_by_child';
  private diapers = signal<Diaper[]>([]);
  
  allDiapers = computed(() => this.diapers());

  constructor() {
    this.loadFromStorage();
    // Persist changes locally for offline use and sync
    effect(() => {
      const data = this.diapers();
      localStorage.setItem(this.storageKey, JSON.stringify(data));
    });
  }

  private loadFromStorage() {
    try {
      const stored = localStorage.getItem(this.storageKey);
      if (!stored) return;
      const parsed = JSON.parse(stored) as Diaper[];
      const normalized = parsed.map(d => ({
        ...d,
        lastRestockDate: typeof d.lastRestockDate === 'string' ? d.lastRestockDate : new Date(d.lastRestockDate).toISOString(),
        lastModified: typeof d.lastModified === 'string' ? d.lastModified : new Date(d.lastModified).toISOString()
      }));
      this.diapers.set(normalized);
    } catch (err) {
      console.error('Error loading diapers from storage', err);
    }
  }

  // Initialize with data
  setDiapers(diapers: Diaper[]) {
    this.diapers.set(diapers.map(d => ({
      ...d,
      lastModified: d.lastModified || new Date().toISOString(),
      lastRestockDate: typeof d.lastRestockDate === 'string' ? d.lastRestockDate : d.lastRestockDate.toISOString()
    })));
  }

  // Get all diapers for a specific child
  getDiapersByChild(childId: string) {
    return computed(() => 
      this.diapers().filter(d => d.childId === childId)
    );
  }

  // Add new diaper record
  addDiaper(childId: string, size: DiaperSize, brand: DiaperBrand, stockCount: number, avgDailyUsage: number, notes?: string) {
    const newDiaper: Diaper = {
      id: `diaper-${Date.now()}`,
      childId,
      size,
      brand,
      stockCount,
      avgDailyUsage,
      lastRestockDate: new Date().toISOString(),
      notes,
      lastModified: new Date().toISOString()
    };
    
    this.diapers.update(current => [...current, newDiaper]);
    return newDiaper;
  }

  // Update diaper record
  updateDiaper(id: string, updates: Partial<Omit<Diaper, 'id' | 'childId'>>) {
    this.diapers.update(current =>
      current.map(d =>
        d.id === id
          ? {
              ...d,
              ...updates,
              lastModified: new Date().toISOString()
            }
          : d
      )
    );
  }

  // Delete diaper record
  deleteDiaper(id: string) {
    this.diapers.update(current => current.filter(d => d.id !== id));
  }

  deleteByChild(childId: string) {
    this.diapers.update(current => current.filter(d => d.childId !== childId));
  }

  // Calculate days until restock needed
  calculateDaysUntilRestock(stockCount: number, avgDailyUsage: number): number {
    if (avgDailyUsage <= 0) return Infinity;
    return Math.ceil(stockCount / avgDailyUsage);
  }

  // Get status based on days until restock
  getStatus(daysUntilRestock: number): DiaperStatus {
    if (daysUntilRestock <= 3) return 'critical';
    if (daysUntilRestock <= 7) return 'low';
    return 'ok';
  }

  // Update stock after changing diaper
  updateStock(id: string, newCount: number) {
    this.updateDiaper(id, { stockCount: newCount });
  }

  // Sync from Drive
  setDiapersFromDrive(diapers: Diaper[]) {
    this.setDiapers(diapers);
  }
}
