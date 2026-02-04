import { CommonModule, DOCUMENT } from '@angular/common';
import { Component, OnInit, computed, signal, inject, Renderer2 } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { MedicineService } from '../../services/medicine.service';
import { StorageService } from '../../services/storage.service';
import { ModalService } from '../../services/modal.service';
import { ToastService } from '../../services/toast.service';
import { TreatmentService } from '../../services/treatment.service';
import { Medicine } from '../../models/medicine.model';
import { TreatmentStatus } from '../../models/treatment.model';
import { Header } from '../../components/header/header';

import { PageFooterComponent } from '../../components/page-footer/page-footer.component';
import { ModalLayoutComponent } from '../../components/shared/modal-layout/modal-layout.component';import { SelectOnFocusDirective } from '../../directives/select-on-focus.directive';
import { PlatformConfigService } from '../../services/platform-config.service';

type FormState = {
  name: string;
  producer: string;
  dosage: number;
  openedAt: string;
  isOpened: boolean;
  shelfLifeDays: number;
  quantity: number;
  unit: 'ml' | 'comprimate' | 'capsule' | 'plicuri' | 'doze' | 'picaturi';
  notes: string;
};

@Component({
  selector: 'app-meds',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, Header, PageFooterComponent, ModalLayoutComponent, SelectOnFocusDirective, TranslateModule],
  templateUrl: './meds.component.html',
  styleUrls: ['./meds.component.css']
})
export class MedsComponent implements OnInit {
  private meds = inject(MedicineService);
  private storage = inject(StorageService);
  modal = inject(ModalService);
  private sanitizer = inject(DomSanitizer);
  private treatmentService = inject(TreatmentService);
  private toast = inject(ToastService);
  private translate = inject(TranslateService);
  private renderer = inject(Renderer2);
  private document = inject(DOCUMENT);
  platformConfig = inject(PlatformConfigService)

  get isDarkMode(): boolean {
    return this.document.documentElement.classList.contains('dark');
  }

  ngOnInit() {
    const active = this.storage.activeChildId();
    if (!active) {
      const children = this.storage.children();
      if (children.length > 0) {
        this.storage.setActiveChild(children[0].id);
      }
    }
    // Load dark mode preference
    const savedDarkMode = localStorage.getItem('darkMode');
    if (savedDarkMode === 'true') {
      this.renderer.addClass(this.document.documentElement, 'dark');
    } else {
      this.renderer.removeClass(this.document.documentElement, 'dark');
    }
  }

  toggleDarkMode() {
    if (this.isDarkMode) {
      this.renderer.removeClass(this.document.documentElement, 'dark');
      localStorage.removeItem('darkMode');
    } else {
      this.renderer.addClass(this.document.documentElement, 'dark');
      localStorage.setItem('darkMode', 'true');
    }
  }

  private applyDarkMode() {
    const htmlElement = this.document.documentElement;
    if (this.isDarkMode) {
      this.renderer.addClass(htmlElement, 'dark');
      this.renderer.setAttribute(htmlElement, 'data-theme', 'dark');
    } else {
      this.renderer.removeClass(htmlElement, 'dark');
      this.renderer.setAttribute(htmlElement, 'data-theme', 'light');
    }
  }

  private readonly defaultForm: FormState = {
    name: '',
    producer: '',
    dosage: 0,
    openedAt: new Date().toISOString().split('T')[0],
    isOpened: false,
    shelfLifeDays: 30,
    quantity: 100,
    unit: 'ml',
    notes: ''
  };
  editingId = signal<string | null>(null);
  form = signal<FormState>({ ...this.defaultForm });

  isFormValid = computed(() => {
    const f = this.form();
    return f.name.trim().length > 0 && f.shelfLifeDays > 0;
  });

  dosagePlaceholder = computed(() => {
    const unit = this.form().unit;
    switch (unit) {
      case 'ml':
        return 'Ex: 5, 10';
      case 'comprimate':
        return 'Ex: 1, 2';
      case 'capsule':
        return 'Ex: 1, 2';
      case 'plicuri':
        return 'Ex: 1, 2';
      case 'doze':
        return 'Ex: 1, 2';
      case 'picaturi':
        return this.translate.instant('meds.placeholders.dose.drops');
      default:
        return this.translate.instant('meds.enterDose');
    }
  });

  allMeds = this.meds.getAll();

  sortedMeds = computed(() => {
    return [...this.allMeds()]
      .map(m => ({ ...m, expiresIn: this.meds.expiresInDays(m) }))
      .sort((a, b) => {
        // expired first, then soon, then others, then name
        if (a.expiresIn < 0 && b.expiresIn >= 0) return -1;
        if (b.expiresIn < 0 && a.expiresIn >= 0) return 1;
        return a.expiresIn - b.expiresIn || a.name.localeCompare(b.name);
      });
  });

  onFormChange<K extends keyof FormState>(key: K, value: any) {
    this.form.update(f => ({ ...f, [key]: value }));
  }

