import { Injectable, signal, computed, inject, effect } from '@angular/core';
import { Treatment, TreatmentDose, TreatmentStatus, TreatmentFrequency } from '../models/treatment.model';
import { UserScopedStorageService } from './user-scoped-storage.service';

@Injectable({
  providedIn: 'root'
})
export class TreatmentService {
  private treatmentsSignal = signal<Treatment[]>(this.loadTreatments());
  private dosesSignal = signal<TreatmentDose[]>(this.loadDoses());
  private scopedStorage = inject(UserScopedStorageService);

  allTreatments = computed(() => this.treatmentsSignal());
  allDoses = computed(() => this.dosesSignal());

  constructor() {
    effect(() => {
      this.scopedStorage.scope();
      this.treatmentsSignal.set(this.loadTreatments());
      this.dosesSignal.set(this.loadDoses());
    });
  }

  private loadTreatments(): Treatment[] {
    try {
      const data = this.scopedStorage.getItem('treatments');
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  private loadDoses(): TreatmentDose[] {
    try {
      const data = this.scopedStorage.getItem('treatment_doses');
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  private saveTreatments(treatments: Treatment[]) {
    this.scopedStorage.setItem('treatments', JSON.stringify(treatments));
    this.treatmentsSignal.set(treatments);
  }

  private saveDoses(doses: TreatmentDose[]) {
    this.scopedStorage.setItem('treatment_doses', JSON.stringify(doses));
    this.dosesSignal.set(doses);
  }

  setTreatmentsFromDrive(treatments: Treatment[]) {
    const normalized = treatments.map(t => ({
      ...t,
      lastModified: t.lastModified || t.createdAt || new Date().toISOString()
    }));
    this.saveTreatments(normalized);
  }

  setDosesFromDrive(doses: TreatmentDose[]) {
    this.saveDoses(doses);
  }

  getTreatmentsByChild(childId: string) {
    return computed(() => 
      this.allTreatments().filter(t => t.childId === childId)
    );
  }

  getActiveTreatmentsByChild(childId: string) {
    return computed(() => 
      this.allTreatments().filter(t => t.childId === childId && t.status === 'active')
    );
  }

  getDosesByTreatment(treatmentId: string) {
    return computed(() => 
      this.allDoses().filter(d => d.treatmentId === treatmentId)
    );
  }

  getDosesByChild(childId: string) {
    return computed(() => 
      this.allDoses().filter(d => d.childId === childId)
    );
  }

  addTreatment(treatment: Omit<Treatment, 'id' | 'createdAt' | 'lastModified'>) {
    const now = new Date().toISOString();
    const newTreatment: Treatment = {
      ...treatment,
      id: this.generateId(),
      createdAt: now,
      lastModified: now
    };
    
    const treatments = [...this.allTreatments(), newTreatment];
    this.saveTreatments(treatments);
    return newTreatment;
  }

  updateTreatment(id: string, updates: Partial<Treatment>) {
    const treatments = this.allTreatments().map(t => 
      t.id === id 
        ? { ...t, ...updates, lastModified: new Date().toISOString() }
        : t
    );
    this.saveTreatments(treatments);
  }

  deleteTreatment(id: string) {
    // Delete treatment
    const treatments = this.allTreatments().filter(t => t.id !== id);
    this.saveTreatments(treatments);
    
    // Delete related doses
    const doses = this.allDoses().filter(d => d.treatmentId !== id);
    this.saveDoses(doses);
  }

  deleteByChild(childId: string) {
    // Get treatment IDs for this child
    const treatmentIds = this.allTreatments()
      .filter(t => t.childId === childId)
      .map(t => t.id);
    
    // Delete treatments
    const treatments = this.allTreatments().filter(t => t.childId !== childId);
    this.saveTreatments(treatments);
    
    // Delete related doses
    const doses = this.allDoses().filter(d => !treatmentIds.includes(d.treatmentId));
    this.saveDoses(doses);
  }

  addDose(dose: Omit<TreatmentDose, 'id' | 'createdAt'>) {
    const now = new Date().toISOString();
    const newDose: TreatmentDose = {
      ...dose,
      id: this.generateId(),
      createdAt: now
    };
    
    const doses = [...this.allDoses(), newDose];
    this.saveDoses(doses);
    return newDose;
  }

  updateDose(id: string, updates: Partial<TreatmentDose>) {
    const doses = this.allDoses().map(d => 
      d.id === id ? { ...d, ...updates } : d
    );
    this.saveDoses(doses);
  }

  deleteDose(id: string) {
    const doses = this.allDoses().filter(d => d.id !== id);
    this.saveDoses(doses);
  }

  // Helper to calculate next dose time based on frequency
  calculateNextDoseTime(lastDoseTime: string, frequency: TreatmentFrequency): string {
    const last = new Date(lastDoseTime);
    
    switch (frequency) {
      case 'once':
        return ''; // No next dose for one-time treatments
      case 'daily':
        last.setDate(last.getDate() + 1);
        break;
      case 'twice-daily':
        last.setHours(last.getHours() + 12);
        break;
      case 'three-times-daily':
        last.setHours(last.getHours() + 8);
        break;
      case 'four-times-daily':
        last.setHours(last.getHours() + 6);
        break;
      case 'every-6h':
        last.setHours(last.getHours() + 6);
        break;
      case 'every-8h':
        last.setHours(last.getHours() + 8);
        break;
      case 'every-12h':
        last.setHours(last.getHours() + 12);
        break;
      case 'weekly':
        last.setDate(last.getDate() + 7);
        break;
      case 'as-needed':
        return ''; // No fixed schedule
    }
    
    return last.toISOString();
  }

  // Get treatments that need a dose soon (within next 2 hours)
  getTreatmentsDueSoon(childId: string) {
    const now = new Date();
    const twoHoursFromNow = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    
    return computed(() => {
      const activeTreatments = this.getActiveTreatmentsByChild(childId)();
      return activeTreatments.filter(treatment => {
        const doses = this.getDosesByTreatment(treatment.id)();
        if (doses.length === 0) return true; // First dose needed
        
        const lastDose = doses.sort((a, b) => 
          new Date(b.takenAt).getTime() - new Date(a.takenAt).getTime()
        )[0];
        
        if (lastDose.skipped) return false; // Don't show skipped doses
        
        const nextDoseTime = this.calculateNextDoseTime(lastDose.takenAt, treatment.frequency);
        if (!nextDoseTime) return false;
        
        const nextDose = new Date(nextDoseTime);
        return nextDose <= twoHoursFromNow;
      });
    });
  }

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}
