import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { StorageService } from '../../services/storage.service';
import { DevelopmentService } from '../../services/development.service';
import { ModalService } from '../../services/modal.service';
import { Header } from '../header/header';
import { PageFooterComponent } from '../page-footer/page-footer.component';
import { ModalLayoutComponent } from '../shared/modal-layout/modal-layout.component';
import { DEVELOPMENT_PRODUCTS, MILESTONES } from '../../models/development.model';
import { buildAffiliateLink } from '../../config/affiliate.config';

export interface AgeRange {
  label: string;
  minMonths: number;
  maxMonths: number;
}

const AGE_RANGES: AgeRange[] = [
  { label: '0-3 luni', minMonths: 0, maxMonths: 3 },
  { label: '4-8 luni', minMonths: 4, maxMonths: 8 },
  { label: '9-12 luni', minMonths: 9, maxMonths: 12 },
  { label: '13-18 luni', minMonths: 13, maxMonths: 18 },
  { label: '19-24 luni', minMonths: 19, maxMonths: 24 },
  { label: '25-30 luni', minMonths: 25, maxMonths: 30 },
  { label: '31-36 luni', minMonths: 31, maxMonths: 36 }
];

@Component({
  selector: 'app-development',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TranslateModule, Header, PageFooterComponent, ModalLayoutComponent],
  templateUrl: './development.component.html',
  styleUrl: './development.component.css'
})
export class DevelopmentComponent implements OnInit {
  private storage = inject(StorageService);
  private developmentService = inject(DevelopmentService);
  private router = inject(Router);
  modal = inject(ModalService);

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
    ).sort((a, b) => a.ageMonths - b.ageMonths || a.title.localeCompare(b.title));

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
    const emojiMap: { [key: string]: string } = {
      'motor-gross': '🏃',
      'motor-fine': '✋',
      'language': '🗣️',
      'social-cognitive': '🧠'
    };
    return emojiMap[category] || '📌';
  }

  getCategoryLabel(category: string): string {
    const labelMap: { [key: string]: string } = {
      'motor-gross': 'Motor Gross',
      'motor-fine': 'Motor Fine',
      'language': 'Limbaj',
      'social-cognitive': 'Social-Cognitiv'
    };
    return labelMap[category] || category;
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
    return buildAffiliateLink(searchQuery);
  }
}

