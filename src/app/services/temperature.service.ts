import { Injectable, inject } from '@angular/core';
import { signal, computed, effect } from '@angular/core';
import { Temperature } from '../models/temperature.model';
import { UserScopedStorageService } from './user-scoped-storage.service';

@Injectable({
  providedIn: 'root'
})
export class TemperatureService {
  private scopedStorage = inject(UserScopedStorageService);
  private temperatures = signal<Temperature[]>([]);
  private storageKey = 'temperatures_by_child';

  constructor() {
    this.loadTemperatures();

    // Reload when user scope changes
    effect(() => {
      this.scopedStorage.scope();
      this.loadTemperatures();
    });
    
    // Auto-save to scoped localStorage
    effect(() => {
      const data = this.temperatures();
      this.scopedStorage.setItem(this.storageKey, JSON.stringify(data));
    });
  }

  private loadTemperatures(): void {
    try {
      const stored = this.scopedStorage.getItem(this.storageKey);
      if (stored) {
        const parsed = JSON.parse(stored);
        const converted = parsed.map((t: any) => ({
          ...t,
          date: new Date(t.date)
        }));
        this.temperatures.set(converted);
      }
    } catch (error) {
      // Load failed
    }
  }

  getTemperaturesByChild(childId: string) {
    return computed(() => {
      return this.temperatures()
        .filter(t => t.childId === childId)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    });
  }

  addTemperature(temperature: Omit<Temperature, 'id'>): Temperature {
    const id = `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const newTemperature: Temperature = {
      ...temperature,
      id
    };
    this.temperatures.update(t => [...t, newTemperature]);
    return newTemperature;
  }

  setTemperaturesFromDrive(temperatures: Temperature[]): void {
    const converted = (temperatures || []).map(t => ({
      ...t,
      date: t.date ? new Date(t.date) : new Date()
    }));
    this.temperatures.set(converted);
  }

  updateTemperature(id: string, updates: Partial<Temperature>): void {
    this.temperatures.update(temperatures =>
      temperatures.map(t => t.id === id ? { ...t, ...updates } : t)
    );
  }

  deleteTemperature(id: string): void {
    this.temperatures.update(t => t.filter(item => item.id !== id));
  }

  deleteByChild(childId: string): void {
    this.temperatures.update(t => t.filter(item => item.childId !== childId));
  }

  getAllTemperatures() {
    return computed(() => this.temperatures());
  }

  // Temperature conversion utilities
  celsiusToFahrenheit(celsius: number): number {
    return (celsius * 9/5) + 32;
  }

  celsiusToKelvin(celsius: number): number {
    return celsius + 273.15;
  }

  fahrenheitToCelsius(fahrenheit: number): number {
    return (fahrenheit - 32) * 5/9;
  }

  kelvinToCelsius(kelvin: number): number {
    return kelvin - 273.15;
  }

  convertTemperature(value: number, fromUnit: 'C' | 'F' | 'K', toUnit: 'C' | 'F' | 'K'): number {
    if (fromUnit === toUnit) return value;

    // Convert to Celsius first
    let celsius: number;
    if (fromUnit === 'C') celsius = value;
    else if (fromUnit === 'F') celsius = this.fahrenheitToCelsius(value);
    else celsius = this.kelvinToCelsius(value);

    // Convert from Celsius to target unit
    if (toUnit === 'C') return celsius;
    if (toUnit === 'F') return this.celsiusToFahrenheit(celsius);
    return this.celsiusToKelvin(celsius);
  }
}
