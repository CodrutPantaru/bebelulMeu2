import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, DOCUMENT } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { signal, computed } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { StorageService } from '../../services/storage.service';
import { Child } from '../../models/child.model';
import { DiaperService } from '../../services/diaper.service';
import { ToastService } from '../../services/toast.service';
import { MeasurementService } from '../../services/measurement.service';
import { ModalService } from '../../services/modal.service';
import { PlatformConfigService } from '../../services/platform-config.service';
import { AffiliateService } from '../../services/affiliate.service';
import { Diaper, DiaperSize, DiaperBrand, DIAPER_SIZES, DIAPER_BRANDS, DiaperStatus } from '../../models/diaper.model';
import { buildAffiliateLink } from '../../config/affiliate.config';
import { Header } from '../header/header';
import { PageFooterComponent } from '../page-footer/page-footer.component';
import { ModalFooterComponent } from '../modal-footer/modal-footer.component';
import { ModalLayoutComponent } from '../shared/modal-layout/modal-layout.component';
import { SelectOnFocusDirective } from '../../directives/select-on-focus.directive';
import { NumberInputDirective } from '../../directives/number-input.directive';

@Component({
  selector: 'app-diapers',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TranslateModule, Header, PageFooterComponent, ModalLayoutComponent, SelectOnFocusDirective],
  templateUrl: './diapers.component.html',
  styleUrl: './diapers.component.css'
})
export class DiapersComponent implements OnInit {
  
  private storageService = inject(StorageService);
  private diaperService = inject(DiaperService);
  private measurementService = inject(MeasurementService);
  private router = inject(Router);
  modal = inject(ModalService);
  private translate = inject(TranslateService);
  private document = inject(DOCUMENT);
  private platformConfig = inject(PlatformConfigService);
  private affiliateService = inject(AffiliateService);
  // expose service to template for direct actions like assignChildrenToDiaper
  diaperServiceRef = this.diaperService;

  get isDarkMode(): boolean {
    return this.document.documentElement.classList.contains('dark');
  }

  ngOnInit() {
    const active = this.storageService.activeChildId();
    if (!active) {
      const children = this.storageService.children();
      if (children.length > 0) {
        this.storageService.setActiveChild(children[0].id);
      }
    }
  }

  children = computed(() => this.storageService.children());

  getAssignedChildren(diaper: Diaper): Child[] {
    const ids = diaper.usedBy || [];
    return ids.map(id => this.storageService.getChild(id)).filter((c): c is Child => !!c);
  }

  // Assignment modal state
  assignModalOpenId = signal<string | null>(null);
  assignSelection = signal<string[]>([]);
  assignModalOptions = signal<Child[]>([]);

  openAssignModal(diaper: Diaper) {
    // Show only unassigned children + children already assigned to THIS diaper
    const allDiapers = this.diaperService.allDiapers();
    const assignedToOtherDiapers = new Set<string>();
    
    allDiapers.forEach(d => {
      if (d.id !== diaper.id && d.usedBy) {
        d.usedBy.forEach(childId => assignedToOtherDiapers.add(childId));
      }
    });
    
    const availableChildren = this.children().filter(child => 
      !assignedToOtherDiapers.has(child.id)
    );
    
    this.assignModalOptions.set(availableChildren);
    this.assignSelection.set(diaper.usedBy ? [...diaper.usedBy] : []);
    this.assignModalOpenId.set(diaper.id);
  }

  cancelAssignModal() {
    this.assignModalOpenId.set(null);
    this.assignSelection.set([]);
    this.assignModalOptions.set([]);
  }

  toggleAssignChild(childId: string) {
    const sel = new Set(this.assignSelection());
    if (sel.has(childId)) sel.delete(childId); else sel.add(childId);
    this.assignSelection.set(Array.from(sel));
  }

  saveAssignModal() {
    const id = this.assignModalOpenId();
    if (!id) return;
    this.diaperService.assignChildrenToDiaper(id, this.assignSelection());
    this.cancelAssignModal();
  }

