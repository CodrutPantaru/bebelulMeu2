import { Injectable, inject } from '@angular/core';
import { signal, computed, effect } from '@angular/core';
import { Measurement } from '../models/measurement.model';
import { UserScopedStorageService } from './user-scoped-storage.service';

@Injectable({
  providedIn: 'root'
})
export class MeasurementService {
  private scopedStorage = inject(UserScopedStorageService);
  private measurements = signal<Measurement[]>([]);
  private storageKey = 'measurements_by_child';

  constructor() {
    this.loadMeasurements();

    // Reload when user scope changes
    effect(() => {
      this.scopedStorage.scope();
      this.loadMeasurements();
    });
    
    // Auto-save to scoped localStorage
    effect(() => {
      const data = this.measurements();
      this.scopedStorage.setItem(this.storageKey, JSON.stringify(data));
    });
  }

  private loadMeasurements(): void {
    try {
      const stored = this.scopedStorage.getItem(this.storageKey);
      if (stored) {
        const parsed = JSON.parse(stored);
        const converted = parsed.map((m: any) => ({
          ...m,
          date: new Date(m.date)
        }));
        this.measurements.set(converted);
      }
    } catch (error) {
      // Load failed
    }
  }

  getMeasurementsByChild(childId: string) {
    return computed(() => {
      return this.measurements()
        .filter(m => m.childId === childId)
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    });
  }

  getMeasurementsByType(childId: string, type: 'height' | 'weight' | 'headCircumference') {
    return computed(() => {
      return this.getMeasurementsByChild(childId)()
        .filter(m => m.type === type);
    });
  }

  addMeasurement(measurement: Omit<Measurement, 'id'>): Measurement {
    const id = `m-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const newMeasurement: Measurement = {
      ...measurement,
      id
    };
    this.measurements.update(m => [...m, newMeasurement]);
    return newMeasurement;
  }

  setMeasurementsFromDrive(measurements: Measurement[]): void {
    const converted = (measurements || []).map(m => ({
      ...m,
      date: m.date ? new Date(m.date) : new Date()
    }));
    this.measurements.set(converted);
  }

  updateMeasurement(id: string, updates: Partial<Measurement>): void {
    this.measurements.update(measurements =>
      measurements.map(m => m.id === id ? { ...m, ...updates } : m)
    );
  }

  deleteMeasurement(id: string): void {
    this.measurements.update(m => m.filter(item => item.id !== id));
  }

  deleteByChild(childId: string): void {
    this.measurements.update(m => m.filter(item => item.childId !== childId));
  }

  getAllMeasurements() {
    return computed(() => this.measurements());
  }

  // Sync with Google Drive
  async syncToGoogleDrive(accessToken: string): Promise<void> {
    try {
      const measurements = this.measurements();
      const fileId = this.getMeasurementFileId();
      
      if (!fileId) {
        await this.createMeasurementFile(accessToken, measurements);
      } else {
        await this.updateMeasurementFile(accessToken, fileId, measurements);
      }
    } catch (error) {
      throw error;
    }
  }

  async loadFromGoogleDrive(accessToken: string): Promise<void> {
    try {
      const fileId = this.getMeasurementFileId();
      if (!fileId) {
        return;
      }

      const response = await fetch(
        `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`,
        {
          headers: { Authorization: `Bearer ${accessToken}` }
        }
      );

      if (!response.ok) throw new Error('Failed to load measurements from Drive');
      const data = await response.json();
      
      const converted = data.map((m: any) => ({
        ...m,
        date: new Date(m.date)
      }));
      this.measurements.set(converted);
    } catch (error) {
      throw error;
    }
  }

  private async createMeasurementFile(accessToken: string, measurements: Measurement[]): Promise<void> {
    const fileMetadata = {
      name: 'baby-app-measurements.json',
      mimeType: 'application/json',
      parents: ['appDataFolder']
    };

    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify(fileMetadata)], { type: 'application/json' }));
    form.append('file', new Blob([JSON.stringify(measurements)], { type: 'application/json' }));

    const response = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&spaces=appDataFolder', {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      body: form
    });

    if (!response.ok) throw new Error('Failed to create measurements file');
  }

  private async updateMeasurementFile(accessToken: string, fileId: string, measurements: Measurement[]): Promise<void> {
    const response = await fetch(
      `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(measurements)
      }
    );

    if (!response.ok) throw new Error('Failed to update measurements file');
  }

  private getMeasurementFileId(): string | null {
    const stored = sessionStorage.getItem('measurement_file_id');
    return stored || null;
  }

  setMeasurementFileId(fileId: string): void {
    sessionStorage.setItem('measurement_file_id', fileId);
  }
}
