import { Component, OnInit, computed, signal, inject, effect } from '@angular/core';
import { CommonModule, DOCUMENT } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { StorageService } from '../../services/storage.service';
import { TeethingService } from '../../services/teething.service';
import { PlatformConfigService } from '../../services/platform-config.service';
import { AffiliateService } from '../../services/affiliate.service';
import { Header } from '../../components/header/header';

import { PageFooterComponent } from '../../components/page-footer/page-footer.component';
import { PRIMARY_TEETH, Tooth, ChildTooth } from '../../models/tooth.model';
import { buildAffiliateLink } from '../../config/affiliate.config';

@Component({
  selector: 'app-teething',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TranslateModule, Header, PageFooterComponent],
  templateUrl: './teething.component.html',
  styleUrl: './teething.component.css'
})
export class TeethingComponent implements OnInit {
  private document = inject(DOCUMENT);
  private storage = inject(StorageService);
  private teethingService = inject(TeethingService);
  private router = inject(Router);
  private translate = inject(TranslateService);
  private platformConfig = inject(PlatformConfigService);
  private affiliateService = inject(AffiliateService);
  private readonly calendarStateKey = 'teething_calendar_collapsed';
  private readonly lastToothKey = 'teething_last_tooth';

  get isDarkMode(): boolean {
    return this.document.documentElement.classList.contains('dark');
  }

  activeChild = computed(() => this.storage.getActiveChild());
  childTeeth = computed(() => {
    const child = this.activeChild();
    if (!child) return [];
    return this.teethingService.getChildTeeth(child.id)();
  });

  allTeeth = PRIMARY_TEETH;


  childAgeMonths = computed(() => {
    const child = this.activeChild();
    if (!child) return null;
    const birth = new Date(child.birthDate);
    const now = new Date();
    const diffMonths = Math.floor((now.getTime() - birth.getTime()) / (1000 * 60 * 60 * 24 * 30));
    return diffMonths;
  });

  teethTimeline = computed(() => {
    const child = this.activeChild();
    if (!child) return [];
    const age = this.childAgeMonths() ?? 0;
    const birth = new Date(child.birthDate);
    const items = this.allTeeth.map(tooth => {
      const record = this.getToothRecord(tooth.id);
      const expectedDate = this.addMonths(birth, tooth.typicalAgeMonths);
      const delta = age - tooth.typicalAgeMonths;
      const status = record?.isEmerged
        ? 'done'
        : delta >= 2
          ? 'late'
          : delta >= -2
            ? 'soon'
            : 'upcoming';
      return {
        tooth,
        status,
        expectedDate,
        emergedAt: record?.emergedAt,
        notes: record?.notes
      };
    });
    return items.sort((a, b) => a.tooth.typicalAgeMonths - b.tooth.typicalAgeMonths);
  });

  recommendedProducts = computed(() => {
    const age = this.childAgeMonths() ?? 0;
    const upcoming = this.teethTimeline().find(t => t.status !== 'done');
    const isMolars = upcoming?.tooth.type === 'molar';
    const queries = [
      {
        title: this.translate.instant('teething.products.gel.title'),
        desc: this.translate.instant('teething.products.gel.description'),
        q: 'gel gingival bebe calmant',
        icon: 'gel'
      },
      {
        title: isMolars ? this.translate.instant('teething.products.ringMolars.title') : this.translate.instant('teething.products.ring.title'),
        desc: this.translate.instant('teething.products.ring.description'),
        q: isMolars ? 'inel dentitie racoritor molari' : 'inel dentitie racoritor bebe',
        icon: 'ring'
      },
      {
        title: age >= 12 ? this.translate.instant('teething.products.brush.title') : this.translate.instant('teething.products.wipes.title'),
        desc: age >= 12 ? this.translate.instant('teething.products.brush.description') : this.translate.instant('teething.products.wipes.description'),
        q: age >= 12 ? 'periuta silicon bebelusi deget' : 'servetele calmare gingii bebe',
        icon: age >= 12 ? 'brush' : 'wipe'
      }
    ];

    const locale = this.affiliateService.getAffiliateLocale();
    return queries.map(item => ({
      title: item.title,
      subtitle: item.desc,
      link: buildAffiliateLink(item.q, this.platformConfig.hasAds, locale),
      icon: item.icon
    }));
  });