  getAssignableChildren() {
    const assigned = new Set(this.diaperService.allDiapers().flatMap((d: Diaper) => d.usedBy || []));
    return this.children().filter(c => !assigned.has(c.id));
  }

  onAssignChange(diaperId: string, selectedOptions: any) {
    const values = Array.from(selectedOptions).map((o: any) => o.value as string);
    this.diaperService.assignChildrenToDiaper(diaperId, values);
  }

  activeChild = computed(() => this.storageService.getActiveChild());
  // Scutecele sunt globale, nu depind de un copil anume
  diapers = this.diaperService.allDiapers;

  editingId = signal<string | null>(null);

  diaper_sizes = DIAPER_SIZES;
  diaper_brands = DIAPER_BRANDS;
  Infinity = Infinity;

  private getLatestWeightKg(): number | null {
    const child = this.activeChild();
    if (!child) return null;
    const weights = this.measurementService.getMeasurementsByType(child.id, 'weight')();
    if (!weights.length) return null;
    const sorted = [...weights].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return sorted[0].value;
  }

  private getChildAgeMonths(): number | null {
    const child = this.activeChild();
    if (!child) return null;
    const birth = new Date(child.birthDate);
    const now = new Date();
    const diffMonths = Math.floor((now.getTime() - birth.getTime()) / (1000 * 60 * 60 * 24 * 30));
    return diffMonths;
  }

  private recommendDailyUsage(ageMonths: number | null): number {
    if (ageMonths === null) return 7;
    if (ageMonths < 1) return 10; // 0-1 lună
    if (ageMonths < 3) return 8.5; // 1-3 luni
    if (ageMonths < 6) return 7; // 3-6 luni
    if (ageMonths < 12) return 5.5; // 6-12 luni
    if (ageMonths < 24) return 4.5; // 12-24 luni
    return 4; // 24+ luni
  }

  private recommendSizeByBrand(weightKg: number | null, brand: DiaperBrand): DiaperSize {
    // Brand-specific sizing ranges (by weight) using numeric equivalence tables
    const pampers = [
      { max: 2.5, size: 'newborn' as DiaperSize }, // 0 Micro
      { max: 5, size: 'newborn' as DiaperSize },   // 1
      { max: 8, size: 'small' as DiaperSize },     // 2
      { max: 10, size: 'medium' as DiaperSize },   // 3
      { max: 14, size: 'medium' as DiaperSize },   // 4
      { max: 16, size: 'large' as DiaperSize },    // 5
      { max: 18, size: 'large' as DiaperSize },    // 6
      { max: Infinity, size: 'xlarge' as DiaperSize } // 7+
    ];

    const huggies = [
      { max: 5, size: 'newborn' as DiaperSize }, // 1
      { max: 8, size: 'small' as DiaperSize },   // 2
      { max: 10, size: 'medium' as DiaperSize }, // 3
      { max: 14, size: 'medium' as DiaperSize }, // 4
      { max: 16, size: 'large' as DiaperSize },  // 5
      { max: 25, size: 'xlarge' as DiaperSize }, // 6
      { max: Infinity, size: 'xlarge' as DiaperSize }
    ];

    const general = [
      { max: 5, size: 'newborn' as DiaperSize },
      { max: 6, size: 'small' as DiaperSize },
      { max: 9, size: 'medium' as DiaperSize },
      { max: 18, size: 'large' as DiaperSize },
      { max: 25, size: 'xlarge' as DiaperSize },
      { max: Infinity, size: 'xlarge' as DiaperSize }
    ];

    const isPampersLike = brand === 'pampers' || brand === 'pampers-premium';
    const table = isPampersLike ? pampers : brand === 'huggies' ? huggies : general;
    const w = weightKg ?? 8; // fallback median
    const found = table.find(row => w <= row.max);
    return found ? found.size : 'medium';
  }

