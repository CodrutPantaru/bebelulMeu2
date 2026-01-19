import { CommonModule, DOCUMENT } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FormulaService } from '../../services/formula.service';
import { FeedingService } from '../../services/feeding.service';
import { ModalService } from '../../services/modal.service';
import { StorageService } from '../../services/storage.service';
import { PlatformConfigService } from '../../services/platform-config.service';
import { AffiliateService } from '../../services/affiliate.service';
import { Child } from '../../models/child.model';
import { FormulaStock } from '../../models/formula.model';
import { Header } from '../header/header';
import { PageFooterComponent } from '../page-footer/page-footer.component';
import { ModalFooterComponent } from '../modal-footer/modal-footer.component';
import { ModalLayoutComponent } from '../shared/modal-layout/modal-layout.component';
import { buildAffiliateLink } from '../../config/affiliate.config';
import { SelectOnFocusDirective } from '../../directives/select-on-focus.directive';
import { NumberInputDirective } from '../../directives/number-input.directive';

@Component({
  selector: 'app-formula',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TranslateModule, Header, PageFooterComponent, ModalLayoutComponent, SelectOnFocusDirective],
  templateUrl: './formula.component.html',
  styleUrl: './formula.component.css'
})
export class FormulaComponent implements OnInit {
  private formulaService = inject(FormulaService);
  private feedingService = inject(FeedingService);
  private storageService = inject(StorageService);
  private translate = inject(TranslateService);
  private platformConfig = inject(PlatformConfigService);
  private affiliateService = inject(AffiliateService);
  modal = inject(ModalService);
  private document = inject(DOCUMENT);
  protected readonly Infinity = Infinity;
  readonly Math = Math;
  private readonly defaultMealsPerDay = 6;
  private readonly statusCritical = 3;
  private readonly statusLow = 7;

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

  formulas = computed(() => this.formulaService.allFormula());
  children = computed(() => this.storageService.children());

  editingId = signal<string | null>(null);
  deleteConfirmId = signal<string | null>(null);

  // Assignment modal state
  assignModalOpenId = signal<string | null>(null);
  assignSelection = signal<string[]>([]);
  assignModalOptions = signal<Child[]>([]);

  form = signal({
    brand: '',
    variant: '1',
    numberOfPackages: '1',
    packageOption: '400',
    otherGrams: '',
    doseMl: '5',
    stockCount: '',
    avgDailyUsage: '',
    notes: ''
  });

  isFormValid = computed(() => {
    const f = this.form();
    const dailyMeals = parseFloat(f.avgDailyUsage);
    const portionGrams = parseFloat(f.doseMl);
    const numPackages = parseInt(f.numberOfPackages) || 0;
    const hasValidPackage = f.packageOption !== 'other' || (f.otherGrams && parseFloat(f.otherGrams) > 0);
    return f.brand.trim().length > 0 && 
           dailyMeals > 0 && !isNaN(dailyMeals) &&
           portionGrams > 0 && !isNaN(portionGrams) &&
           numPackages > 0 &&
           hasValidPackage;
  });

  get calculatedPortions(): number {
    const packageGrams = this.getPackageGrams();
    const numPackages = parseInt(this.form().numberOfPackages) || 1;
    const portionGrams = this.getPortionGrams();
    if (!packageGrams || !portionGrams) return 0;
    return Math.floor((packageGrams * numPackages) / portionGrams);
  }

  private getPackageGrams(): number {
    const f = this.form();
    if (f.packageOption === '400') return 400;
    if (f.packageOption === '800') return 800;
    if (f.packageOption === 'other' && f.otherGrams) {
      return parseFloat(f.otherGrams) || 0;
    }
    return 0;
  }

  private getPortionGrams(): number {
    const f = this.form();
    const grams = parseFloat(f.doseMl);
    return Number.isFinite(grams) && grams > 0 ? grams : 0;
  }

  sortedFormulas = computed(() => {
    const list = [...this.formulas()];
    list.sort((a, b) => {
      const daysA = this.formulaService.calculateDaysUntilRestock(a.stockCount, a.avgDailyUsage);
      const daysB = this.formulaService.calculateDaysUntilRestock(b.stockCount, b.avgDailyUsage);
      return daysA - daysB;
    });
    return list;
  });

