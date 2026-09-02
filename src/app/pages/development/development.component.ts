import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DOCUMENT } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { StorageService } from '../../services/storage.service';
import { DevelopmentService } from '../../services/development.service';
import { DevelopmentTranslationService } from '../../services/development-translation.service';
import { ModalService } from '../../services/modal.service';
import { PlatformConfigService } from '../../services/platform-config.service';
import { AffiliateService } from '../../services/affiliate.service';
import { Header } from '../../components/header/header';

import { PageFooterComponent } from '../../components/page-footer/page-footer.component';
import { ModalLayoutComponent } from '../../components/shared/modal-layout/modal-layout.component';import { DEVELOPMENT_PRODUCTS, MILESTONES, Milestone, DevelopmentProduct } from '../../models/development.model';
import { buildAffiliateLink } from '../../config/affiliate.config';

export interface AgeRange {
  labelKey: string;
  minMonths: number;
  maxMonths: number;
}

const AGE_RANGES: AgeRange[] = [
  { labelKey: '0_3', minMonths: 0, maxMonths: 3 },
  { labelKey: '4_8', minMonths: 4, maxMonths: 8 },
  { labelKey: '9_12', minMonths: 9, maxMonths: 12 },
  { labelKey: '13_18', minMonths: 13, maxMonths: 18 },
  { labelKey: '19_24', minMonths: 19, maxMonths: 24 },
  { labelKey: '25_30', minMonths: 25, maxMonths: 30 },
  { labelKey: '31_36', minMonths: 31, maxMonths: 36 }
];

@Component({
  selector: 'app-development',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TranslateModule, Header, PageFooterComponent, ModalLayoutComponent],
  templateUrl: './development.component.html',
  styleUrl: './development.component.css'
})
export class DevelopmentComponent implements OnInit {
  private readonly guidanceDismissedKey = 'development_guidance_dismissed_v1';
  private document = inject(DOCUMENT);
  private storage = inject(StorageService);
  private developmentService = inject(DevelopmentService);
  private devTranslation = inject(DevelopmentTranslationService);
  private router = inject(Router);
  private translate = inject(TranslateService);
  private platformConfig = inject(PlatformConfigService);
  private affiliateService = inject(AffiliateService);
  modal = inject(ModalService);

  get isDarkMode(): boolean {
    return this.document.documentElement.classList.contains('dark');
  }

  activeChild = computed(() => this.storage.getActiveChild());
  childMilestones = computed(() => {
    const child = this.activeChild();
    if (!child) return [];
    return this.developmentService.getChildMilestones(child.id)();
  });

  selectedAgeRange = signal<AgeRange>(AGE_RANGES[0]);
  expandedMilestoneId = signal<string | null>(null);
  editingNotesId = signal<string | null>(null);
  editingNotesValue = signal<string>('');
  showDevelopmentGuidance = signal(true);

  ageRanges = AGE_RANGES;
  products = DEVELOPMENT_PRODUCTS;

  childAgeMonths = computed(() => {
    const child = this.activeChild();
    if (!child) return 0;
    const birth = new Date(child.birthDate);
    const now = new Date();
    const diffMonths = Math.floor((now.getTime() - birth.getTime()) / (1000 * 60 * 60 * 24 * 30));
    return Math.max(0, diffMonths);
  });

  // Get all milestones in the selected age range, grouped by category
  rangedMilestones = computed(() => {
    const range = this.selectedAgeRange();
    const milestones = MILESTONES.filter(
      m => m.ageMonths >= range.minMonths && m.ageMonths <= range.maxMonths
    ).sort((a, b) => a.ageMonths - b.ageMonths || a.id.localeCompare(b.id));

    return milestones.map(milestone => {
      const record = this.childMilestones().find(cm => cm.milestoneId === milestone.id);
      return { milestone, record };
    });
  });

  recommendedProducts = computed(() => {
    const range = this.selectedAgeRange();
    // Produsul e relevant dacă intervalul produsului se suprapune cu intervalul selectat
    return this.products.filter(prod => {
      const prodMaxAge = prod.maxAgeMonths || 36;
      // Suprapunere: produsul trebuie să aibă intersecție cu intervalul selectat
      return prod.minAgeMonths <= range.maxMonths && prodMaxAge >= range.minMonths;
    });
  });

