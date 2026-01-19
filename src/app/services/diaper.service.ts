import { Injectable, inject } from '@angular/core';
import { signal, computed, effect } from '@angular/core';
import { Diaper, DiaperSize, DiaperBrand, DiaperStatus } from '../models/diaper.model';
import { UserScopedStorageService } from './user-scoped-storage.service';

export interface DiaperChange {
  id: string;
  childId: string;
  diaperId?: string;
  consumedFromStock: boolean;
  type: 'wet' | 'poop' | 'dry';
  notes?: string;
  timestamp: string; // ISO
}

@Injectable({
  providedIn: 'root'
})
export class DiaperService {
  private storageKey = 'diapers_by_child';
  private changeStorageKey = 'diaper_changes';
  private diapers = signal<Diaper[]>([]);
  private diaperChanges = signal<DiaperChange[]>([]);
  private scopedStorage = inject(UserScopedStorageService);
  
  allDiapers = computed(() => this.diapers());
  allDiaperChanges = computed(() => this.diaperChanges());

  constructor() {
    this.loadFromStorage();
    // Persist changes locally for offline use and sync
    effect(() => {
      this.scopedStorage.scope();
      this.loadFromStorage();
    });
    effect(() => {
      const data = this.diapers();
      this.scopedStorage.setItem(this.storageKey, JSON.stringify(data));
    });
    effect(() => {
      const changes = this.diaperChanges();
      this.scopedStorage.setItem(this.changeStorageKey, JSON.stringify(changes));
    });
  }

  private loadFromStorage() {
    try {
      const stored = this.scopedStorage.getItem(this.storageKey);
      if (!stored) return;
      const parsed = JSON.parse(stored) as Diaper[];
      const normalized = parsed.map(d => ({
        ...d,
        lastRestockDate: d.lastRestockDate ? (typeof d.lastRestockDate === 'string' ? d.lastRestockDate : new Date(d.lastRestockDate).toISOString()) : new Date().toISOString(),
        lastModified: d.lastModified ? (typeof d.lastModified === 'string' ? d.lastModified : new Date(d.lastModified).toISOString()) : new Date().toISOString()
      }));
      this.diapers.set(normalized);
    } catch (err) {
      // Load failed
    }

    // Load changes
    try {
      const storedChanges = this.scopedStorage.getItem(this.changeStorageKey);
      if (storedChanges) {
        const parsedChanges = JSON.parse(storedChanges) as DiaperChange[];
        const normalizedChanges = parsedChanges.map(c => ({
          ...c,
          timestamp: c.timestamp ? (typeof c.timestamp === 'string' ? c.timestamp : new Date(c.timestamp).toISOString()) : new Date().toISOString()
        }));
        this.diaperChanges.set(normalizedChanges);
      }
    } catch (err) {
      // ignore load errors for changes
    }
  }

  refreshAllDiaperChanges(): void {
    this.scopedStorage.scope();
    this.loadFromStorage();
  }

  // Initialize with data
  setDiapers(diapers: Diaper[]) {
    this.diapers.set(diapers.map(d => ({
      ...d,
      lastModified: d.lastModified ? d.lastModified : new Date().toISOString(),
      lastRestockDate: d.lastRestockDate ? (typeof d.lastRestockDate === 'string' ? d.lastRestockDate : new Date(d.lastRestockDate).toISOString()) : new Date().toISOString(),
      usedBy: Array.isArray((d as any).usedBy) ? (d as any).usedBy : []
    })));
  }

  // Get all diapers for a specific child
  getDiapersByChild(childId: string) {
    return computed(() => 
      this.diapers().filter(d => d.childId === childId)
    );
  }