  openAssignModal(formula: FormulaStock) {
    const allFormulas = this.formulaService.allFormula();
    const assignedToOtherFormulas = new Set<string>();
    
    allFormulas.forEach(f => {
      if (f.id !== formula.id && f.usedBy) {
        f.usedBy.forEach(childId => assignedToOtherFormulas.add(childId));
      }
    });
    
    const availableChildren = this.children().filter(child => 
      !assignedToOtherFormulas.has(child.id)
    );
    
    this.assignModalOptions.set(availableChildren);
    this.assignSelection.set(formula.usedBy ? [...formula.usedBy] : []);
    this.assignModalOpenId.set(formula.id);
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
    this.formulaService.assignChildrenToFormula(id, this.assignSelection());
    this.cancelAssignModal();
  }

  toggleForm(item?: FormulaStock) {
    if (item) {
      // Edit mode - load existing item
      this.editingId.set(item.id);
      this.form.set({
        brand: item.brand,
        variant: item.variant || '1',
        numberOfPackages: (item.numberOfPackages || 1).toString(),
        packageOption: item.packageGrams ? item.packageGrams.toString() : '400',
        otherGrams: '',
        doseMl: item.doseMl.toString(),
        stockCount: item.stockCount.toString(),
        avgDailyUsage: item.avgDailyUsage.toString(),
        notes: item.notes || ''
      });
    } else {
      // Toggle add mode or close
      this.editingId.set(null);
      this.resetForm();
    }
    this.modal.toggleAddFormula();
  }

  resetForm() {
    this.form.set({
      brand: '',
      variant: '1',
      numberOfPackages: '1',
      packageOption: '400',
      otherGrams: '',
      doseMl: '5',
      stockCount: '',
      avgDailyUsage: this.defaultMealsPerDay.toString(),
      notes: ''
    });
  }

  updateForm(field: 'brand' | 'variant' | 'numberOfPackages' | 'packageOption' | 'otherGrams' | 'doseMl' | 'stockCount' | 'avgDailyUsage' | 'notes', value: string) {
    this.form.update(f => ({ ...f, [field]: value }));
  }

  private resolvePackageGrams(): number | undefined {
    const option = this.form().packageOption;
    if (option === 'other') {
      const val = Number(this.form().otherGrams);
      return Number.isFinite(val) && val > 0 ? val : undefined;
    }
    const num = Number(option);
    return Number.isFinite(num) && num > 0 ? num : undefined;
  }

  save() {
    const payload = {
      brand: this.form().brand || this.translate.instant('formula.defaultName'),
      variant: this.form().variant || undefined,
      numberOfPackages: Number(this.form().numberOfPackages) || 1,
      packageGrams: this.resolvePackageGrams(),
      doseMl: Number(this.form().doseMl) || 150,
      stockCount: Number(this.form().stockCount) || 0,
      avgDailyUsage: Number(this.form().avgDailyUsage) || 0,
      notes: this.form().notes || '',
      lastRestockDate: new Date().toISOString()
    };

    if (this.editingId()) {
      const { brand, variant, doseMl, stockCount, avgDailyUsage, notes, lastRestockDate, numberOfPackages } = payload;
      this.formulaService.updateFormula(this.editingId()!, { brand, variant, doseMl, stockCount, avgDailyUsage, notes, lastRestockDate, numberOfPackages });
    } else {
      this.formulaService.addFormula(payload);
    }
    this.editingId.set(null);
    this.resetForm();
    this.modal.toggleAddFormula();
  }

  showDeleteConfirm(id: string) {
    this.deleteConfirmId.set(id);
  }

  cancelDelete() {
    this.deleteConfirmId.set(null);
  }

  confirmDelete() {
    const id = this.deleteConfirmId();
    if (id) {
      this.formulaService.deleteFormula(id);
      this.deleteConfirmId.set(null);
    }
  }

  delete(id: string) {
    this.formulaService.deleteFormula(id);
  }

  daysUntilRestock(item: FormulaStock) {
    return this.formulaService.calculateDaysUntilRestock(item.stockCount, item.avgDailyUsage);
  }