  toggleForm(editMed?: Medicine) {
    if (editMed) {
      this.editingId.set(editMed.id);
      this.form.set({
        name: editMed.name,
        producer: editMed.producer,
        dosage: editMed.dosage,
        openedAt: editMed.openedAt ? editMed.openedAt.split('T')[0] : new Date().toISOString().split('T')[0],
        isOpened: !!editMed.openedAt,
        shelfLifeDays: editMed.shelfLifeDays,
        quantity: editMed.quantity,
        unit: editMed.unit,
        notes: editMed.notes || ''
      });
      this.modal.openAddMedicine();
    } else {
      this.editingId.set(null);
      this.form.set({ ...this.defaultForm, openedAt: new Date().toISOString().split('T')[0] });
      this.modal.toggleAddMedicine();
    }
  }

  save() {
    const f = this.form();
    if (!f.name) return;

    const medicineData = {
      name: f.name,
      producer: f.producer,
      dosage: f.dosage,
      openedAt: f.isOpened ? f.openedAt : '',
      shelfLifeDays: Number(f.shelfLifeDays),
      quantity: Number(f.quantity),
      initialQuantity: Number(f.quantity),
      unit: f.unit,
      notes: f.notes,
      price: 0
    };

    if (this.editingId()) {
      this.meds.updateMedicine(this.editingId()!, medicineData);
    } else {
      this.meds.addMedicine(medicineData);
    }

    this.modal.closeAddMedicine();
    this.editingId.set(null);
    this.form.set({ ...this.defaultForm, openedAt: new Date().toISOString().split('T')[0] });
  }

  markExpired(id: string) {
    this.meds.setStatus(id, 'expired');
  }

  markDiscarded(id: string) {
    this.meds.setStatus(id, 'discarded');
  }

  delete(id: string) {
    // Check if medicine is used in any active treatment
    const medicine = this.allMeds().find(m => m.id === id);
    if (!medicine) return;
    
    const activeTreatments = this.treatmentService.allTreatments().filter(
      t => t.medicineName === medicine.name && t.status === 'active'
    );
    
    if (activeTreatments.length > 0) {
      this.toast.error(
        this.translate.instant('meds.cannotDeleteInUse', { 
          name: medicine.name, 
          count: activeTreatments.length,
          plural: activeTreatments.length > 1 ? this.translate.instant('meds.treatments') : this.translate.instant('meds.treatment')
        }),
        4000
      );
      return;
    }
    
    this.meds.deleteMedicine(id);
    this.toast.success(this.translate.instant('toasts.success.medDeleted'), 2000);
  }

  getTreatmentsForMedicine(med: Medicine) {
    const relevant: TreatmentStatus[] = ['active', 'paused'];
    return this.treatmentService.allTreatments().filter(
      t => t.medicineName === med.name && relevant.includes(t.status)
    );
  }

  getChildName(childId: string | undefined | null): string {
    if (!childId) return this.translate.instant('meds.unknownChild');
    return this.storage.getChild(childId)?.name || this.translate.instant('meds.unknownChild');
  }

  statusLabel(m: Medicine) {
    if (m.status === 'discarded') return this.translate.instant('meds.status.discarded');
    if (m.status === 'expired') return this.translate.instant('meds.status.expired');
    return this.translate.instant('meds.status.active');
  }

  badgeClass(days: number, status: string) {
    if (status === 'discarded') return 'badge bg-slate-200 text-slate-600';
    if (status === 'expired' || days < 0) return 'badge bg-red-100 text-red-700 border border-red-200';
    if (days <= 3) return 'badge bg-orange-100 text-orange-700 border border-orange-200';
    if (days <= 7) return 'badge bg-amber-100 text-amber-700 border border-amber-200';
    return 'badge bg-emerald-100 text-emerald-700 border border-emerald-200';
  }

  badgeText(days: number, status: string) {
    if (status === 'discarded') return this.translate.instant('meds.status.discarded');
    if (status === 'expired' || days < 0) return this.translate.instant('meds.status.expired');
    if (days === 0) return this.translate.instant('meds.expiresTo day');
    if (days === 1) return this.translate.instant('meds.expiresTomorrow');
    return this.translate.instant('meds.expiresInDays', { days });
  }

  getCardStatus(med: Medicine & { expiresIn: number }): 'critical' | 'low' | 'ok' {
    if (med.status === 'discarded' || med.status === 'expired' || med.expiresIn < 0) {
      return 'critical';
    }
    if (med.expiresIn <= 7) {
      return 'low';
    }
    return 'ok';
  }

  getUnitIcon(unit: string): string {
    const icons: { [key: string]: string } = {
      'ml': '\uD83D\uDCA7',
      'comprimate': '\u2B50',
      'capsule': '\uD83D\uDC8A',
      'plicuri': '\uD83D\uDD16',
      'doze': '\uD83E\uDD84',
      'picaturi': '\uD83D\uDCA7'
    };
    return icons[unit] || '\uD83D\uDC8A';
  }

