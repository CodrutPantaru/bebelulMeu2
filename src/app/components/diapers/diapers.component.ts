import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { signal, computed } from '@angular/core';
import { StorageService } from '../../services/storage.service';
import { DiaperService } from '../../services/diaper.service';
import { Diaper, DiaperSize, DiaperBrand, DIAPER_SIZES, DIAPER_BRANDS, DiaperStatus } from '../../models/diaper.model';
import { buildAffiliateLink } from '../../config/affiliate.config';

@Component({
  selector: 'app-diapers',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './diapers.component.html',
  styleUrl: './diapers.component.css'
})
export class DiapersComponent implements OnInit {
  
  constructor(
    private storageService: StorageService,
    private diaperService: DiaperService,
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
    this.form.set({
      size: 'medium' as DiaperSize,
      brand: 'pampers' as DiaperBrand,
      stockCount: '',
      avgDailyUsage: '',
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

  onFormChange(field: string, value: any): void {
    const current = this.form();
    this.form.set({ ...current, [field]: value });
  }
}
