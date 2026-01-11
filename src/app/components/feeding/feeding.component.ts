import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { BaseChartDirective } from 'ng2-charts';
import { Chart, ChartOptions, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, LineController } from 'chart.js';
import { StorageService } from '../../services/storage.service';
import { FeedingService } from '../../services/feeding.service';
import { MeasurementService } from '../../services/measurement.service';
import { ModalService } from '../../services/modal.service';
import { FeedingType, recommendedDailyIntake } from '../../models/feeding.model';
import { FormulaService } from '../../services/formula.service';
import { Header } from '../header/header';
import { PageFooterComponent } from '../page-footer/page-footer.component';
import { ModalLayoutComponent } from '../shared/modal-layout/modal-layout.component';
import { HistoryListComponent } from '../shared/history-list/history-list.component';
import { SelectOnFocusDirective } from '../../directives/select-on-focus.directive';
import { NumberInputDirective } from '../../directives/number-input.directive';

Chart.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, LineController);

@Component({
  selector: 'app-feeding',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, BaseChartDirective, Header, PageFooterComponent, ModalLayoutComponent, HistoryListComponent, SelectOnFocusDirective, NumberInputDirective],
  templateUrl: './feeding.component.html',
  styleUrl: './feeding.component.css'
})
export class FeedingComponent implements OnInit {
  fullScreenChartOpen = signal(false);
  private storage = inject(StorageService);
  private feedingService = inject(FeedingService);
  private measurementService = inject(MeasurementService);
  private formulaService = inject(FormulaService);
  private router = inject(Router);
  modal = inject(ModalService);
  protected readonly Math = Math;

  activeChild = computed(() => this.storage.getActiveChild());

  feedings = computed(() => {
    const child = this.activeChild();
    if (!child) return [];
    return this.feedingService.getFeedingsByChild(child.id)();
  });

  chartPeriod = signal<'weekly' | 'monthly' | 'yearly'>('weekly');

  form = signal({
    volumeMl: '',
    type: 'breastmilk' as FeedingType,
    portions: 3,
    pumpedVolume: 90,
    consumedVolume: '',
    time: new Date().toISOString().slice(0, 16),
    notes: '',
    formulaLotId: ''
  });

  formulaLots = computed(() => this.formulaService.allFormula());

  activeFormulaLot = computed(() => {
    const child = this.activeChild();
    if (!child) return null;
    return this.formulaLots().find(lot => (lot.usedBy || []).includes(child.id)) ?? null;
  });

  isFeedingFormValid = computed(() => {
    const child = this.activeChild();
    const volume = parseFloat(this.form().volumeMl);
    const pumped = parseFloat(String(this.form().pumpedVolume));
    const portions = Number(this.form().portions);
    const consumed = parseFloat(String(this.form().consumedVolume));
    const hasTime = this.form().time.trim().length > 0;

    // Validate date is not before birth or in future
    if (hasTime && child) {
      const rawDate = new Date(this.form().time);
      if (!isNaN(rawDate.getTime())) {
        const birthDate = new Date(child.birthDate);
        const today = new Date();
        today.setHours(23, 59, 59, 999);

        if (rawDate < birthDate || rawDate > today) {
          return false;
        }
      }
    }

    if (this.form().type === 'breastmilk') {
      return !isNaN(volume) && volume > 0 && hasTime;
    }

    if (this.form().type === 'pumped') {
      return !isNaN(pumped) && pumped > 0 && hasTime;
    }

    if (this.form().type === 'formula') {
      const lots = this.formulaLots();
      const needLot = lots.length > 0;
      const hasLot = !needLot || !!this.form().formulaLotId;
      const preparedVolume = portions > 0 ? portions * 30 : 0;
      const consumedVolume = isNaN(consumed) || consumed <= 0 ? preparedVolume : consumed;
      return portions > 0 && hasLot && hasTime && preparedVolume > 0 && consumedVolume > 0 && consumedVolume <= preparedVolume + 1e-6;
    }

    return false;
  });

  minDateTime = computed(() => {
    const child = this.activeChild();
    if (!child) return '';
    return child.birthDate + 'T00:00';
  });

  maxDateTime = computed(() => {
    const now = new Date();
    return now.toISOString().slice(0, 16);
  });

  get childAgeMonths(): number | null {
    const child = this.activeChild();
    if (!child) return null;
    const birth = new Date(child.birthDate);
    const now = new Date();
    return Math.floor((now.getTime() - birth.getTime()) / (1000 * 60 * 60 * 24 * 30));
  }

