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

Chart.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, LineController);

@Component({
  selector: 'app-feeding',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, BaseChartDirective, Header, PageFooterComponent, ModalLayoutComponent],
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

  form = signal({
    volumeMl: '',
    type: 'breastmilk' as FeedingType,
    portions: 3,
    pumpedVolume: 90,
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
    const volume = parseFloat(this.form().volumeMl);
    const pumped = parseFloat(String(this.form().pumpedVolume));
    const portions = Number(this.form().portions);
    const hasTime = this.form().time.trim().length > 0;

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
      return portions > 0 && hasLot && hasTime;
    }

    return false;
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
    return sorted[0].value;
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
    return this.feedingService.getTotalsForLastNDays(child.id, 7);
  });

  chartLabels = computed(() => this.weeklyTotals().map(t => new Date(t.date).toLocaleDateString('ro-RO', { day: '2-digit', month: 'short' })));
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
    plugins: {
      legend: {
        display: true,
        labels: { color: '#475569', font: { size: 11, weight: 'bold' } }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: { color: '#64748b', font: { size: 11 } },
        grid: { color: 'rgba(100, 116, 139, 0.12)' }
      },
      x: {
        ticks: { color: '#64748b', font: { size: 11 } },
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
    this.modal.openAddFeeding();
  }

  closeModal() {
    this.modal.closeAddFeeding();
  }

  toggleType(type: FeedingType) {
    this.form.update(f => {
      const next = { ...f, type };
      if (type === 'formula' && !next.formulaLotId) {
        const lot = this.activeFormulaLot();
        if (lot) next.formulaLotId = lot.id;
      }
      return next;
    });
  }

  updateForm(field: 'volumeMl' | 'time' | 'notes' | 'formulaLotId' | 'portions' | 'pumpedVolume', value: any) {
    this.form.update(f => ({ ...f, [field]: value }));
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
      time: new Date().toISOString().slice(0, 16),
      notes: '',
      formulaLotId: ''
    });
  }

  addFeeding() {
    const child = this.activeChild();
    if (!child) return;

    const form = this.form();
    let volume = 0;
    let portions = 0;

    if (form.type === 'breastmilk') {
      volume = Number(form.volumeMl);
      if (!volume || volume <= 0) return;
    } else if (form.type === 'pumped') {
      volume = Number(form.pumpedVolume);
      if (!volume || volume <= 0) return;
    } else {
      portions = Number(form.portions);
      if (!portions || portions <= 0) return;
      volume = portions * 30;
    }

    const rawDate = form.time ? new Date(form.time) : new Date();
    const timestamp = isNaN(rawDate.getTime()) ? new Date() : rawDate;

    this.feedingService.addFeeding({
      childId: child.id,
      volumeMl: volume,
      type: form.type,
      timestamp: timestamp.toISOString(),
      notes: form.notes?.trim(),
      formulaLotId: form.type === 'formula' && form.formulaLotId ? form.formulaLotId : undefined
    });

    if (form.type === 'formula') {
      this.autoDecrementFormulaStock(portions, form.formulaLotId);
    }

    this.resetForm();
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
}
