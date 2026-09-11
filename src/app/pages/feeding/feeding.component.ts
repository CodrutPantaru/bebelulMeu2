import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal, ViewChildren, QueryList, HostListener, AfterViewInit, OnDestroy, DOCUMENT } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { BaseChartDirective } from 'ng2-charts';
import { Chart, ChartOptions, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, LineController } from 'chart.js';
import zoomPlugin from 'chartjs-plugin-zoom';
import { StorageService } from '../../services/storage.service';
import { FeedingService } from '../../services/feeding.service';
import { MeasurementService } from '../../services/measurement.service';
import { ModalService } from '../../services/modal.service';
import { FeedingType, recommendedDailyIntake } from '../../models/feeding.model';
import { FormulaService } from '../../services/formula.service';
import { Header } from '../../components/header/header';

import { PageFooterComponent } from '../../components/page-footer/page-footer.component';
import { ModalLayoutComponent } from '../../components/shared/modal-layout/modal-layout.component';
import { SelectOnFocusDirective } from '../../directives/select-on-focus.directive';
import { NumberInputDirective } from '../../directives/number-input.directive';
import { HistoryListComponent } from '../../components/shared/history-list/history-list.component';
import { AnalyticsService } from '../../services/analytics.service';

Chart.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, LineController, zoomPlugin);