  progress = computed(() => {
    const child = this.activeChild();
    if (!child) return { total: 0, completed: 0, percentage: 0 };
    return this.developmentService.getProgress(child.id);
  });

  rangeProgress = computed(() => {
    const range = this.selectedAgeRange();
    const all = this.rangedMilestones();
    const completed = all.filter(m => m.record?.isCompleted);
    return {
      total: all.length,
      completed: completed.length,
      percentage: all.length > 0 ? Math.round((completed.length / all.length) * 100) : 0
    };
  });

  ngOnInit(): void {
    const localStorage = this.document.defaultView?.localStorage;
    this.showDevelopmentGuidance.set(
      localStorage?.getItem(this.guidanceDismissedKey) !== 'true'
    );

    const child = this.activeChild();
    if (!child) {
      this.router.navigate(['/'], { replaceUrl: true });
      return;
    }

    // Initialize milestones for this child if not already done
    this.developmentService.initializeChildMilestones(child.id);

    // Highlight current age range
    const age = this.childAgeMonths();
    const currentRange = this.ageRanges.find(
      r => age >= r.minMonths && age <= r.maxMonths
    );
    if (currentRange) {
      this.selectedAgeRange.set(currentRange);
    }
  }

  dismissDevelopmentGuidance(): void {
    this.showDevelopmentGuidance.set(false);
    this.document.defaultView?.localStorage.setItem(this.guidanceDismissedKey, 'true');
  }

  toggleMilestone(milestoneId: string): void {
    const child = this.activeChild();
    if (!child) return;
    this.developmentService.toggleMilestone(child.id, milestoneId);
  }

  toggleMilestoneExpanded(milestoneId: string): void {
    this.expandedMilestoneId.update(current => current === milestoneId ? null : milestoneId);
  }

  startEditNotes(milestoneId: string, currentNotes?: string): void {
    this.editingNotesId.set(milestoneId);
    this.editingNotesValue.set(currentNotes || '');
  }

  cancelEditNotes(): void {
    this.editingNotesId.set(null);
    this.editingNotesValue.set('');
  }

  saveNotes(milestoneId: string): void {
    const child = this.activeChild();
    if (!child) return;
    this.developmentService.updateNotes(child.id, milestoneId, this.editingNotesValue());
    this.editingNotesId.set(null);
    this.editingNotesValue.set('');
  }

  getCategoryEmoji(category: string): string {
    const translation = this.devTranslation.getCategoryTranslation(category as any);
    return translation.emoji || '📌';
  }

  getCategoryLabel(category: string): string {
    const translation = this.devTranslation.getCategoryTranslation(category as any);
    return translation.label || category;
  }

  getMilestoneTitle(milestoneId: string): string {
    return this.devTranslation.getMilestoneTranslation(milestoneId).title;
  }

  getMilestoneDescription(milestoneId: string): string {
    return this.devTranslation.getMilestoneTranslation(milestoneId).description;
  }

  getMilestoneTips(milestoneId: string): string[] {
    return this.devTranslation.getMilestoneTranslation(milestoneId).tips || [];
  }

  getMilestoneSource(milestoneId: string): string | undefined {
    return this.devTranslation.getMilestoneSource(milestoneId);
  }

  getProductTitle(productId: string): string {
    return this.devTranslation.getProductTranslation(productId).title;
  }

  getProductSubtitle(productId: string): string {
    return this.devTranslation.getProductTranslation(productId).subtitle;
  }

  getProductSearchQuery(productId: string): string {
    return this.devTranslation.getProductTranslation(productId).searchQuery;
  }

  getProductIcon(icon: string): string {
    switch (icon) {
      case 'toys': return '🧸';
      case 'book': return '📚';
      case 'music': return '🎵';
      case 'ball': return '⚽';
      case 'mirror': return '🪞';
      default: return '📦';
    }
  }

  toggleProgressModal(): void {
    this.modal.toggleShowProgressModal();
  }

  getAffiliateLink(searchQuery: string): string {
    const locale = this.affiliateService.getAffiliateLocale();
    return buildAffiliateLink(searchQuery, this.platformConfig.hasAds, locale);
  }
}