  expandedToothId = signal<string | null>(null);
  editingDateToothId = signal<string | null>(null);
  editingDateValue = signal<string>('');
  calendarCollapsed = signal<boolean>(false);

  constructor() {
    const stored = localStorage.getItem(this.calendarStateKey);
    if (stored !== null) {
      this.calendarCollapsed.set(stored === 'true');
    }
    const storedTooth = localStorage.getItem(this.lastToothKey);
    if (storedTooth) {
      this.expandedToothId.set(storedTooth);
    }
    effect(() => {
      localStorage.setItem(this.calendarStateKey, String(this.calendarCollapsed()));
    });
    effect(() => {
      const tooth = this.expandedToothId();
      if (tooth) {
        localStorage.setItem(this.lastToothKey, tooth);
      } else {
        localStorage.removeItem(this.lastToothKey);
      }
    });
  }

  progress = computed(() => {
    const child = this.activeChild();
    if (!child) return { emerged: 0, total: 20, percentage: 0 };
    return this.teethingService.getTeethProgress(child.id);
  });

  ngOnInit(): void {
    if (!this.activeChild()) {
      this.router.navigate(['/'], { replaceUrl: true });
    }
  }

  getUpperTeeth(): Tooth[] {
    return this.allTeeth.filter(t => t.position === 'upper');
  }

  getLowerTeeth(): Tooth[] {
    return this.allTeeth.filter(t => t.position === 'lower');
  }

  getToothRecord(toothId: string): ChildTooth | undefined {
    const child = this.activeChild();
    if (!child) return undefined;
    return this.teethingService.getChildToothRecord(child.id, toothId);
  }

  getToothStatus(toothId: string): 'done' | 'soon' | 'late' | 'upcoming' | undefined {
    return this.teethTimeline().find(t => t.tooth.id === toothId)?.status as any;
  }

  isToothEmerged(toothId: string): boolean {
    const record = this.getToothRecord(toothId);
    return record?.isEmerged ?? false;
  }

  toggleTooth(tooth: Tooth): void {
    const child = this.activeChild();
    if (!child) return;
    
    this.teethingService.toggleTooth(child.id, tooth.id);
  }

  getToothDescription(tooth: Tooth): string {
    const sideText = tooth.side === 'right' ? this.translate.instant('teething.rightSide') : this.translate.instant('teething.leftSide');
    const positionText = tooth.position === 'upper' ? this.translate.instant('teething.upper') : this.translate.instant('teething.lower');
    
    switch (tooth.type) {
      case 'incisor':
        return `${this.translate.instant('teething.toothTypes.incisor')} • ${sideText} ${positionText}`;
      case 'canine':
        return `${this.translate.instant('teething.toothTypes.canine')} • ${sideText} ${positionText}`;
      case 'molar':
        return `${this.translate.instant('teething.toothTypes.molar')} • ${sideText} ${positionText}`;
      default:
        return `${sideText} ${positionText}`;
    }
  }

  formatMonth(date: Date): string {
    return date.toLocaleDateString(this.translate.currentLang || 'ro-RO', { month: 'long', year: 'numeric' });
  }

  today(): string {
    return new Date().toISOString().split('T')[0];
  }

  private addMonths(date: Date, months: number): Date {
    const d = new Date(date);
    d.setMonth(d.getMonth() + months);
    return d;
  }

  toggleCalendarSection() {
    this.calendarCollapsed.update(v => !v);
    if (this.calendarCollapsed()) {
      this.expandedToothId.set(null);
    }
  }

  toggleAccordion(toothId: string) {
    this.expandedToothId.update(current => {
      return current === toothId ? null : toothId;
    });
  }

  startEditDate(toothId: string, currentDate: string | undefined) {
    this.editingDateToothId.set(toothId);
    this.editingDateValue.set(currentDate ? new Date(currentDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]);
  }

  cancelEditDate() {
    this.editingDateToothId.set(null);
    this.editingDateValue.set('');
  }

  saveEditDate(toothId: string) {
    const child = this.activeChild();
    if (!child) return;

    this.teethingService.updateEmergedDate(child.id, toothId, new Date(this.editingDateValue()).toISOString());
    this.editingDateToothId.set(null);
    this.editingDateValue.set('');
  }
}
