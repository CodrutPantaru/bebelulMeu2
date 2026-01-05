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
    time: new Date().toISOString().slice(0, 16),
    notes: '',
    formulaLotId: ''
  });

  formulaLots = computed(() => this.formulaService.allFormula());

  isFeedingFormValid = computed(() => {
    const volume = parseFloat(this.form().volumeMl);
    const hasBasics = !isNaN(volume) && volume > 0 && this.form().time.trim().length > 0;
    const isFormulaType = this.form().type === 'formula' || this.form().type === 'mixed';
    const lots = this.formulaLots();
    const needLot = isFormulaType && lots.length > 0;
    const hasLot = !needLot || !!this.form().formulaLotId;
    return hasBasics && hasLot;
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
    this.form.update(f => ({ ...f, type }));
  }

  updateForm(field: 'volumeMl' | 'time' | 'notes' | 'formulaLotId', value: any) {
    this.form.update(f => ({ ...f, [field]: value }));
  }

  typeButtonClass(type: FeedingType) {
    return `type-button ${this.form().type === type ? 'active' : ''}`;
  }

  resetForm() {
    this.form.set({
      volumeMl: '',
      type: 'breastmilk',
      time: new Date().toISOString().slice(0, 16),
      notes: '',
      formulaLotId: ''
    });
  }

  addFeeding() {
    const child = this.activeChild();
    if (!child) return;

    const volume = Number(this.form().volumeMl);
    if (!volume || volume <= 0) return;

    const rawDate = this.form().time ? new Date(this.form().time) : new Date();
    const timestamp = isNaN(rawDate.getTime()) ? new Date() : rawDate;

    this.feedingService.addFeeding({
      childId: child.id,
      volumeMl: volume,
      type: this.form().type,
      timestamp: timestamp.toISOString(),
      notes: this.form().notes?.trim()
    });

    this.autoDecrementFormulaStock(volume, this.form().type, this.form().formulaLotId);

    this.resetForm();
    this.modal.closeAddFeeding();
  }

  private autoDecrementFormulaStock(volumeMl: number, type: FeedingType, lotId?: string) {
    const usesFormula = type === 'formula' || type === 'mixed';
    if (!usesFormula) return;
    // Assume 1 măsură ~ 30 ml; mixed considerăm 50% formulă
    const ratio = type === 'mixed' ? 0.5 : 1;
    const estimatedScoops = Math.max(1, Math.ceil((volumeMl * ratio) / 30));
    if (lotId) {
      this.formulaService.consumePortionsFromLot(lotId, estimatedScoops);
    } else {
      this.formulaService.consumePortions(estimatedScoops);
    }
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