  getUnitIconSVG(unit: string): SafeHtml {
    const svgs: { [key: string]: string } = {
      'ml': `<svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20" style="margin: 0 auto; display: block;">
        <defs>
          <linearGradient id="liquidGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" style="stop-color:currentColor;stop-opacity:0.3" />
            <stop offset="100%" style="stop-color:currentColor;stop-opacity:1" />
          </linearGradient>
        </defs>
        <path d="M7 2h10c0.55 0 1 0.45 1 1v3c0 0.55-0.45 1-1 1H8c-0.55 0-1-0.45-1-1V3c0-0.55 0.45-1 1-1Z" fill="currentColor" opacity="0.4"/>
        <path d="M8 6c-0.55 0-1 0.45-1 1v10c0 1.66 1.34 3 3 3h4c1.66 0 3-1.34 3-3V7c0-0.55-0.45-1-1-1H8Z" fill="url(#liquidGradient)"/>
        <path d="M10 10h4M10 13h4" stroke="currentColor" stroke-width="0.8" opacity="0.5"/>
      </svg>`,
      'comprimate': `<svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20" style="margin: 0 auto; display: block;">
        <rect x="3" y="3" width="18" height="18" rx="2.5" ry="2.5" fill="none" stroke="currentColor" stroke-width="1.2"/>
        <circle cx="8" cy="8" r="1.8" fill="currentColor"/>
        <circle cx="12" cy="8" r="1.8" fill="currentColor"/>
        <circle cx="16" cy="8" r="1.8" fill="currentColor"/>
        <circle cx="8" cy="12" r="1.8" fill="currentColor"/>
        <circle cx="12" cy="12" r="1.8" fill="currentColor"/>
        <circle cx="16" cy="12" r="1.8" fill="currentColor"/>
        <circle cx="8" cy="16" r="1.8" fill="currentColor"/>
        <circle cx="12" cy="16" r="1.8" fill="currentColor"/>
        <circle cx="16" cy="16" r="1.8" fill="currentColor"/>
      </svg>`,
      'capsule': `<svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20" style="margin: 0 auto; display: block;">
        <defs>
          <linearGradient id="capsuleGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" style="stop-color:currentColor;stop-opacity:0.6" />
            <stop offset="50%" style="stop-color:currentColor;stop-opacity:1" />
            <stop offset="100%" style="stop-color:currentColor;stop-opacity:0.6" />
          </linearGradient>
        </defs>
        <path d="M5 11c0-1.66 1.34-3 3-3h8c1.66 0 3 1.34 3 3s-1.34 3-3 3H8c-1.66 0-3-1.34-3-3Z" fill="url(#capsuleGradient)"/>
        <ellipse cx="8" cy="11" rx="1.5" ry="2.5" fill="currentColor" opacity="0.3"/>
      </svg>`,
      'plicuri': `<svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20" style="margin: 0 auto; display: block;">
        <g transform="translate(12, 12) rotate(-25) translate(-12, -12)">
          <rect x="4" y="7" width="16" height="10" rx="1" ry="1" fill="currentColor" opacity="0.8"/>
          <path d="M4 7l8 5 8-5" stroke="currentColor" stroke-width="1" fill="none" stroke-linecap="round"/>
        </g>
      </svg>`,
      'doze': `<svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20" style="margin: 0 auto; display: block;">
        <defs>
          <linearGradient id="spoonGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" style="stop-color:currentColor;stop-opacity:0.5" />
            <stop offset="100%" style="stop-color:currentColor;stop-opacity:1" />
          </linearGradient>
        </defs>
        <path d="M6 9c0-1.5 1.34-2.7 3-2.7 1.66 0 3 1.2 3 2.7s-1.34 2.7-3 2.7c-1.66 0-3-1.2-3-2.7Z" fill="url(#spoonGradient)"/>
        <path d="M9 12v7c0 0.55-0.45 1-1 1s-1-0.45-1-1v-7h2Z" fill="currentColor" opacity="0.6"/>
        <circle cx="9" cy="8.5" r="0.6" fill="white" opacity="0.4"/>
      </svg>`,
      'picaturi': `<svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20" style="margin: 0 auto; display: block;"><path d="M12 2s5 6.09 5 10a5 5 0 1 1-10 0c0-3.91 5-10 5-10Z" fill="currentColor" opacity="0.9"/></svg>`
    };
    const svg = svgs[unit] || `<svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20" style="margin: 0 auto; display: block;"><circle cx="7" cy="8" r="3"/><path d="M17 8c0-1.66-1.34-3-3-3-1.65 0-3 1.34-3 3 0 1.66 1.35 3 3 3 1.66 0 3-1.34 3-3zM10 12H5c-2.76 0-5 2.24-5 5v7h20v-7c0-2.76-2.24-5-5-5h-5z"/></svg>`;
    return this.sanitizer.bypassSecurityTrustHtml(svg);
  }
}