  getStatus(item: FormulaStock): 'critical' | 'low' | 'ok' | 'unknown' {
    const avgDaily = this.getCalculatedAvgDailyUsage(item.id);
    const hasPackageInfo = (item.packageGrams || 0) > 0 && (item.doseMl || 0) > 0;
    if (!hasPackageInfo) return 'unknown';
    if (!avgDaily || avgDaily <= 0) return 'unknown';
    
    // Calculate remaining portions
    const totalPortions = Math.floor(((item.numberOfPackages || 1) * (item.packageGrams || 0)) / (item.doseMl || 1));
    const remainingPortions = Math.max(0, totalPortions - (item.consumedPortions || 0));
    
    if (remainingPortions <= 0) return 'critical';
    
    const days = this.getCalculatedDaysUntilRestock(item);
    if (days <= this.statusCritical) return 'critical';
    if (days <= this.statusLow) return 'low';
    return 'ok';
  }

  getFormulaStatus(item: FormulaStock): 'critical' | 'low' | 'ok' {
    const status = this.getStatus(item);
    return status === 'unknown' ? 'ok' : status;
  }

  isHalfBoxOrLess(item: FormulaStock): boolean {
    const perBoxPortions = Math.floor((item.packageGrams || 0) / (item.doseMl || 1));
    const totalPortions = Math.floor(((item.numberOfPackages || 1) * (item.packageGrams || 0)) / (item.doseMl || 1));
    const remainingPortions = Math.max(0, totalPortions - (item.consumedPortions || 0));
    if (perBoxPortions <= 0) return false;
    return remainingPortions <= Math.ceil(perBoxPortions / 2);
  }

  getStatusBadge(item: FormulaStock): { bg: string; text: string; label: string } {
    const status = this.getStatus(item);
    if (status === 'critical') return { bg: 'bg-red-100', text: 'text-red-700', label: this.translate.instant('formula.status.critical') };
    if (status === 'low') return { bg: 'bg-yellow-100', text: 'text-yellow-700', label: this.translate.instant('formula.status.low') };
    if (status === 'unknown') return { bg: 'bg-slate-100', text: 'text-slate-600', label: this.translate.instant('formula.status.unknown') };
    return { bg: 'bg-green-100', text: 'text-green-700', label: this.translate.instant('formula.status.ok') };
  }

  decrementStock(id: string, amount: number = 1) {
    const item = this.formulas().find(f => f.id === id);
    if (!item) return;
    const newCount = Math.max(0, item.stockCount - amount);
    this.formulaService.updateFormula(id, { stockCount: newCount });
  }

  incrementStock(id: string, amount: number = 1) {
    const item = this.formulas().find(f => f.id === id);
    if (!item) return;
    const newCount = item.stockCount + amount;
    this.formulaService.updateFormula(id, { stockCount: newCount });
  }

  getAffiliateLink(item: FormulaStock) {
    const brand = item.brand || this.translate.instant('formula.searchBrandFallback');
    const variant = item.variant || '1';
    const query = this.translate.instant('formula.searchQuery', { brand }) + ' stage ' + variant;
    const locale = this.affiliateService.getAffiliateLocale();
    return buildAffiliateLink(query, this.platformConfig.hasAds, locale);
  }

  addPackage(id: string) {
    const item = this.formulas().find(f => f.id === id);
    if (!item) return;
    const newPackageCount = (item.numberOfPackages || 1) + 1;
    this.formulaService.updateFormula(id, { numberOfPackages: newPackageCount });
  }

  getCalculatedAvgDailyUsage(formulaLotId: string): number {
    return this.formulaService.calculateAveragePortionsPerDayFromFeedings(this.feedingService, formulaLotId);
  }

  getCalculatedDaysUntilRestock(item: FormulaStock): number {
    const hasPackageInfo = (item.packageGrams || 0) > 0 && (item.doseMl || 0) > 0;
    if (!hasPackageInfo) return Infinity;
    const avgDaily = this.getCalculatedAvgDailyUsage(item.id);
    const totalPortions = Math.floor(((item.numberOfPackages || 1) * (item.packageGrams || 0)) / (item.doseMl || 1));
    const remainingPortions = Math.max(0, totalPortions - (item.consumedPortions || 0));
    if (!avgDaily || avgDaily <= 0) return Infinity;
    return Math.ceil(remainingPortions / avgDaily);
  }
}
