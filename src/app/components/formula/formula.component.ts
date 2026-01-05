import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { FormulaService } from '../../services/formula.service';
import { ModalService } from '../../services/modal.service';
import { FormulaStock } from '../../models/formula.model';
import { Header } from '../header/header';
import { PageFooterComponent } from '../page-footer/page-footer.component';
import { ModalFooterComponent } from '../modal-footer/modal-footer.component';
import { ModalLayoutComponent } from '../shared/modal-layout/modal-layout.component';
import { buildAffiliateLink } from '../../config/affiliate.config';

@Component({
  selector: 'app-formula',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, Header, PageFooterComponent, ModalLayoutComponent],
  templateUrl: './formula.component.html',
  styleUrl: './formula.component.css'
})
export class FormulaComponent implements OnInit {
  private formulaService = inject(FormulaService);
  modal = inject(ModalService);
  protected readonly Infinity = Infinity;
  readonly Math = Math;
  private readonly defaultMealsPerDay = 6;
  private readonly statusCritical = 3;
  private readonly statusLow = 7;

  formulas = computed(() => this.formulaService.allFormula());

  editingId = signal<string | null>(null);

  form = signal({
    brand: '',
    variant: '1',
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
    const hasValidPackage = f.packageOption !== 'other' || (f.otherGrams && parseFloat(f.otherGrams) > 0);
    return f.brand.trim().length > 0 && 
           dailyMeals > 0 && !isNaN(dailyMeals) &&
           portionGrams > 0 && !isNaN(portionGrams) &&
           hasValidPackage;
  });

  get calculatedPortions(): number {
    const packageGrams = this.getPackageGrams();
    const portionGrams = this.getPortionGrams();
    if (!packageGrams || !portionGrams) return 0;
    return Math.floor(packageGrams / portionGrams);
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

  ngOnInit(): void {}

  toggleForm(item?: FormulaStock) {
    if (item) {
      // Edit mode - load existing item
      this.editingId.set(item.id);
      this.form.set({
        brand: item.brand,
        variant: item.variant || '1',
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
      packageOption: '400',
      otherGrams: '',
      doseMl: '5',
      stockCount: '',
      avgDailyUsage: this.defaultMealsPerDay.toString(),
      notes: ''
    });
  }

  updateForm(field: 'brand' | 'variant' | 'packageOption' | 'otherGrams' | 'doseMl' | 'stockCount' | 'avgDailyUsage' | 'notes', value: string) {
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
      brand: this.form().brand || 'Formula',
      variant: this.form().variant || undefined,
      packageGrams: this.resolvePackageGrams(),
      doseMl: Number(this.form().doseMl) || 150,
      stockCount: Number(this.form().stockCount) || 0,
      avgDailyUsage: Number(this.form().avgDailyUsage) || 0,
      notes: this.form().notes || '',
      lastRestockDate: new Date().toISOString()
    };

    if (this.editingId()) {
      const { brand, doseMl, stockCount, avgDailyUsage, notes, lastRestockDate } = payload;
      this.formulaService.updateFormula(this.editingId()!, { brand, doseMl, stockCount, avgDailyUsage, notes, lastRestockDate });
    } else {
      this.formulaService.addFormula(payload);
    }
    this.editingId.set(null);
    this.resetForm();
    this.modal.toggleAddFormula();
  }

  delete(id: string) {
    this.formulaService.deleteFormula(id);
  }

  daysUntilRestock(item: FormulaStock) {
    return this.formulaService.calculateDaysUntilRestock(item.stockCount, item.avgDailyUsage);
  }

  getStatus(item: FormulaStock): 'critical' | 'low' | 'ok' | 'unknown' {
    if (!item.avgDailyUsage || item.avgDailyUsage <= 0) return 'unknown';
    if (!item.stockCount || item.stockCount <= 0) return 'critical';
    const days = this.daysUntilRestock(item);
    if (days <= this.statusCritical) return 'critical';
    if (days <= this.statusLow) return 'low';
    return 'ok';
  }

  getStatusBadge(item: FormulaStock): { bg: string; text: string; label: string } {
    const status = this.getStatus(item);
    if (status === 'critical') return { bg: 'bg-red-100', text: 'text-red-700', label: '⚠️ Urgent' };
    if (status === 'low') return { bg: 'bg-yellow-100', text: 'text-yellow-700', label: '📉 Mic' };
    if (status === 'unknown') return { bg: 'bg-slate-100', text: 'text-slate-600', label: 'ℹ️ Setează mese/zi' };
    return { bg: 'bg-green-100', text: 'text-green-700', label: '✓ OK' };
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
    const query = `lapte praf ${item.brand || 'bebelus'}`;
    return buildAffiliateLink(query);
  }
}
