import { Injectable, signal, computed, effect, inject } from '@angular/core';
import { ChildMilestone, MILESTONES } from '../models/development.model';
import { UserScopedStorageService } from './user-scoped-storage.service';

@Injectable({
  providedIn: 'root'
})
export class DevelopmentService {
  private childMilestonesSignal = signal<ChildMilestone[]>([]);
  private storageKey = 'child_milestones';
  private scopedStorage = inject(UserScopedStorageService);
  
  // Public computed signal for reactive access
  getAllDevelopments = computed(() => this.childMilestonesSignal());

  constructor() {
    this.loadFromStorage();
    effect(() => {
      this.scopedStorage.scope();
      this.loadFromStorage();
    });
    
    // Auto-save to localStorage when milestones signal changes
    effect(() => {
      const data = this.childMilestonesSignal();
      this.scopedStorage.setItem(this.storageKey, JSON.stringify(data));
    });

    // Initialize milestones for new children on load
    this.initializeMilestones();
  }

  private loadFromStorage() {
    try {
      const stored = this.scopedStorage.getItem(this.storageKey);
      if (stored) {
        this.childMilestonesSignal.set(JSON.parse(stored));
      }
    } catch (error) {
      // Load failed
    }
  }

  private initializeMilestones() {
    const existing = this.childMilestonesSignal();
    
    // Check if milestones already exist (to avoid duplication)
    if (existing.length > 0) {
      return;
    }

    // If first time, create milestones for each child from storage
    // This will be handled when a child is created
  }

  getAllMilestones() {
    return MILESTONES;
  }

  getChildMilestones(childId: string) {
    return computed(() =>
      this.childMilestonesSignal().filter(cm => cm.childId === childId)
    );
  }

  getMilestonesByCategory(childId: string, category: string) {
    return computed(() =>
      this.childMilestonesSignal()
        .filter(cm => cm.childId === childId)
        .map(cm => {
          const milestone = MILESTONES.find(m => m.id === cm.milestoneId);
          return { ...cm, milestone };
        })
        .filter(item => item.milestone?.category === category)
        .sort((a, b) => (a.milestone?.ageMonths ?? 0) - (b.milestone?.ageMonths ?? 0))
    );
  }

  initializeChildMilestones(childId: string) {
    const existing = this.childMilestonesSignal().filter(cm => cm.childId === childId);
    
    if (existing.length > 0) {
      return; // Already initialized
    }

    const newMilestones = MILESTONES.map(milestone => ({
      id: Date.now().toString(36) + Math.random().toString(36).substr(2),
      childId,
      milestoneId: milestone.id,
      isCompleted: false,
      createdAt: new Date().toISOString(),
      lastModified: new Date().toISOString()
    }));

    this.childMilestonesSignal.set([...this.childMilestonesSignal(), ...newMilestones]);
  }

  toggleMilestone(childId: string, milestoneId: string, notes?: string): void {
    const existing = this.childMilestonesSignal().find(
      cm => cm.childId === childId && cm.milestoneId === milestoneId
    );

    if (existing) {
      const updated = this.childMilestonesSignal().map(cm =>
        cm.id === existing.id
          ? {
              ...cm,
              isCompleted: !cm.isCompleted,
              completedAt: !cm.isCompleted ? new Date().toISOString() : undefined,
              notes: notes ?? cm.notes,
              lastModified: new Date().toISOString()
            }
          : cm
      );
      this.childMilestonesSignal.set(updated);
    }
  }

  updateNotes(childId: string, milestoneId: string, notes: string): void {
    const existing = this.childMilestonesSignal().find(
      cm => cm.childId === childId && cm.milestoneId === milestoneId
    );

    if (existing) {
      const updated = this.childMilestonesSignal().map(cm =>
        cm.id === existing.id
          ? { ...cm, notes, lastModified: new Date().toISOString() }
          : cm
      );
      this.childMilestonesSignal.set(updated);
    }
  }

  getProgress(childId: string) {
    const all = this.childMilestonesSignal().filter(cm => cm.childId === childId);
    const completed = all.filter(cm => cm.isCompleted);
    
    return {
      total: all.length,
      completed: completed.length,
      percentage: all.length > 0 ? Math.round((completed.length / all.length) * 100) : 0
    };
  }

  getProgressByCategory(childId: string, category: string) {
    const all = this.childMilestonesSignal()
      .filter(cm => cm.childId === childId)
      .map(cm => ({
        ...cm,
        milestone: MILESTONES.find(m => m.id === cm.milestoneId)
      }))
      .filter(item => item.milestone?.category === category);
    
    const completed = all.filter(cm => cm.isCompleted);

    return {
      total: all.length,
      completed: completed.length,
      percentage: all.length > 0 ? Math.round((completed.length / all.length) * 100) : 0
    };
  }

  exportData() {
    return this.childMilestonesSignal();
  }

  importData(data: ChildMilestone[]) {
    this.childMilestonesSignal.set(data);
  }

  deleteByChild(childId: string) {
    this.childMilestonesSignal.set(
      this.childMilestonesSignal().filter(cm => cm.childId !== childId)
    );
  }
}