  // Add new diaper record
  addDiaper(childId: string, size: DiaperSize, brand: DiaperBrand, stockCount: number, avgDailyUsage: number, notes?: string, customBrand?: string) {
    const newDiaper: Diaper = {
      id: `diaper-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      childId,
      size,
      brand,
      customBrand,
      stockCount,
      initialStock: stockCount,
      avgDailyUsage,
      lastRestockDate: new Date().toISOString(),
      notes,
      lastModified: new Date().toISOString(),
      usedBy: []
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

  // Assign a set of children to a diaper lot (replacing previous assignments for those children)
  assignChildrenToDiaper(id: string, childIds: string[]) {
    // Ensure each child is only assigned to a single lot: remove them from other lots
    this.diapers.update(current => current.map(d => {
      if (d.id === id) {
        return { ...d, usedBy: [...childIds], lastModified: new Date().toISOString() };
      }
      const remaining = (d.usedBy || []).filter(cid => !childIds.includes(cid));
      return { ...d, usedBy: remaining };
    }));
  }

  addChildToDiaper(id: string, childId: string) {
    const target = this.diapers().find(d => d.id === id);
    if (!target) return;
    // Remove child from other lots first
    this.diapers.update(current => current.map(d => {
      if (d.id === id) {
        const next = Array.from(new Set([...(d.usedBy || []), childId]));
        return { ...d, usedBy: next, lastModified: new Date().toISOString() };
      }
      const remaining = (d.usedBy || []).filter(cid => cid !== childId);
      return { ...d, usedBy: remaining };
    }));
  }

  logDiaperChange(childId: string, diaperId: string | undefined, consumedFromStock: boolean, type: 'wet' | 'poop' | 'dry' = 'wet', notes?: string) {
    const entry: DiaperChange = {
      id: `diaper-change-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      childId,
      diaperId,
      consumedFromStock,
      type,
      notes,
      timestamp: new Date().toISOString()
    };
    this.diaperChanges.update(list => [entry, ...list].slice(0, 200));
  }

  getChangesByChild(childId: string) {
    return computed(() =>
      this.diaperChanges()
        .filter(c => c.childId === childId)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    );
  }

  removeChildFromDiaper(id: string, childId: string) {
    this.diapers.update(current => current.map(d => d.id === id ? { ...d, usedBy: (d.usedBy || []).filter(cid => cid !== childId), lastModified: new Date().toISOString() } : d));
  }

  // Get the active diaper for a child
  getActiveDiaperByChild(childId: string) {
    return computed(() => this.diapers().find(d => (d.usedBy || []).includes(childId)) ?? null);
  }

  // Decrement the active diaper stock for a given child by amount (default 1)
  decrementActiveDiaper(childId: string, amount: number = 1): Diaper | null {
    const current = this.diapers();
    const active = current.find(d => (d.usedBy || []).includes(childId));
    if (!active) return null;
    const newCount = Math.max(0, active.stockCount - amount);
    // NU resetăm lastRestockDate când decrementăm automat (doar la modificare manuală)
    this.updateDiaper(active.id, { stockCount: newCount });
    return { ...active, stockCount: newCount };
  }

  // Increment stock for a specific diaper lot
  incrementDiaperStock(diaperId: string, amount: number = 1): void {
    const diaper = this.diapers().find(d => d.id === diaperId);
    if (!diaper) return;
    const newCount = diaper.stockCount + amount;
    this.updateDiaper(diaperId, { stockCount: newCount });
  }

  // Delete a specific diaper change entry
  deleteDiaperChange(changeId: string): DiaperChange | null {
    const change = this.diaperChanges().find(c => c.id === changeId);
    if (!change) return null;
    
    this.diaperChanges.update(list => list.filter(c => c.id !== changeId));
    
    // If change consumed from stock, add it back
    if (change.consumedFromStock && change.diaperId) {
      this.incrementDiaperStock(change.diaperId, 1);
    }
    
    return change;
  }