  dailyTarget = computed(() => recommendedDailyIntake(this.childAgeMonths, this.latestWeightKg));
  
  get latestWeightKg(): number | null {
    const child = this.activeChild();
    if (!child) return null;
    const weights = this.measurementService.getMeasurementsByType(child.id, 'weight')();
    if (!weights.length) return null;
    const sorted = [...weights].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    // Weight is stored in grams, convert to kg
    return sorted[0].value / 1000;
  }

  todayTotal = computed(() => {
    const child = this.activeChild();
    if (!child) return 0;
    const today = new Date().toISOString().split('T')[0];
    return this.feedingService.getDailyTotal(child.id, today);
  });

  weeklyTotals = computed(() => {
    const child = this.activeChild();
    if (!child) return [];
    const period = this.chartPeriod();
    
    if (period === 'weekly') {
      return this.feedingService.getTotalsForLastNDays(child.id, 7);
    } else if (period === 'monthly') {
      // Group by calendar month for last 12 months
      return this.getMonthlyTotals(child.id);
    } else {
      // Group by age in months for yearly view
      return this.getYearlyTotalsByAge(child.id);
    }
  });

  private getMonthlyTotals(childId: string): { date: string; total: number }[] {
    const feedings = this.feedingService.getFeedingsByChild(childId)();
    const monthlyMap = new Map<string, number>();

    // Get last 12 months
    const now = new Date();
    for (let i = 11; i >= 0; i--) {
      const month = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`;
      monthlyMap.set(key, 0);
    }

    // Aggregate feedings by month
    feedings.forEach(f => {
      const date = new Date(f.timestamp);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      if (monthlyMap.has(key)) {
        monthlyMap.set(key, (monthlyMap.get(key) || 0) + f.volumeMl);
      }
    });

    return Array.from(monthlyMap.entries()).map(([key, total]) => ({
      date: `${key}-15`, // middle of month for display
      total
    }));
  }

  private getYearlyTotalsByAge(childId: string): { date: string; total: number }[] {
    const child = this.activeChild();
    if (!child) return [];

    const feedings = this.feedingService.getFeedingsByChild(childId)();
    const birthDate = new Date(child.birthDate);
    const ageYearsMap = new Map<number, number>();

    // Calculate child's current age in years
    const now = new Date();
    const ageInMonths = Math.floor((now.getTime() - birthDate.getTime()) / (1000 * 60 * 60 * 24 * 30));
    const currentAgeYears = Math.floor(ageInMonths / 12);

    // Initialize all age years from 0 to current age (include partial year)
    for (let i = 0; i <= currentAgeYears; i++) {
      ageYearsMap.set(i, 0);
    }

    // Aggregate feedings by age in years
    feedings.forEach(f => {
      const feedingDate = new Date(f.timestamp);
      const ageMonths = Math.floor((feedingDate.getTime() - birthDate.getTime()) / (1000 * 60 * 60 * 24 * 30));
      const ageYears = Math.floor(ageMonths / 12);
      
      if (ageYears >= 0 && ageYears <= currentAgeYears) {
        ageYearsMap.set(ageYears, (ageYearsMap.get(ageYears) || 0) + f.volumeMl);
      }
    });

    return Array.from(ageYearsMap.entries()).map(([ageYears, total]) => ({
      date: `age-${ageYears}`, // special marker for age-based display
      total
    }));
  }

  chartLabels = computed(() => {
    const period = this.chartPeriod();
    const data = this.weeklyTotals();
    
    if (period === 'weekly') {
      return data.map(t => new Date(t.date).toLocaleDateString('ro-RO', { day: '2-digit', month: 'short' }));
    } else if (period === 'monthly') {
      return data.map(t => new Date(t.date).toLocaleDateString('ro-RO', { month: 'short', year: 'numeric' }));
    } else {
      // Yearly by age in years
      return data.map(t => {
        const ageYears = parseInt(t.date.replace('age-', ''));
        return ageYears === 0 ? 'An 1' : `An ${ageYears + 1}`;
      });
    }
  });
  chartData = computed(() => this.weeklyTotals().map(t => t.total));

  chartDatasets = computed(() => {
    const target = this.dailyTarget();
    return [
      {
        label: 'Consum zilnic (ml)',
        data: this.chartData(),
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.15)',
        borderWidth: 3,
        tension: 0.35,
        fill: true,
        pointRadius: 5,
        pointBackgroundColor: 'rgb(59, 130, 246)',
        pointBorderColor: '#fff',
        pointBorderWidth: 2
      },
      {
        label: 'Ținta recomandată',
        data: this.weeklyTotals().map(() => target),
        borderColor: 'rgba(16, 185, 129, 0.8)',
        borderDash: [6, 6],
        borderWidth: 2,
        fill: false,
        pointRadius: 0,
        tension: 0
      }
    ];
  });

  chartOptions: ChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: 'bottom',
        labels: { 
          color: '#475569', 
          font: { 
            size: window.innerWidth < 768 ? 11 : 11, 
            weight: 'bold' 
          },
          padding: window.innerWidth < 768 ? 8 : 10
        }
      },
      tooltip: {
        bodyFont: { size: window.innerWidth < 768 ? 13 : 12 },
        titleFont: { size: window.innerWidth < 768 ? 14 : 13, weight: 'bold' },
        padding: window.innerWidth < 768 ? 12 : 10
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: { 
          color: '#64748b', 
          font: { size: window.innerWidth < 768 ? 12 : 11 },
          padding: window.innerWidth < 768 ? 8 : 5
        },
        grid: { color: 'rgba(100, 116, 139, 0.12)' }
      },
      x: {
        ticks: { 
          color: '#64748b', 
          font: { size: window.innerWidth < 768 ? 11 : 11 },
          maxRotation: window.innerWidth < 768 ? 45 : 0,
          minRotation: window.innerWidth < 768 ? 45 : 0
        },
        grid: { color: 'rgba(100, 116, 139, 0.08)' }
      }
    }
  };

  ngOnInit(): void {
    const child = this.activeChild();
    if (!child) {
      this.router.navigate(['/'], { replaceUrl: true });
    }
  }

  openModal() {
    this.editingId.set(null);
    this.modal.openAddFeeding();
  }

  closeModal() {
    this.modal.closeAddFeeding();
    this.editingId.set(null);
  }

  startEdit(feed: any) {
    this.editingId.set(feed.id);
    
    // Populate form with existing data
    const timestamp = new Date(feed.timestamp).toISOString().slice(0, 16);
    
    if (feed.type === 'breastmilk') {
      this.form.set({
        volumeMl: String(feed.volumeMl),
        type: 'breastmilk',
        portions: 3,
        pumpedVolume: 90,
        consumedVolume: '',
        time: timestamp,
        notes: feed.notes || '',
        formulaLotId: ''
      });
    } else if (feed.type === 'pumped') {
      this.form.set({
        volumeMl: '',
        type: 'pumped',
        portions: 3,
        pumpedVolume: feed.volumeMl,
        consumedVolume: '',
        time: timestamp,
        notes: feed.notes || '',
        formulaLotId: ''
      });
    } else {
      const portions = feed.preparedPortions || Math.round(feed.volumeMl / 30);
      this.form.set({
        volumeMl: '',
        type: 'formula',
        portions: portions,
        pumpedVolume: 90,
        consumedVolume: String(feed.volumeMl),
        time: timestamp,
        notes: feed.notes || '',
        formulaLotId: feed.formulaLotId || ''
      });
    }
    
    this.modal.openAddFeeding();
  }

  toggleType(type: FeedingType) {
    this.form.update(f => {
      const next = { ...f, type };
      if (type === 'formula' && !next.formulaLotId) {
        const lot = this.activeFormulaLot();
        if (lot) next.formulaLotId = lot.id;
      }
      if (type === 'formula') {
        const prepared = (Number(next.portions) || 0) * 30;
        next.consumedVolume = next.consumedVolume || (prepared > 0 ? String(prepared) : '');
      }
      return next;
    });
  }

  updateForm(field: 'volumeMl' | 'time' | 'notes' | 'formulaLotId' | 'portions' | 'pumpedVolume' | 'consumedVolume', value: any) {
    const prev = this.form();
    this.form.update(f => ({ ...f, [field]: value }));

    // Auto-sync consumed volume with prepared when portions change (if user hasn't customized)
    if (field === 'portions') {
      const oldPrepared = (Number(prev.portions) || 0) * 30;
      const newPortions = Number(value) || 0;
      const newPrepared = newPortions * 30;
      const consumed = Number(prev.consumedVolume);
      const wasDefault = isNaN(consumed) || Math.abs(consumed - oldPrepared) < 0.5;
      if (wasDefault) {
        this.form.update(f => ({ ...f, consumedVolume: newPrepared > 0 ? String(newPrepared) : '' }));
      }
    }
  }

  typeButtonClass(type: FeedingType) {
    return `type-button ${this.form().type === type ? 'active' : ''}`;
  }

  resetForm() {
    this.form.set({
      volumeMl: '',
      type: 'breastmilk',
      portions: 3,
      pumpedVolume: 90,
      consumedVolume: '',
      time: new Date().toISOString().slice(0, 16),
      notes: '',
      formulaLotId: ''
    });
  }

  addFeeding() {
    const child = this.activeChild();
    if (!child) return;

    const form = this.form();
    const editingId = this.editingId();
    let volume = 0;
    let portions = 0;
    let preparedVolume = 0;

    if (form.type === 'breastmilk') {
      volume = Number(form.volumeMl);
      if (!volume || volume <= 0) return;
    } else if (form.type === 'pumped') {
      volume = Number(form.pumpedVolume);
      if (!volume || volume <= 0) return;
    } else {
      portions = Number(form.portions);
      if (!portions || portions <= 0) return;
      preparedVolume = portions * 30;
      const consumed = form.consumedVolume ? Number(form.consumedVolume) : preparedVolume;
      const safeConsumed = Math.max(0, Math.min(consumed, preparedVolume));
      if (!safeConsumed || safeConsumed <= 0) return;
      volume = safeConsumed;
    }

    const rawDate = form.time ? new Date(form.time) : new Date();
    const timestamp = isNaN(rawDate.getTime()) ? new Date() : rawDate;

    // Validate date is not before birth or in the future
    const birthDate = new Date(child.birthDate);
    const today = new Date();
    today.setHours(23, 59, 59, 999);

    if (timestamp < birthDate) {
      this.modal.openError('Eroare', `Hrănirea nu poate fi înaintea datei nașterii (${birthDate.toLocaleDateString('ro-RO', { day: '2-digit', month: 'long', year: 'numeric' })})`);
      return;
    }

    if (timestamp > today) {
      this.modal.openError('Eroare', 'Data hrănirii nu poate fi în viitor');
      return;
    }

    if (editingId) {
      // Update existing feeding
      this.feedingService.updateFeeding(editingId, {
        volumeMl: volume,
        preparedVolumeMl: preparedVolume || undefined,
        preparedPortions: portions || undefined,
        type: form.type,
        timestamp: timestamp.toISOString(),
        notes: form.notes?.trim(),
        formulaLotId: form.type === 'formula' && form.formulaLotId ? form.formulaLotId : undefined
      });
    } else {
      // Add new feeding
      this.feedingService.addFeeding({
        childId: child.id,
        volumeMl: volume,
        preparedVolumeMl: preparedVolume || undefined,
        preparedPortions: portions || undefined,
        type: form.type,
        timestamp: timestamp.toISOString(),
        notes: form.notes?.trim(),
        formulaLotId: form.type === 'formula' && form.formulaLotId ? form.formulaLotId : undefined
      });

      if (form.type === 'formula') {
        this.autoDecrementFormulaStock(portions, form.formulaLotId);
      }
    }

    this.resetForm();
    this.editingId.set(null);
    this.modal.closeAddFeeding();
  }

  private autoDecrementFormulaStock(portions: number, lotId?: string) {
    if (!portions || portions <= 0) return;
    if (lotId) {
      this.formulaService.consumePortionsFromLot(lotId, portions);
    } else {
      this.formulaService.consumePortions(portions);
    }
  }

  getRemainingPortions(lot: any): number {
    const totalPortions = lot.numberOfPackages && lot.packageGrams && lot.doseMl
      ? Math.floor((lot.numberOfPackages * lot.packageGrams) / lot.doseMl)
      : 0;
    return Math.max(0, totalPortions - (lot.consumedPortions || 0));
  }

  pendingDeleteId = signal<string | null>(null);
  editingId = signal<string | null>(null);

  confirmDelete(id: string) {
    this.pendingDeleteId.set(id);
  }

  cancelDelete() {
    this.pendingDeleteId.set(null);
  }

  doDelete() {
    const id = this.pendingDeleteId();
    if (id) {
      this.feedingService.deleteFeeding(id);
      this.pendingDeleteId.set(null);
    }
  }

  get deficitText(): string {
    const target = this.dailyTarget();
    const today = this.todayTotal();
    if (today >= target) return 'Ținta de azi este atinsă';
    const remaining = Math.max(target - today, 0);
    return `Mai lipsesc ${Math.round(remaining)} ml pentru ținta zilnică`;
  }

  toggleFullScreenChart(): void {
    this.fullScreenChartOpen.set(!this.fullScreenChartOpen());
  }

  setChartPeriod(period: 'weekly' | 'monthly' | 'yearly'): void {
    this.chartPeriod.set(period);
  }
}