  private getNumericSizeByBrand(weightKg: number | null, brand: DiaperBrand): { number: string; range: string } {
    const w = weightKg ?? 8;
    if (brand === 'pampers' || brand === 'pampers-premium') {
      if (w < 2.5) return { number: '0', range: '<2.5 kg' };
      if (w <= 5) return { number: '1', range: '2-5 kg' };
      if (w <= 8) return { number: '2', range: '4-8 kg' };
      if (w <= 10) return { number: '3', range: '6-10 kg' };
      if (w <= 14) return { number: '4', range: '9-14 kg' };
      if (w <= 16) return { number: '5', range: '11-16 kg' };
      if (w <= 18) return { number: '6', range: '13-18 kg' };
      return { number: '7', range: '15+ kg' };
    }

    if (brand === 'huggies') {
      if (w <= 5) return { number: '1', range: '2-5 kg' };
      if (w <= 8) return { number: '2', range: '4-8 kg' };
      if (w <= 10) return { number: '3', range: '6-10 kg' };
      if (w <= 14) return { number: '4', range: '7-14 kg' };
      if (w <= 16) return { number: '5', range: '11-16 kg' };
      if (w <= 25) return { number: '6', range: '15-25 kg' };
      return { number: '6+', range: '25+ kg' };
    }

    // General / other brands
    if (w <= 5) return { number: '1', range: '2-5 kg' };
    if (w <= 6) return { number: '2', range: '3-6 kg' };
    if (w <= 9) return { number: '3', range: '4-9 kg' };
    if (w <= 18) return { number: '4', range: '7-18 kg' };
    if (w <= 25) return { number: '5', range: '11-25 kg' };
    return { number: '6', range: '15-30 kg' };
  }

  getRecommendations(brand: DiaperBrand = 'pampers') {
    const weightKg = this.getLatestWeightKg();
    const ageMonths = this.getChildAgeMonths();
    const daily = this.recommendDailyUsage(ageMonths);
    const size = this.recommendSizeByBrand(weightKg, brand);
    const numeric = this.getNumericSizeByBrand(weightKg, brand);
    return {
      weightKg,
      ageMonths,
      daily,
      size,
      sizeLabel: this.getSizeLabel(size),
      numericSize: numeric
    };
  }

  getAffiliateLink(diaper: Diaper): string {
    const brandLabel = this.getBrandLabel(diaper.brand, diaper.customBrand);
    const numeric = this.getNumericSizeByBrand(this.getLatestWeightKg(), diaper.brand).number;
    const baseTerm = this.platformConfig.hasAds ? 'diapers' : 'scutece';
    const query = `${baseTerm} ${brandLabel} ${numeric}`;
    const locale = this.affiliateService.getAffiliateLocale();
    return buildAffiliateLink(query, this.platformConfig.hasAds, locale);
  }

  form = signal({
    size: 'medium' as DiaperSize,
    brand: 'pampers' as DiaperBrand,
    otherBrand: '',
    stockCount: '',
    avgDailyUsage: '',
    price: '',
    notes: ''
  });

  isFormValid = computed(() => {
    const f = this.form();
    const stock = parseFloat(f.stockCount);
    const daily = parseFloat(f.avgDailyUsage);
    return stock > 0 && !isNaN(stock) && daily > 0 && !isNaN(daily);
  });

  sortedDiapers = computed(() => {
    const sorted = [...this.diapers()].sort((a, b) => {
      const daysA = this.diaperService.calculateDaysUntilRestock(a.stockCount, a.avgDailyUsage);
      const daysB = this.diaperService.calculateDaysUntilRestock(b.stockCount, b.avgDailyUsage);
      return daysA - daysB;
    });
    return sorted;
  });

  goBack(): void {
    this.router.navigate(['/'], { replaceUrl: true });
  }

