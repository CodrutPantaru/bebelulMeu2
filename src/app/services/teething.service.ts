import { Injectable, signal, computed, effect, inject } from '@angular/core';
import { ChildTooth, PRIMARY_TEETH, Tooth } from '../models/tooth.model';
import { UserScopedStorageService } from './user-scoped-storage.service';

@Injectable({
  providedIn: 'root'
})
export class TeethingService {
  private childTeethSignal = signal<ChildTooth[]>([]);
  private storageKey = 'child_teeth';
  private scopedStorage = inject(UserScopedStorageService);
  
  // Public computed signal for reactive access
  getAllChildTeeth = computed(() => this.childTeethSignal());

  constructor() {
    this.loadFromStorage();
    
    effect(() => {
      this.scopedStorage.scope();
      this.loadFromStorage();
    });

    // Auto-save to localStorage when teeth signal changes
    effect(() => {
      const data = this.childTeethSignal();
      this.scopedStorage.setItem(this.storageKey, JSON.stringify(data));
    });
  }

  private loadFromStorage() {
    try {
      const stored = this.scopedStorage.getItem(this.storageKey);
      if (stored) {
        this.childTeethSignal.set(JSON.parse(stored));
      }
    } catch (error) {
      // Load failed
    }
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
  }

  updateEmergedDate(childId: string, toothId: string, emergedAt: string): void {
    const existing = this.getChildToothRecord(childId, toothId);
    if (!existing) return;

    const updated = this.childTeethSignal().map(ct =>
      ct.id === existing.id
        ? { ...ct, emergedAt, lastModified: new Date().toISOString() }
        : ct
    );
    this.childTeethSignal.set(updated);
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
  }

  deleteByChild(childId: string) {
    this.childTeethSignal.set(this.childTeethSignal().filter(ct => ct.childId !== childId));
  }
}
