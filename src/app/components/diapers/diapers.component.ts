import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { signal, computed } from '@angular/core';
import { StorageService } from '../../services/storage.service';
import { DiaperService } from '../../services/diaper.service';
import { MeasurementService } from '../../services/measurement.service';
import { Diaper, DiaperSize, DiaperBrand, DIAPER_SIZES, DIAPER_BRANDS, DiaperStatus } from '../../models/diaper.model';
import { buildAffiliateLink } from '../../config/affiliate.config';
import { Header } from '../header/header';

@Component({
  selector: 'app-diapers',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, Header],
  templateUrl: './diapers.component.html',
  styleUrl: './diapers.component.css'
})
export class DiapersComponent implements OnInit {
  
  constructor(
    private storageService: StorageService,
    private diaperService: DiaperService,
    private measurementService: MeasurementService,
    private router: Router
  ) {}

  activeChild = computed(() => this.storageService.getActiveChild());
  diapers = computed(() => {
    const child = this.activeChild();
    if (!child) return [];
    return this.diaperService.getDiapersByChild(child.id)();
  });

  showForm = signal(false);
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
    // Brand-specific sizing ranges
    const pampers = [
      { max: 4, size: 'newborn' as DiaperSize },
      { max: 6, size: 'small' as DiaperSize },
      { max: 10, size: 'medium' as DiaperSize },
      { max: 14, size: 'large' as DiaperSize },
      { max: Infinity, size: 'xlarge' as DiaperSize }
    ];

    const huggies = [
      { max: 4, size: 'newborn' as DiaperSize },
      { max: 7, size: 'small' as DiaperSize },
      { max: 11, size: 'medium' as DiaperSize },
      { max: 16, size: 'large' as DiaperSize },
      { max: Infinity, size: 'xlarge' as DiaperSize }
    ];

    const general = [
      { max: 4, size: 'newborn' as DiaperSize },
      { max: 6.5, size: 'small' as DiaperSize },
      { max: 10, size: 'medium' as DiaperSize },
      { max: 14, size: 'large' as DiaperSize },
      { max: Infinity, size: 'xlarge' as DiaperSize }
    ];

    const table = brand === 'pampers' ? pampers : brand === 'huggies' ? huggies : general;
    const w = weightKg ?? 8; // fallback median
    const found = table.find(row => w <= row.max);
    return found ? found.size : 'medium';
  }

  getRecommendations(brand: DiaperBrand = 'pampers') {
    const weightKg = this.getLatestWeightKg();
    const ageMonths = this.getChildAgeMonths();
    const daily = this.recommendDailyUsage(ageMonths);
    const size = this.recommendSizeByBrand(weightKg, brand);
    return {
      weightKg,
      ageMonths,
      daily,
      size,
      sizeLabel: this.getSizeLabel(size)
    };
  }

  getAffiliateLink(diaper: Diaper): string {
    const sizeLabel = this.getSizeLabel(diaper.size);
    const brandLabel = this.getBrandLabel(diaper.brand);
    const query = `${brandLabel} scutece ${sizeLabel}`;
    return buildAffiliateLink(query);
  }

  form = signal({
    size: 'medium' as DiaperSize,
    brand: 'pampers' as DiaperBrand,
    stockCount: '',
    avgDailyUsage: '',
    notes: ''
  });

  sortedDiapers = computed(() => {
    const sorted = [...this.diapers()].sort((a, b) => {
      const daysA = this.diaperService.calculateDaysUntilRestock(a.stockCount, a.avgDailyUsage);
      const daysB = this.diaperService.calculateDaysUntilRestock(b.stockCount, b.avgDailyUsage);
      return daysA - daysB;
    });
    return sorted;
  });

  ngOnInit(): void {
    const child = this.storageService.getActiveChild();
    if (!child) {
      this.router.navigate(['/']);
    }
  }

  goBack(): void {
    this.router.navigate(['/']);
  }

  toggleForm(diaper?: Diaper): void {
    if (diaper) {
      this.editingId.set(diaper.id);
      this.form.set({
        size: diaper.size as DiaperSize,
        brand: diaper.brand as DiaperBrand,
        stockCount: diaper.stockCount.toString(),
        avgDailyUsage: diaper.avgDailyUsage.toString(),
        notes: diaper.notes || ''
      });
    } else {
      this.editingId.set(null);
      this.resetForm();
    }
    this.showForm.update(v => !v);
  }

  resetForm(): void {
    const rec = this.getRecommendations('pampers');
    this.form.set({
      size: rec.size,
      brand: 'pampers' as DiaperBrand,
      stockCount: '',
      avgDailyUsage: rec.daily.toString(),
      notes: ''
    });
    this.editingId.set(null);
  }

  save(): void {
    const child = this.activeChild();
    if (!child) return;

    const form = this.form();
    const stockCount = parseInt(form.stockCount);
    const avgDailyUsage = parseFloat(form.avgDailyUsage);

    if (!form.stockCount || !form.avgDailyUsage || stockCount < 0 || avgDailyUsage <= 0) {
      alert('Introduceți valori valide');
      return;
    }

    const editId = this.editingId();
    if (editId) {
      // Update
      this.diaperService.updateDiaper(editId, {
        size: form.size,
        brand: form.brand,
        stockCount,
        avgDailyUsage,
        notes: form.notes
      });
    } else {
      // Add new
      this.diaperService.addDiaper(
        child.id,
        form.size,
        form.brand,
        stockCount,
        avgDailyUsage,
        form.notes || undefined
      );
    }

    this.resetForm();
    this.showForm.set(false);
  }

  delete(id: string): void {
    if (confirm('Sigur doriți să ștergeți această înregistrare?')) {
      this.diaperService.deleteDiaper(id);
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

  getStatusBadge(status: DiaperStatus): { bg: string; text: string; label: string } {
    switch (status) {
      case 'critical':
        return { bg: 'bg-red-100', text: 'text-red-700', label: '⚠️ Urgent!' };
      case 'low':
        return { bg: 'bg-yellow-100', text: 'text-yellow-700', label: '📉 Mic' };
      case 'ok':
        return { bg: 'bg-green-100', text: 'text-green-700', label: '✓ OK' };
    }
  }

  getSizeLabel(size: string): string {
    return DIAPER_SIZES.find(s => s.value === size)?.label || size;
  }

  getBrandLabel(brand: string): string {
    return DIAPER_BRANDS.find(b => b.value === brand)?.label || brand;
  }

  getEstimatedStock(diaper: Diaper): { estimated: number; daysPassed: number; consumed: number } {
    const lastRestock = new Date(diaper.lastRestockDate);
    const now = new Date();
    const daysPassed = Math.floor((now.getTime() - lastRestock.getTime()) / (1000 * 60 * 60 * 24));
    const consumed = Math.round(daysPassed * diaper.avgDailyUsage * 10) / 10; // 1 decimal
    // Note: we don't know initial stock, so we show current - consumed from now
    const estimated = Math.max(0, diaper.stockCount - consumed);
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