  toggleForm(diaper?: Diaper): void {
    if (diaper) {
      this.editingId.set(diaper.id);
      this.form.set({
        size: diaper.size as DiaperSize,
        brand: diaper.brand as DiaperBrand,
        otherBrand: diaper.customBrand || '',
        stockCount: diaper.stockCount.toString(),
        avgDailyUsage: diaper.avgDailyUsage.toString(),
        price: diaper.price ? diaper.price.toString() : '',
        notes: diaper.notes || ''
      });
      this.modal.openAddDiaper();
    } else {
      this.editingId.set(null);
      this.resetForm();
      this.modal.toggleAddDiaper();
    }
  }

  resetForm(): void {
    const rec = this.getRecommendations('pampers');
    this.form.set({
      size: rec.size,
      brand: 'pampers' as DiaperBrand,
      otherBrand: '',
      stockCount: '',
      avgDailyUsage: rec.daily.toString(),
      price: '',
      notes: ''
    });
    this.editingId.set(null);
  }

  save(): void {
    const form = this.form();
    const stockCount = parseInt(form.stockCount);
    const avgDailyUsage = parseFloat(form.avgDailyUsage);
    const price = form.price ? parseFloat(form.price) : undefined;

    if (!form.stockCount || !form.avgDailyUsage || stockCount < 0 || avgDailyUsage <= 0) {
      this.modal.openError(this.translate.instant('modals.errors.title'), this.translate.instant('modals.errors.invalidValues'));
      return;
    }

    const editId = this.editingId();
    if (editId) {
      // Update
      this.diaperService.updateDiaper(editId, {
        size: form.size,
        brand: form.brand,
        customBrand: form.brand === 'other' ? form.otherBrand : undefined,
        stockCount,
        avgDailyUsage,
        price,
        notes: form.notes
      });
    } else {
      // Add new - scutecele sunt globale, nu depind de copil
      // Folosim un ID generic 'global' pentru scutecele generale
      const newDiaper = this.diaperService.addDiaper(
        'global',
        form.size,
        form.brand,
        stockCount,
        avgDailyUsage,
        form.notes || undefined,
        form.brand === 'other' ? form.otherBrand : undefined
      );
      // Update with price if provided
      if (price !== undefined) {
        this.diaperService.updateDiaper(newDiaper.id, { price });
      }
    }

    this.resetForm();
    this.modal.closeAddDiaper();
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
      this.diaperService.deleteDiaper(id);
      this.pendingDeleteId.set(null);
    }
  }

  decrementStock(id: string, amount: number = 1): void {
    const diaper = this.diapers().find(d => d.id === id);
    if (diaper) {
      const newCount = Math.max(0, diaper.stockCount - amount);
      this.diaperService.updateStock(id, newCount);
    }
  }

  incrementStock(id: string, amount: number = 1): void {
    const diaper = this.diapers().find(d => d.id === id);
    if (diaper) {
      const newCount = diaper.stockCount + amount;
      this.diaperService.updateStock(id, newCount);
    }
  }

  getDaysUntilRestock(stockCount: number, avgDailyUsage: number): number {
    return this.diaperService.calculateDaysUntilRestock(stockCount, avgDailyUsage);
  }

  getStatus(stockCount: number, avgDailyUsage: number): DiaperStatus {
    const days = this.getDaysUntilRestock(stockCount, avgDailyUsage);
    return this.diaperService.getStatus(days);
  }

  getRealDailyUsage(diaper: Diaper): string {
    const real = this.diaperService.getRealDailyUsage(diaper.id);
    if (real === null) {
      return this.translate.instant('diapers.usage.daily', { value: diaper.avgDailyUsage });
    }
    return this.translate.instant('diapers.usage.real', { value: real });
  }

  getStatusBadge(status: DiaperStatus): { bg: string; text: string; label: string } {
    switch (status) {
      case 'critical':
        return { bg: 'bg-red-100', text: 'text-red-700', label: this.translate.instant('diapers.statusBadge.critical') };
      case 'low':
        return { bg: 'bg-yellow-100', text: 'text-yellow-700', label: this.translate.instant('diapers.statusBadge.low') };
      case 'ok':
        return { bg: 'bg-green-100', text: 'text-green-700', label: this.translate.instant('diapers.statusBadge.ok') };
    }
  }

  getSizeLabel(size: string): string {
    const labelKey = DIAPER_SIZES.find(s => s.value === size)?.labelKey;
    return labelKey ? this.translate.instant(labelKey) : size;
  }

  getBrandLabel(brand: string, customBrand?: string): string {
    if (brand === 'other' && customBrand) {
      return customBrand;
    }
    const labelKey = DIAPER_BRANDS.find(b => b.value === brand)?.labelKey;
    return labelKey ? this.translate.instant(labelKey) : brand;
  }

  getNumericSizeLabel(brand: DiaperBrand): string {
    const weight = this.getLatestWeightKg();
    const numeric = this.getNumericSizeByBrand(weight, brand);
    return `${numeric.number}`;
  }

  // Get numeric size and range for a specific diaper (based on its stored size, not recommendation)
  getNumericForDiaper(diaper: Diaper): { number: string; range: string } {
    // Map DiaperSize to approximate numeric ranges per brand
    const size = diaper.size;
    const brand = diaper.brand;
    
    if (brand === 'pampers' || brand === 'pampers-premium') {
      switch (size) {
        case 'newborn': return { number: '0-1', range: '2-5 kg' };
        case 'small': return { number: '2', range: '4-8 kg' };
        case 'medium': return { number: '3-4', range: '6-14 kg' };
        case 'large': return { number: '5-6', range: '11-18 kg' };
        case 'xlarge': return { number: '7+', range: '15+ kg' };
      }
    }
    
    if (brand === 'huggies') {
      switch (size) {
        case 'newborn': return { number: '1', range: '2-5 kg' };
        case 'small': return { number: '2', range: '4-8 kg' };
        case 'medium': return { number: '3-4', range: '6-14 kg' };
        case 'large': return { number: '5', range: '11-16 kg' };
        case 'xlarge': return { number: '6+', range: '15-25 kg' };
      }
    }
    
    // General brands
    switch (size) {
      case 'newborn': return { number: '1', range: '2-5 kg' };
      case 'small': return { number: '2', range: '3-6 kg' };
      case 'medium': return { number: '3', range: '4-9 kg' };
      case 'large': return { number: '4', range: '7-18 kg' };
      case 'xlarge': return { number: '5-6', range: '11-30 kg' };
      default: return { number: '?', range: '?' };
    }
  }

  getEstimatedStock(diaper: Diaper): { estimated: number; daysPassed: number; consumed: number } {
    const lastRestock = new Date(diaper.lastRestockDate);
    const now = new Date();
    const daysPassed = Math.floor((now.getTime() - lastRestock.getTime()) / (1000 * 60 * 60 * 24));
    
    // Calculăm consumul real: diferența între stocul inițial și cel curent
    const realConsumed = (diaper.initialStock ?? diaper.stockCount) - diaper.stockCount;
    
    // Estimăm consumul bazat pe timp (pentru comparație)
    const estimatedConsumed = Math.round(daysPassed * diaper.avgDailyUsage * 10) / 10;
    
    // Folosim consumul real dacă avem initialStock, altfel estimarea
    const consumed = diaper.initialStock !== undefined ? realConsumed : estimatedConsumed;
    
    // Estimăm stocul real curent bazat pe ultimul stoc cunoscut minus consumul estimat
    const estimated = Math.max(0, Math.round((diaper.stockCount - estimatedConsumed) * 10) / 10);
    
    return { estimated, daysPassed, consumed };
  }

  applyEstimatedStock(id: string): void {
    const diaper = this.diapers().find(d => d.id === id);
    if (!diaper) return;
    const { estimated } = this.getEstimatedStock(diaper);
    this.diaperService.updateStock(id, Math.round(estimated));
  }

  getSuggestedDaily(brand: DiaperBrand): number {
    const rec = this.getRecommendations(brand);
    return rec.daily;
  }

  onFormChange(field: string, value: any): void {
    const current = this.form();
    this.form.set({ ...current, [field]: value });
  }
}