  // Update a diaper change entry
  updateDiaperChange(changeId: string, updates: Partial<Omit<DiaperChange, 'id' | 'timestamp'>>): void {
    const oldChange = this.diaperChanges().find(c => c.id === changeId);
    if (!oldChange) return;

    // Restore stock from old change if it consumed stock
    if (oldChange.consumedFromStock && oldChange.diaperId) {
      this.incrementDiaperStock(oldChange.diaperId, 1);
    }

    // Update the change
    this.diaperChanges.update(list => list.map(c => 
      c.id === changeId ? { ...c, ...updates } : c
    ));

    // Consume stock from new change if needed
    const updatedChange = this.diaperChanges().find(c => c.id === changeId);
    if (updatedChange) {
      const shouldConsume = updates.consumedFromStock !== undefined 
        ? updates.consumedFromStock 
        : oldChange.consumedFromStock;
      const newDiaperId = updates.diaperId !== undefined 
        ? updates.diaperId 
        : oldChange.diaperId;
      
      if (shouldConsume && newDiaperId) {
        this.decrementDiaperStockById(newDiaperId, 1);
      }
    }
  }

  // Decrement stock by diaper ID
  private decrementDiaperStockById(diaperId: string, amount: number = 1): void {
    const diaper = this.diapers().find(d => d.id === diaperId);
    if (!diaper) return;
    const newCount = Math.max(0, diaper.stockCount - amount);
    this.updateDiaper(diaperId, { stockCount: newCount });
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
    return Math.floor(stockCount / avgDailyUsage);
  }

  // Get status based on days until restock
  getStatus(daysUntilRestock: number): DiaperStatus {
    if (daysUntilRestock <= 3) return 'critical';
    if (daysUntilRestock <= 7) return 'low';
    return 'ok';
  }

  // Update stock after changing diaper
  updateStock(id: string, newCount: number) {
    this.updateDiaper(id, { 
      stockCount: newCount,
      initialStock: newCount,
      lastRestockDate: new Date().toISOString() 
    });
  }

  // Calculate cost per diaper
  getCostPerDiaper(diaper: Diaper): number | null {
    if (!diaper.price || diaper.stockCount <= 0) return null;
    return diaper.price / diaper.stockCount;
  }

  // Calculate daily cost
  getDailyCost(diaper: Diaper): number | null {
    const costPerDiaper = this.getCostPerDiaper(diaper);
    if (costPerDiaper === null) return null;
    return costPerDiaper * diaper.avgDailyUsage;
  }

  // Calculate monthly cost estimate
  getMonthlyCost(diaper: Diaper): number | null {
    const dailyCost = this.getDailyCost(diaper);
    if (dailyCost === null) return null;
    return dailyCost * 30;
  }

  // Calculate real daily usage based on actual diaper changes (last 7 days)
  getRealDailyUsage(diaperId: string): number | null {
    const changes = this.diaperChanges().filter(c => 
      c.diaperId === diaperId && c.consumedFromStock
    );
    
    if (changes.length === 0) return null;
    
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    
    const recentChanges = changes.filter(c => new Date(c.timestamp) >= sevenDaysAgo);
    
    if (recentChanges.length === 0) return null;
    
    // Calculate average per day, rounded up to nearest integer
    const daysCovered = Math.min(7, Math.ceil((now.getTime() - new Date(recentChanges[recentChanges.length - 1].timestamp).getTime()) / (24 * 60 * 60 * 1000)));
    
    return daysCovered > 0 ? Math.ceil(recentChanges.length / daysCovered) : null;
  }

  // Sync from Drive
  setDiapersFromDrive(diapers: Diaper[]) {
    this.setDiapers(diapers);
  }

  setDiaperChangesFromDrive(changes: DiaperChange[]) {
    const normalized = changes.map(c => ({
      ...c,
      timestamp: c.timestamp ? (typeof c.timestamp === 'string' ? c.timestamp : new Date(c.timestamp).toISOString()) : new Date().toISOString()
    }));
    this.diaperChanges.set(normalized);
  }

  getAllDiaperChanges() {
    return computed(() => this.diaperChanges());
  }
}
