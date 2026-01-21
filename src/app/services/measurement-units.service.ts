import { Injectable, inject, signal } from '@angular/core';
import { StorageService } from './storage.service';

interface UnitPreferences {
  weight: 'g' | 'lb';
  height: 'cm' | 'in';
  headCircumference: 'cm' | 'in';
}

const STORAGE_KEY = 'measurement_unit_preferences';
const DEFAULT_PREFERENCES: UnitPreferences = {
  weight: 'g',
  height: 'cm',
  headCircumference: 'cm'
};

@Injectable({
  providedIn: 'root'
})
export class MeasurementUnitsService {
  private storageService = inject(StorageService);
  
  private preferences = signal<UnitPreferences>(this.loadPreferences());

  constructor() {}

  private loadPreferences(): UnitPreferences {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        return { ...DEFAULT_PREFERENCES, ...JSON.parse(stored) };
      }
    } catch (e) {
      console.error('Error loading unit preferences:', e);
    }
    return DEFAULT_PREFERENCES;
  }

  private savePreferences(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.preferences()));
    } catch (e) {
      console.error('Error saving unit preferences:', e);
    }
  }

  getPreferences(): UnitPreferences {
    return this.preferences();
  }

  getPreferencesSignal() {
    return this.preferences.asReadonly();
  }

  getUnit(type: 'height' | 'weight' | 'headCircumference'): 'g' | 'lb' | 'cm' | 'in' {
    return this.preferences()[type];
  }

  setUnit(type: 'height' | 'weight' | 'headCircumference', unit: 'g' | 'lb' | 'cm' | 'in'): void {
    this.preferences.update(p => ({ ...p, [type]: unit } as UnitPreferences));
    this.savePreferences();
  }

  resetToDefaults(): void {
    this.preferences.set(DEFAULT_PREFERENCES);
    this.savePreferences();
  }
}
