import { Injectable, inject } from '@angular/core';
import { signal, computed, effect } from '@angular/core';
import { FoodItem, FoodStage, ChildDiversificare, FOOD_STAGES } from '../models/diversificare.model';
import { UserScopedStorageService } from './user-scoped-storage.service';
import { TranslateService } from '@ngx-translate/core';

@Injectable({
  providedIn: 'root'
})
export class DiversificareService {
  private foodsSignal = signal<FoodItem[]>([]);
  private childDiversificareSignal = signal<ChildDiversificare[]>([]);
  private foodsStorageKey = 'diversificare_foods';
  private diversificareStorageKey = 'diversificare_records';
  private scopedStorage = inject(UserScopedStorageService);
  private translate = inject(TranslateService);

  constructor() {
    this.loadFromStorage();
    effect(() => {
      this.scopedStorage.scope();
      this.loadFromStorage();
    });
    
    // Auto-save to localStorage when foods change
    effect(() => {
      const foods = this.foodsSignal();
      this.scopedStorage.setItem(this.foodsStorageKey, JSON.stringify(foods));
    });
    
    // Auto-save to localStorage when diversificare records change
    effect(() => {
      const diversificare = this.childDiversificareSignal();
      this.scopedStorage.setItem(this.diversificareStorageKey, JSON.stringify(diversificare));
    });
  }

  private loadFromStorage(): void {
    try {
      const foodsStored = this.scopedStorage.getItem(this.foodsStorageKey);
      if (foodsStored) {
        this.foodsSignal.set(JSON.parse(foodsStored));
      }
      const diversificareStored = this.scopedStorage.getItem(this.diversificareStorageKey);
      if (diversificareStored) {
        this.childDiversificareSignal.set(JSON.parse(diversificareStored));
      }
    } catch (error) {
      // Load failed
    }
  }

  getFoods() {
    return this.foodsSignal.asReadonly();
  }

  setFoods(foods: FoodItem[]) {
    this.foodsSignal.set(foods);
  }

  setFoodsFromDrive(foods: FoodItem[]) {
    this.foodsSignal.set(
      foods.map(f => ({
        ...f,
        introducedAt: f.introducedAt ? (f.introducedAt instanceof Date ? f.introducedAt : new Date(f.introducedAt)) : new Date(),
        lastTried: f.lastTried ? (f.lastTried instanceof Date ? f.lastTried : new Date(f.lastTried)) : undefined,
        lastModified: f.lastModified ? (f.lastModified instanceof Date ? f.lastModified : new Date(f.lastModified)) : new Date()
      }))
    );
  }

  getChildDiversificare() {
    return this.childDiversificareSignal.asReadonly();
  }

  setChildDiversificare(diversificare: ChildDiversificare[]) {
    this.childDiversificareSignal.set(diversificare);
  }

  setChildDiversificareFromDrive(diversificare: ChildDiversificare[]) {
    this.childDiversificareSignal.set(
      diversificare.map(d => ({
        ...d,
        startedAt: d.startedAt ? (d.startedAt instanceof Date ? d.startedAt : new Date(d.startedAt)) : undefined,
        lastModified: d.lastModified ? (d.lastModified instanceof Date ? d.lastModified : new Date(d.lastModified)) : new Date()
      }))
    );
  }

  startDiversificationForChild(childId: string) {
    const existing = this.childDiversificareSignal().find(d => d.childId === childId);
    if (existing) {
      this.childDiversificareSignal.update(items =>
        items.map(d =>
          d.childId === childId
            ? { ...d, startedAt: new Date().toISOString(), lastModified: new Date().toISOString() }
            : d
        )
      );
    } else {
      this.childDiversificareSignal.update(items => [
        ...items,
        {
          childId,
          startedAt: new Date().toISOString(),
          lastModified: new Date().toISOString()
        }
      ]);
    }
  }

  getChildDiversificareRecord(childId: string): ChildDiversificare | undefined {
    return this.childDiversificareSignal().find(d => d.childId === childId);
  }

  addFood(
    childId: string,
    name: string,
    category: string,
    stage: FoodStage,
    allergens: string[] = [],
    notes: string = ''
  ) {
    const newFood: FoodItem = {
      id: `food_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      childId,
      name,
      category,
      stage,
      introducedAt: new Date().toISOString(),
      allergens: allergens as any,
      notes,
      liked: false,
      rejected: false,
      lastModified: new Date().toISOString()
    };

    this.foodsSignal.update(foods => [...foods, newFood]);
  }

  updateFood(id: string, updates: Partial<FoodItem>) {
    this.foodsSignal.update(foods =>
      foods.map(f =>
        f.id === id
          ? { ...f, ...updates, lastModified: new Date().toISOString() }
          : f
      )
    );
  }

  markFoodLiked(id: string) {
    this.updateFood(id, {
      liked: true,
      rejected: false,
      lastTried: new Date().toISOString()
    });
  }

  markFoodRejected(id: string) {
    this.updateFood(id, {
      rejected: true,
      liked: false,
      lastTried: new Date().toISOString()
    });
  }

  deleteFood(id: string) {
    this.foodsSignal.update(foods => foods.filter(f => f.id !== id));
  }

  deleteByChild(childId: string) {
    this.foodsSignal.update(foods => foods.filter(f => f.childId !== childId));
    this.childDiversificareSignal.update(items => items.filter(d => d.childId !== childId));
  }

  getFoodsByChild(childId: string) {
    return computed(() =>
      this.foodsSignal().filter(f => f.childId === childId)
    );
  }

  getFoodsByStage(childId: string, stage: FoodStage) {
    return computed(() =>
      this.foodsSignal()
        .filter(f => f.childId === childId && f.stage === stage)
    );
  }

  getChildCurrentStage(childId: string, ageMonths: number): FoodStage {
    if (ageMonths < 4) return 'stage1'; // shouldn't happen, but fallback
    if (ageMonths < 6) return 'stage1';
    if (ageMonths < 8) return 'stage2';
    if (ageMonths < 12) return 'stage3';
    return 'stage4';
  }

  getStageLabel(stage: FoodStage): string {
    const stageInfo = FOOD_STAGES.find(s => s.value === stage);
    return stageInfo ? this.translate.instant(stageInfo.labelKey) : stage;
  }

  getStageDescription(stage: FoodStage): string {
    const stageInfo = FOOD_STAGES.find(s => s.value === stage);
    return stageInfo ? this.translate.instant(stageInfo.descriptionKey) : '';
  }
}
