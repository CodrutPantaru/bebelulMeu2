import { Injectable, signal, computed } from '@angular/core';
import { ChildTooth, PRIMARY_TEETH, Tooth } from '../models/tooth.model';

@Injectable({
  providedIn: 'root'
})
export class TeethingService {
  private childTeethSignal = signal<ChildTooth[]>([]);

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage() {
    const stored = localStorage.getItem('child_teeth');
    if (stored) {
      this.childTeethSignal.set(JSON.parse(stored));
    }
  }

  private saveToStorage() {
    localStorage.setItem('child_teeth', JSON.stringify(this.childTeethSignal()));
  }

  getAllTeeth(): Tooth[] {
    return PRIMARY_TEETH;
  }

  getChildTeeth(childId: string) {
    return computed(() => 
      this.childTeethSignal().filter(ct => ct.childId === childId)
    );
  }

  getToothById(toothId: string): Tooth | undefined {
    return PRIMARY_TEETH.find(t => t.id === toothId);
  }

  getChildToothRecord(childId: string, toothId: string): ChildTooth | undefined {
    return this.childTeethSignal().find(ct => ct.childId === childId && ct.toothId === toothId);
  }

  toggleTooth(childId: string, toothId: string, notes?: string): void {
    const existing = this.getChildToothRecord(childId, toothId);
    
    if (existing) {
      // Toggle existing
      const updated = this.childTeethSignal().map(ct => 
        ct.id === existing.id 
          ? { 
              ...ct, 
              isEmerged: !ct.isEmerged,
              emergedAt: !ct.isEmerged ? new Date().toISOString() : undefined,
              notes: notes ?? ct.notes,
              lastModified: new Date().toISOString()
            }
          : ct
      );
      this.childTeethSignal.set(updated);
    } else {
      // Create new record
      const newRecord: ChildTooth = {
        id: Date.now().toString(36) + Math.random().toString(36).substr(2),
        childId,
        toothId,
        isEmerged: true,
        emergedAt: new Date().toISOString(),
        notes,
        createdAt: new Date().toISOString(),
        lastModified: new Date().toISOString()
      };
      this.childTeethSignal.set([...this.childTeethSignal(), newRecord]);
    }
    
    this.saveToStorage();
  }

  updateNotes(childId: string, toothId: string, notes: string): void {
    const existing = this.getChildToothRecord(childId, toothId);
    if (!existing) return;

    const updated = this.childTeethSignal().map(ct =>
      ct.id === existing.id
        ? { ...ct, notes, lastModified: new Date().toISOString() }
        : ct
    );
    this.childTeethSignal.set(updated);
    this.saveToStorage();
  }

  getTeethProgress(childId: string): { emerged: number; total: number; percentage: number } {
    const childTeeth = this.childTeethSignal().filter(ct => ct.childId === childId && ct.isEmerged);
    const total = PRIMARY_TEETH.length;
    const emerged = childTeeth.length;
    return {
      emerged,
      total,
      percentage: total > 0 ? Math.round((emerged / total) * 100) : 0
    };
  }

  exportData() {
    return this.childTeethSignal();
  }

  importData(data: ChildTooth[]) {
    this.childTeethSignal.set(data);
    this.saveToStorage();
  }
}
