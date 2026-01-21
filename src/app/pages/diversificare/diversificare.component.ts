import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, DOCUMENT } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { signal, computed } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { StorageService } from '../../services/storage.service';
import { DiversificareService } from '../../services/diversificare.service';
import { ToastService } from '../../services/toast.service';
import { MeasurementService } from '../../services/measurement.service';
import { ModalService } from '../../services/modal.service';
import { FoodItem, FoodStage, FOOD_STAGES, FOOD_CATEGORIES, RECOMMENDED_FOODS } from '../../models/diversificare.model';
import { Header } from '../../components/header/header';

import { PageFooterComponent } from '../../components/page-footer/page-footer.component';
import { ModalLayoutComponent } from '../../components/shared/modal-layout/modal-layout.component';
type FormState = {
  name: string;
  category: string;
  stage: FoodStage;
  allergens: string[];
  notes: string;
};

@Component({
  selector: 'app-diversificare',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TranslateModule, Header, PageFooterComponent, ModalLayoutComponent],
  templateUrl: './diversificare.component.html',
  styleUrl: './diversificare.component.css'
})
export class DiversificareComponent implements OnInit {
  private document = inject(DOCUMENT);
  private storageService = inject(StorageService);
  private diversificareService = inject(DiversificareService);
  private measurementService = inject(MeasurementService);
  private router = inject(Router);
  modal = inject(ModalService);
  private translate = inject(TranslateService);

  get isDarkMode(): boolean {
    return this.document.documentElement.classList.contains('dark');
  }

  activeChild = computed(() => this.storageService.getActiveChild());
  
  foods = computed(() => {
    const child = this.activeChild();
    if (!child) return [];
    return this.diversificareService.getFoodsByChild(child.id)();
  });

  editingId = signal<string | null>(null);

  form = signal<FormState>({
    name: '',
    category: '',
    stage: 'stage1',
    allergens: [],
    notes: ''
  });

  isFormValid = computed(() => {
    const f = this.form();
    return f.name.trim().length > 0 && f.category.trim().length > 0 && f.stage.trim().length > 0;
  });

  food_stages = FOOD_STAGES;
  food_categories = FOOD_CATEGORIES;
  recommended_foods = RECOMMENDED_FOODS;
  allergens = ['gluten', 'lactose', 'nuts', 'eggs', 'fish', 'soy'];

  private getChildAgeMonths(): number | null {
    const child = this.activeChild();
    if (!child) return null;
    const birth = new Date(child.birthDate);
    const now = new Date();
    const diffMonths = Math.floor((now.getTime() - birth.getTime()) / (1000 * 60 * 60 * 24 * 30));
    return diffMonths;
  }

  private getRecommendedStartDate(): string {
    const child = this.activeChild();
    if (!child) return '';
    const birth = new Date(child.birthDate);
    const recommendedStart = new Date(birth.getTime() + 4 * 30 * 24 * 60 * 60 * 1000); // 4 months
    return recommendedStart.toISOString().split('T')[0];
  }

  diversificareReadiness = computed(() => {
    const ageMonths = this.getChildAgeMonths();
    const child = this.activeChild();
    const record = child ? this.diversificareService.getChildDiversificareRecord(child.id) : undefined;

    if (!child || ageMonths === null) {
      return { readiness: 'too-early' as const, ageMonths: 0 };
    }

    if (record?.startedAt) {
      return { readiness: 'started' as const, ageMonths };
    }

    if (ageMonths >= 4) {
      return { readiness: 'ready' as const, ageMonths };
    }

    return { readiness: 'too-early' as const, ageMonths };
  });

  recommendedStartDate = computed(() => this.getRecommendedStartDate());

  currentStage = computed(() => {
    const ageMonths = this.getChildAgeMonths();
    if (ageMonths === null) return 'stage1';
    return this.diversificareService.getChildCurrentStage(this.activeChild()?.id || '', ageMonths);
  });

  stageProgress = computed(() => {
    const stage = this.currentStage();
    const allFoods = this.foods();
    const stageFoods = allFoods.filter(f => f.stage === stage);
    const likedFoods = stageFoods.filter(f => f.liked).length;
    return {
      stage,
      total: stageFoods.length,
      liked: likedFoods,
      percentage: stageFoods.length > 0 ? Math.round((likedFoods / stageFoods.length) * 100) : 0
    };
  });

