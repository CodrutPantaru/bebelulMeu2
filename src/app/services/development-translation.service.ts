import { Injectable, inject, signal, effect } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { I18nService } from './i18n.service';
import {
  DevelopmentCategory,
  DEVELOPMENT_CATEGORY_TYPES,
  CategoryTranslation,
  MilestoneTranslation,
  DevelopmentProductTranslation
} from '../models/development.model';

interface DevelopmentTranslations {
  categories: Record<DevelopmentCategory, CategoryTranslation>;
  milestones: Record<string, MilestoneTranslation>;
  products: Record<string, DevelopmentProductTranslation>;
}

@Injectable({
  providedIn: 'root'
})
export class DevelopmentTranslationService {
  private http = inject(HttpClient);
  private i18n = inject(I18nService);

  private translationsSignal = signal<DevelopmentTranslations | null>(null);

  constructor() {
    // Load translations when language changes
    effect(() => {
      const lang = this.i18n.getLanguage();
      this.loadTranslations(lang);
    });
  }

  private loadTranslations(lang: string): void {
    this.http.get<DevelopmentTranslations>(`/assets/development/${lang}.json`)
      .subscribe({
        next: (data) => this.translationsSignal.set(data),
        error: (error) => {
          console.error(`Failed to load development translations for ${lang}`, error);
          // Fallback to Romanian
          if (lang !== 'ro') {
            this.http.get<DevelopmentTranslations>('/assets/development/ro.json')
              .subscribe(data => this.translationsSignal.set(data));
          }
        }
      });
  }

  getCategoryTranslation(category: DevelopmentCategory): CategoryTranslation {
    const translations = this.translationsSignal();
    return translations?.categories[category] || { label: category, emoji: '' };
  }

  getAllCategoryTranslations(): Array<{ type: DevelopmentCategory; translation: CategoryTranslation }> {
    return DEVELOPMENT_CATEGORY_TYPES.map(type => ({
      type,
      translation: this.getCategoryTranslation(type)
    }));
  }

  getMilestoneTranslation(id: string): MilestoneTranslation {
    const translations = this.translationsSignal();
    return translations?.milestones[id] || { title: id, description: '', tips: [] };
  }

  getMilestoneSource(id: string): string | undefined {
    const translations = this.translationsSignal();
    return translations?.milestones[id]?.source;
  }

  getProductTranslation(id: string): DevelopmentProductTranslation {
    const translations = this.translationsSignal();
    return translations?.products[id] || { title: id, subtitle: '', searchQuery: id };
  }
}
