import { Injectable, signal, computed, effect } from '@angular/core';
import { Medicine, MedicineStatus } from '../models/medicine.model';

@Injectable({ providedIn: 'root' })
export class MedicineService {
  private storageKey = 'medicines_cabinet';
  private medicines = signal<Medicine[]>([]);

  constructor() {
    this.load();
    effect(() => {
      localStorage.setItem(this.storageKey, JSON.stringify(this.medicines()));
    });
  }

  private load() {
    try {
      const stored = localStorage.getItem(this.storageKey);
      if (stored) {
        const parsed = JSON.parse(stored);
        const normalized: Medicine[] = parsed.map((m: any) => ({
          ...m,
          openedAt: m.openedAt,
          lastModified: m.lastModified || m.openedAt || new Date().toISOString(),
          status: m.status || 'active'
        }));
        this.medicines.set(normalized);
      }
    } catch (err) {
      console.error('Error loading medicines', err);
    }
  }

  getAll() {
    return computed(() => this.medicines());
  }

  addMedicine(input: Omit<Medicine, 'id' | 'status' | 'lastModified'>): Medicine {
    const now = new Date().toISOString();
    const newMed: Medicine = {
      ...input,
      id: `med-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      status: 'active',
      lastModified: now,
      price: input.price ?? 0
    };
    this.medicines.update(list => [...list, newMed]);
    return newMed;
  }

  updateMedicine(id: string, updates: Partial<Medicine>) {
    const now = new Date().toISOString();
    this.medicines.update(list => list.map(m => m.id === id ? { ...m, ...updates, lastModified: now } : m));
  }

  setStatus(id: string, status: MedicineStatus) {
    this.updateMedicine(id, { status });
  }

  deleteMedicine(id: string) {
    this.medicines.update(list => list.filter(m => m.id !== id));
  }

  setMedicinesFromDrive(medicines: Medicine[]) {
    const normalized = (medicines || []).map(m => ({
      ...m,
      status: m.status || 'active',
      lastModified: m.lastModified || m.openedAt || new Date().toISOString()
    }));
    this.medicines.set(normalized);
  }

  expiresInDays(med: Medicine): number {
    const opened = new Date(med.openedAt).getTime();
    const expires = opened + med.shelfLifeDays * 24 * 60 * 60 * 1000;
    const diffMs = expires - Date.now();
    return Math.floor(diffMs / (1000 * 60 * 60 * 24));
  }
}