  sortedFoods = computed(() => {
    return [...this.foods()].sort((a, b) => {
      // Current stage first
      const currentStage = this.currentStage();
      if (a.stage === currentStage && b.stage !== currentStage) return -1;
      if (b.stage === currentStage && a.stage !== currentStage) return 1;
      // Liked first, then neutral, then rejected
      if (a.liked && !b.liked) return -1;
      if (b.liked && !a.liked) return 1;
      if (a.rejected && !b.rejected) return 1;
      if (b.rejected && !a.rejected) return -1;
      return new Date(b.introducedAt).getTime() - new Date(a.introducedAt).getTime();
    });
  });

  ngOnInit(): void {
    const child = this.storageService.getActiveChild();
    if (!child) {
      this.router.navigate(['/'], { replaceUrl: true });
    }
  }

  getStageLabel(stage: FoodStage): string {
    return this.diversificareService.getStageLabel(stage);
  }

  getStageDescription(stage: FoodStage): string {
    return this.diversificareService.getStageDescription(stage);
  }

  getCategoryEmoji(categoryKey: string): string {
    return this.food_categories.find(c => c.labelKey === categoryKey)?.emoji || '🍽️';
  }

  getCategoryLabel(categoryKey: string): string {
    return this.translate.instant(categoryKey);
  }

  getAllergenLabel(allergen: string): string {
    return this.translate.instant(`diversificare.allergens.${allergen}`);
  }

  toggleForm(food?: FoodItem): void {
    if (food) {
      this.editingId.set(food.id);
      this.form.set({
        name: food.name,
        category: food.category,
        stage: food.stage,
        allergens: food.allergens || [],
        notes: food.notes || ''
      });
    } else {
      this.editingId.set(null);
      this.form.set({
        name: '',
        category: '',
        stage: this.currentStage(),
        allergens: [],
        notes: ''
      });
    }
    this.modal.toggleAddFood();
  }

  onFormChange(field: keyof FormState, value: any): void {
    const current = this.form();
    this.form.set({ ...current, [field]: value });
  }

  toggleAllergen(allergen: string): void {
    const current = this.form();
    const updated = current.allergens.includes(allergen)
      ? current.allergens.filter(a => a !== allergen)
      : [...current.allergens, allergen];
    this.form.set({ ...current, allergens: updated });
  }

  save(): void {
    const child = this.activeChild();
    if (!child) return;

    const f = this.form();
    if (!f.name || !f.category) {
      this.modal.openError(this.translate.instant('modals.errors.title'), this.translate.instant('modals.errors.enterNameCategory'));
      return;
    }

    const editId = this.editingId();
    if (editId) {
      this.diversificareService.updateFood(editId, {
        name: f.name,
        category: f.category,
        stage: f.stage,
        allergens: f.allergens as any,
        notes: f.notes
      });
    } else {
      this.diversificareService.addFood(
        child.id,
        f.name,
        f.category,
        f.stage,
        f.allergens as any,
        f.notes
      );
    }

    this.modal.closeAddFood();
    this.editingId.set(null);
  }

  pendingDeleteId = signal<string | null>(null);

  confirmDelete(id: string): void {
    this.pendingDeleteId.set(id);
  }

  cancelDelete(): void {
    this.pendingDeleteId.set(null);
  }

  doDelete(): void {
    const id = this.pendingDeleteId();
    if (id) {
      this.diversificareService.deleteFood(id);
      this.pendingDeleteId.set(null);
    }
  }

  markLiked(id: string): void {
    this.diversificareService.markFoodLiked(id);
  }

  markRejected(id: string): void {
    this.diversificareService.markFoodRejected(id);
  }

  getRecommendedFoods(stage: FoodStage): { categoryKey: string; foodKeys: string[] }[] {
    return this.recommended_foods
      .filter(r => r.stage === stage)
      .map(r => ({
        categoryKey: r.categoryKey,
        foodKeys: r.foodKeys
      }));
  }

  startDiversification(): void {
    const child = this.activeChild();
    if (child && this.diversificareReadiness().readiness !== 'started') {
      this.diversificareService.startDiversificationForChild(child.id);
    }
  }
}
