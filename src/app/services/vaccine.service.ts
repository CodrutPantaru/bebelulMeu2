import { Injectable, inject, computed, signal, effect } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { StorageService } from './storage.service';
import { VaccineItem } from '../models/vaccine-item.model';
import { Child } from '../models/child.model';
import { UserScopedStorageService } from './user-scoped-storage.service';
import { firstValueFrom } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class VaccineService {
  private storage = inject(StorageService);
  private scopedStorage = inject(UserScopedStorageService);
  private http = inject(HttpClient);
  private optionalVaccinesVersion = signal(0);
  private vaccineScheduleCache = signal<Map<string, any[]>>(new Map());

  private personalizedTimelineState = signal<VaccineItem[]>([]);

  constructor() {
    effect(() => {
      this.scopedStorage.scope();
      this.optionalVaccinesVersion.update(v => v + 1);
    });

    // Load vaccines when active child changes
    effect(async () => {
      const activeChild = this.storage.getActiveChild();
      if (!activeChild || !activeChild.birthDate) {
        this.personalizedTimelineState.set([]);
        return;
      }

      const birthDate = new Date(activeChild.birthDate);
      const country = activeChild.country || 'ro';
      const rawSchedule = await this.loadVaccineSchedule(country);

      const timeline = rawSchedule.map(vaccine => {
        const dueDate = new Date(birthDate);
        dueDate.setMonth(dueDate.getMonth() + vaccine.ageInMonths);
        return {
          ...vaccine,
          childId: activeChild.id,
          dueDate: dueDate
        } as VaccineItem;
      });

      this.personalizedTimelineState.set(timeline);
    });
  }

  /**
   * SIGNAL COMPUTED: Generează calendarul personalizat pentru copilul activ.
   * Se declanșează automat când se schimbă copilul activ sau lista de copii.
   */
  personalizedTimeline = computed(() => this.personalizedTimelineState());

  /**
   * Load vaccine schedule for a specific country
   */
  private async loadVaccineSchedule(country: string = 'ro'): Promise<any[]> {
    const cache = this.vaccineScheduleCache();
    if (cache.has(country)) {
      return cache.get(country) || [];
    }

    try {
      const schedule = await firstValueFrom(
        this.http.get<any[]>(`/assets/vaccinesByCountry/${country}.json`)
      );
      cache.set(country, schedule);
      this.vaccineScheduleCache.set(new Map(cache));
      return schedule;
    } catch (error) {
      console.error(`Failed to load vaccine schedule for ${country}:`, error);
      // Fallback to Romanian schedule
      if (country !== 'ro') {
        return this.loadVaccineSchedule('ro');
      }
      return [];
    }
  }

  /**
   * Metodă utilitară pentru a verifica dacă un vaccin este "întârziat"
   */
  isOverdue(dueDate: Date, isDone: boolean): boolean {
    const today = new Date();
    return !isDone && dueDate < today;
  }

  /**
   * Get optional vaccines for a child (computed signal)
   */
  getOptionalVaccinesSignal = computed(() => {
    // Track version to trigger recomputation
    this.optionalVaccinesVersion();
    
    const activeChild = this.storage.getActiveChild();
    if (!activeChild) return [];
    
    try {
      const stored = localStorage.getItem('optional_vaccines');
      const storedScoped = this.scopedStorage.getItem('optional_vaccines');
      const payload = storedScoped || stored;
      if (!payload) return [];
      const allOptional: VaccineItem[] = JSON.parse(payload);
      return allOptional.filter(v => v.childId === activeChild.id).map(v => ({
        ...v,
        dueDate: new Date(v.dueDate)
      }));
    } catch {
      return [];
    }
  });

  /**
   * Get optional vaccines for a child
   */
  getOptionalVaccines(childId: string): VaccineItem[] {
    try {
      const storedScoped = this.scopedStorage.getItem('optional_vaccines');
      const stored = storedScoped || localStorage.getItem('optional_vaccines');
      if (!stored) return [];
      const allOptional: VaccineItem[] = JSON.parse(stored);
      return allOptional.filter(v => v.childId === childId).map(v => ({
        ...v,
        dueDate: new Date(v.dueDate)
      }));
    } catch {
      return [];
    }
  }

  /**
   * Add an optional vaccine
   */
  addOptionalVaccine(vaccine: VaccineItem): void {
    try {
      const stored = this.scopedStorage.getItem('optional_vaccines') || localStorage.getItem('optional_vaccines');
      const allOptional: VaccineItem[] = stored ? JSON.parse(stored) : [];
      allOptional.push(vaccine);
      this.scopedStorage.setItem('optional_vaccines', JSON.stringify(allOptional));
      // Trigger recomputation
      this.optionalVaccinesVersion.update(v => v + 1);
    } catch (e) {
      // Add failed
    }
  }

  /**
   * Remove an optional vaccine
   */
  removeOptionalVaccine(vaccineId: string, childId: string): void {
    try {
      const stored = this.scopedStorage.getItem('optional_vaccines') || localStorage.getItem('optional_vaccines');
      if (!stored) return;
      const allOptional: VaccineItem[] = JSON.parse(stored);
      const filtered = allOptional.filter(v => !(v.id === vaccineId && v.childId === childId));
      this.scopedStorage.setItem('optional_vaccines', JSON.stringify(filtered));
      // Trigger recomputation
      this.optionalVaccinesVersion.update(v => v + 1);
    } catch (e) {
      // Remove failed
    }
  }

  /**
   * Update an optional vaccine
   */
  updateOptionalVaccine(vaccineId: string, childId: string, patch: Partial<VaccineItem>): void {
    try {
      const stored = this.scopedStorage.getItem('optional_vaccines') || localStorage.getItem('optional_vaccines');
      if (!stored) return;
      const allOptional: VaccineItem[] = JSON.parse(stored);
      const updated = allOptional.map(v => {
        if (v.id === vaccineId && v.childId === childId) {
          return { ...v, ...patch };
        }
        return v;
      });
      this.scopedStorage.setItem('optional_vaccines', JSON.stringify(updated));
      this.optionalVaccinesVersion.update(v => v + 1);
    } catch (e) {
      // Update failed
    }
  }
}