@Component({
  selector: 'app-feeding',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TranslateModule, BaseChartDirective, Header, PageFooterComponent, ModalLayoutComponent, HistoryListComponent, NumberInputDirective],
  templateUrl: './feeding.component.html',
  styleUrl: './feeding.component.css'
})
export class FeedingComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChildren(BaseChartDirective) charts?: QueryList<BaseChartDirective>;
  
  private storage = inject(StorageService);
  private feedingService = inject(FeedingService);
  translate = inject(TranslateService);
  private measurementService = inject(MeasurementService);
  private formulaService = inject(FormulaService);
  private router = inject(Router);
  modal = inject(ModalService);
  private document = inject(DOCUMENT);
  private analytics = inject(AnalyticsService);
  protected readonly Math = Math;

  get isDarkMode(): boolean {
    return this.document.documentElement.classList.contains('dark');
  }

  activeChild = computed(() => this.storage.getActiveChild());

  feedings = computed(() => {
    const child = this.activeChild();
    if (!child) return [];
    return this.feedingService.getFeedingsByChild(child.id)();
  });

  form = signal<{
    volumeMl: string;
    type: FeedingType;
    portions: number;
    pumpedVolume: number;
    consumedVolume: string;
    time: string;
    notes: string;
    formulaLotId: string;
  }>({
    volumeMl: '',
    type: 'breastmilk' as FeedingType,
    portions: 3,
    pumpedVolume: 90,
    consumedVolume: '',
    time: this.getLocalIsoMinute(),
    notes: '',
    formulaLotId: ''
  });

  formulaLots = computed(() => this.formulaService.allFormula());

  activeFormulaLot = computed(() => {
    const child = this.activeChild();
    if (!child) return null;
    return this.formulaLots().find(lot => (lot.usedBy || []).includes(child.id)) ?? null;
  });

  isFutureDate = computed(() => {
    const hasTime = this.form().time.trim().length > 0;
    if (!hasTime) return false;
    
    const rawDate = new Date(this.form().time);
    if (isNaN(rawDate.getTime())) return false;
    
    const now = new Date();
    return rawDate > now;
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
      const preparedVolume = portions > 0 ? portions * 30 : 0;
      const consumedVolume = isNaN(consumed) || consumed <= 0 ? preparedVolume : consumed;
      return portions > 0 && hasTime && preparedVolume > 0 && consumedVolume > 0 && consumedVolume <= preparedVolume + 1e-6;
    }

    return false;
  });

  minDateTime = computed(() => {
    const child = this.activeChild();
    if (!child) return '';
    return child.birthDate + 'T00:00';
  });

  get childAgeMonths(): number | null {
    const child = this.activeChild();
    if (!child) return null;
    const birth = new Date(child.birthDate);
    const now = new Date();
    return Math.floor((now.getTime() - birth.getTime()) / (1000 * 60 * 60 * 24 * 30));
  }

  dailyTarget = computed(() => recommendedDailyIntake(this.childAgeMonths, this.latestWeightKg));
  
  isWeightEstimated = computed(() => this.latestWeightKg === null);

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
  allFeedingSummary = computed(() => {
    const child = this.activeChild();
    if (!child) return [];
    
    const birthDate = new Date(child.birthDate);
    birthDate.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const future = new Date(today);
    future.setDate(future.getDate() + 30); // 30 days projection
    
    const feedings = this.feedingService.getFeedingsByChild(child.id)();
    const summary: { date: string; total: number }[] = [];
    
    // Generate all dates from birth to future (today + 30 days)
    for (let d = new Date(birthDate); d <= future; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0];
      const dayFeedings = feedings.filter(f => {
        const feedDate = new Date(f.timestamp).toISOString().split('T')[0];
        return feedDate === dateStr;
      });
      const total = dayFeedings.reduce((sum, f) => sum + f.volumeMl, 0);
      
      summary.push({
        date: dateStr,
        total
      });
    }
    
    return summary;
  });

  chartLabels = computed(() => {
    const data = this.allFeedingSummary();
    return data.map(day => {
      const date = new Date(day.date);
      return date.toLocaleDateString(this.translate.currentLang || 'ro-RO', { 
        month: 'short', 
        day: '2-digit' 
      });
    });
  });

  chartData = computed(() => this.allFeedingSummary().map((t: { date: string; total: number }) => t.total));

  chartDatasets = computed(() => {
    const summary = this.allFeedingSummary();
    const target = this.dailyTarget();
    const isDark = this.isDarkMode;
    
    // Calculate min and max reference lines based on age
    const minTarget = Math.round(target * 0.8);
    const maxTarget = Math.round(target * 1.2);
    
    // Calculate average feeding (without future days for trend calculation)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const historicalData = summary.filter(s => new Date(s.date) <= today);
    const avgFeeding = historicalData.length > 0 
      ? historicalData.reduce((sum, day) => sum + day.total, 0) / historicalData.length
      : target;
    
    // Create projection for future days
    const projectionStartIdx = historicalData.length;
    const projectionData = summary.map((_, idx) => {
      if (idx < projectionStartIdx) return null;
      return avgFeeding;
    });
    
    // Dark mode colors
    const primaryColor = isDark ? 'rgb(56, 189, 248)' : 'rgb(59, 130, 246)';
    const primaryBg = isDark ? 'rgba(56, 189, 248, 0.15)' : 'rgba(59, 130, 246, 0.15)';
    const primaryPoint = isDark ? 'rgb(56, 189, 248)' : 'rgb(59, 130, 246)';
    const targetColor = isDark ? 'rgba(16, 185, 129, 0.9)' : 'rgba(16, 185, 129, 0.8)';
    const maxColor = isDark ? 'rgba(34, 197, 94, 0.8)' : 'rgba(34, 197, 94, 0.8)';
    const minColor = isDark ? 'rgba(239, 68, 68, 0.8)' : 'rgba(239, 68, 68, 0.8)';
    const projectionColor = isDark ? 'rgba(168, 85, 247, 0.8)' : 'rgba(168, 85, 247, 0.8)';
    const pointBorder = isDark ? '#0f172a' : '#fff';
    
    return [
      {
        label: this.translate.instant('feeding.chart.datasets.consumption'),
        data: summary.map(day => day.total),
        borderColor: primaryColor,
        backgroundColor: primaryBg,
        borderWidth: 3,
        fill: true,
        tension: 0.4,
        pointRadius: 0,
        pointHoverRadius: 6,
      },
      {
        label: this.translate.instant('feeding.chart.datasets.recommendedTarget'),
        data: summary.map(() => target),
        borderColor: targetColor,
        borderDash: [6, 6],
        borderWidth: 2,
        fill: false,
        pointRadius: 0,
        tension: 0
      },
      {
        label: this.translate.instant('feeding.chart.datasets.interval'),
        data: summary.map(() => maxTarget),
        borderColor: maxColor,
        borderDash: [3, 3],
        borderWidth: 2,
        fill: false,
        pointRadius: 0,
        type: 'line'
      },
      {
        label: this.translate.instant('feeding.chart.datasets.minimum'),
        data: summary.map(() => minTarget),
        borderColor: minColor,
        borderDash: [3, 3],
        borderWidth: 2,
        fill: false,
        pointRadius: 0,
        type: 'line'
      },
      {
        label: this.translate.instant('feeding.chart.datasets.projection'),
        data: projectionData,
        borderColor: projectionColor,
        borderDash: [3, 3],
        borderWidth: 2,
        fill: false,
        tension: 0.4,
        pointRadius: 0,
        type: 'line'
      }
    ] as any;
  });

  get chartOptions(): ChartOptions {
    const isDark = this.isDarkMode;
    const textColor = isDark ? '#cbd5e1' : '#475569';
    const tickColor = isDark ? '#94a3b8' : '#64748b';
    const gridColor = isDark ? 'rgba(148, 163, 184, 0.1)' : 'rgba(100, 116, 139, 0.12)';
    
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          position: 'bottom',
          labels: { 
            color: textColor, 
            font: { 
              size: window.innerWidth < 768 ? 11 : 11, 
              weight: 'bold' 
            },
            padding: window.innerWidth < 768 ? 8 : 10
          }
        },
        tooltip: {
          backgroundColor: isDark ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
          titleColor: isDark ? '#f1f5f9' : '#1e293b',
          bodyColor: isDark ? '#e2e8f0' : '#334155',
          borderColor: isDark ? 'rgba(71, 85, 105, 0.5)' : '#e2e8f0',
          bodyFont: { size: window.innerWidth < 768 ? 13 : 12 },
          titleFont: { size: window.innerWidth < 768 ? 14 : 13, weight: 'bold' },
          padding: window.innerWidth < 768 ? 12 : 10
        },
        zoom: {
          zoom: {
            wheel: { enabled: true },
            pinch: { enabled: true },
            mode: 'x'
          },
          pan: {
            enabled: true,
            mode: 'x'
          },
          limits: {
            x: { min: 0 }
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          title: {
            display: true,
            text: this.translate.instant('feeding.chart.yAxisLabel'),
            color: textColor,
            font: { size: 12, weight: 'bold' }
          },
          ticks: { 
            color: tickColor, 
            font: { size: window.innerWidth < 768 ? 12 : 11 },
            padding: window.innerWidth < 768 ? 8 : 5
          },
          grid: { color: gridColor }
        },
        x: {
          ticks: { 
            color: tickColor, 
            font: { size: window.innerWidth < 768 ? 11 : 11 },
            maxRotation: window.innerWidth < 768 ? 45 : 0,
            minRotation: window.innerWidth < 768 ? 45 : 0
          },
          grid: { color: gridColor }
        }
      }
    };
  }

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
    const timestamp = this.dateToLocalIsoMinute(feed.timestamp);
    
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
      time: this.getLocalIsoMinute(),
      notes: '',
      formulaLotId: ''
    });
  }

  /**
   * Returns a YYYY-MM-DDTHH:mm string in local time (no UTC shift).
   * This avoids the default toISOString() UTC offset that was making entries appear 2h earlier.
   */
  private getLocalIsoMinute(): string {
    const now = new Date();
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 16);
  }

  /**
   * Converts a Date object or ISO string to YYYY-MM-DDTHH:mm string in local time.
   * Handles ISO strings stored in UTC by converting them to local time.
   */
  private dateToLocalIsoMinute(date: Date | string): string {
    let d: Date;
    
    if (typeof date === 'string') {
      // Create Date from ISO string - browser will parse as UTC and convert to local
      d = new Date(date);
    } else {
      d = date;
    }
    
    // Extract local time components
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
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
      this.modal.openError(this.translate.instant('modals.errors.title'), this.translate.instant('modals.errors.feedingBeforeBirth', { birthDate: birthDate.toLocaleDateString(this.getLocale(), { day: '2-digit', month: 'long', year: 'numeric' }) }));
      return;
    }

    if (timestamp > today) {
      this.modal.openError(this.translate.instant('modals.errors.title'), this.translate.instant('modals.errors.feedingInFuture'));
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

      this.analytics.trackCoreAction('feeding_logged', 'feeding');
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
    if (today >= target) return this.translate.instant('feeding.summary.targetReached');
    const remaining = Math.max(target - today, 0);
    return this.translate.instant('feeding.summary.remaining', { ml: Math.round(remaining) });
  }

  getFeedingTypeLabel(type: FeedingType): string {
    return this.translate.instant(`feeding.types.${type}`);
  }

  getLocale(): string {
    const lang = this.translate.currentLang || this.translate.getDefaultLang() || 'ro';
    if (lang.startsWith('en')) return 'en-US';
    if (lang.startsWith('it')) return 'it-IT';
    if (lang.startsWith('ro')) return 'ro-RO';
    return lang;
  }

  resetChartZoom(): void {
    if (this.charts) {
      this.charts.forEach(chart => {
        if (chart.chart) {
          chart.chart.resetZoom();
        }
      });
    }
  }

  private resizeTimeout?: number;

  @HostListener('window:resize')
  @HostListener('window:orientationchange')
  onResize(): void {
    // Debounce resize events to avoid excessive updates
    if (this.resizeTimeout) {
      clearTimeout(this.resizeTimeout);
    }
    this.resizeTimeout = window.setTimeout(() => {
      this.updateChart();
    }, 200);
  }

  ngAfterViewInit(): void {
    // Initial update after view is initialized
    setTimeout(() => this.updateChart(), 100);
  }

  ngOnDestroy(): void {
    if (this.resizeTimeout) {
      clearTimeout(this.resizeTimeout);
    }
  }

  private updateChart(): void {
    if (this.charts) {
      this.charts.forEach(chart => {
        if (chart.chart) {
          // Force container resize detection
          const canvas = chart.chart.canvas;
          const parent = canvas?.parentElement;
          
          if (parent) {
            // Temporarily set width to auto to force reflow
            const originalWidth = parent.style.width;
            parent.style.width = '';
            
            // Force browser reflow
            void parent.offsetWidth;
            
            // Restore original width
            if (originalWidth) {
              parent.style.width = originalWidth;
            }
          }
          
          // Now resize the chart
          chart.chart.resize();
          chart.chart.update('resize'); // Use 'resize' mode for proper dimension updates
        }
      });
    }
  }
}
