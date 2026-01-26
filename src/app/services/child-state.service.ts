import { Injectable, signal, computed, inject } from '@angular/core';
import { Child } from '../models/child.model';
import { StorageService } from './storage.service';

export interface ChildStatistics {
  lastFeeding?: Date;
  lastDiaperChange?: Date;
  lastSleep?: Date;
  lastMeasurement?: Date;
  isSleeping: boolean;
  sleepDuration?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ChildStateService {
  private storage = inject(StorageService);

  // Selected child state
  private selectedChildId = signal<string | null>(null);
  
  // Track sleeping children
  private sleepingChildIds = signal<string[]>([]);

  // Track children pending deletion
  private childPendingDelete = signal<Child | null>(null);

  // Computed signals
  selectedChild = computed(() => {
    const id = this.selectedChildId();
    return id ? this.storage.getChild(id) ?? null : null;
  });

  allChildren = computed(() => this.storage.children());

  hasChildren = computed(() => this.allChildren().length > 0);

  activeChild = computed(() => {
    const selected = this.selectedChild();
    if (selected) return selected;
    
    const activeId = this.storage.activeChildId();
    return activeId ? this.storage.getChild(activeId) ?? null : null;
  });

  /**
   * Selectează un copil
   */
  selectChild(childId: string): void {
    const child = this.storage.getChild(childId);
    if (child) {
      this.selectedChildId.set(childId);
      this.storage.setActiveChild(childId);
    }
  }

  /**
   * Deselectează copilul curent
   */
  deselectChild(): void {
    this.selectedChildId.set(null);
  }

  /**
   * Obține ID-ul copilului selectat sau activ
   */
  getSelectedOrActiveChildId(): string | null {
    return this.selectedChildId() ?? this.storage.activeChildId();
  }

  /**
   * Verifică dacă un copil este selectat
   */
  isChildSelected(childId: string): boolean {
    return this.selectedChildId() === childId;
  }

  /**
   * Toggle sleep status pentru un copil
   */
  toggleSleeping(childId: string): void {
    const sleeping = this.sleepingChildIds();
    const index = sleeping.indexOf(childId);
    
    if (index > -1) {
      // Remove from sleeping
      this.sleepingChildIds.set(sleeping.filter(id => id !== childId));
    } else {
      // Add to sleeping
      this.sleepingChildIds.set([...sleeping, childId]);
    }
  }

  /**
   * Verifică dacă un copil doarme
   */
  isSleeping(childId: string): boolean {
    return this.sleepingChildIds().includes(childId);
  }

  /**
   * Marchează un copil pentru ștergere
   */
  markForDeletion(child: Child): void {
    this.childPendingDelete.set(child);
  }

  /**
   * Anulează ștergerea copilului
   */
  cancelDeletion(): void {
    this.childPendingDelete.set(null);
  }

  /**
   * Obține copilul marcat pentru ștergere
   */
  getPendingDeletion(): Child | null {
    return this.childPendingDelete();
  }

  /**
   * Calculează vârsta copilului în format text
   */
  getChildAge(child: Child): string {
    const birth = new Date(child.birthDate);
    const now = new Date();
    
    const diffMs = now.getTime() - birth.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) {
      return 'În curând';
    }
    
    const years = Math.floor(diffDays / 365);
    const months = Math.floor((diffDays % 365) / 30);
    const days = (diffDays % 365) % 30;
    
    const parts: string[] = [];
    
    if (years > 0) {
      parts.push(`${years} ${years === 1 ? 'an' : 'ani'}`);
    }
    if (months > 0 || (years > 0 && days > 0)) {
      parts.push(`${months} ${months === 1 ? 'lună' : 'luni'}`);
    }
    if (years === 0 && days > 0) {
      parts.push(`${days} ${days === 1 ? 'zi' : 'zile'}`);
    }
    
    return parts.join(' și ') || '0 zile';
  }

  /**
   * Calculează vârsta în luni (pentru calcule)
   */
  getChildAgeInMonths(child: Child): number {
    const birth = new Date(child.birthDate);
    const now = new Date();
    
    const years = now.getFullYear() - birth.getFullYear();
    const months = now.getMonth() - birth.getMonth();
    
    return years * 12 + months;
  }

  /**
   * Verifică dacă un copil este nou-născut (<1 lună)
   */
  isNewborn(child: Child): boolean {
    return this.getChildAgeInMonths(child) < 1;
  }

  /**
   * Verifică dacă un copil este sugar (< 12 luni)
   */
  isInfant(child: Child): boolean {
    return this.getChildAgeInMonths(child) < 12;
  }

  /**
   * Auto-selectează primul copil dacă nu există selecție
   */
  autoSelectFirstChild(): void {
    const children = this.allChildren();
    const currentSelection = this.selectedChildId();
    
    if (!currentSelection && children.length > 0) {
      const activeChild = this.storage.activeChildId();
      const activeExists = activeChild && children.some(c => c.id === activeChild);
      
      if (activeExists) {
        this.selectedChildId.set(activeChild);
      } else {
        const firstId = children[0].id;
        this.selectChild(firstId);
      }
    }
  }

  /**
   * Reset state
   */
  reset(): void {
    this.selectedChildId.set(null);
    this.sleepingChildIds.set([]);
    this.childPendingDelete.set(null);
  }
}
