import {
  Component,
  OnInit,
  inject,
  signal,
  computed,
  ViewChildren,
  QueryList,
  HostListener,
  AfterViewInit,
  OnDestroy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { DOCUMENT } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { StorageService } from '../../services/storage.service';
import { SleepService } from '../../services/sleep.service';
import { ModalService } from '../../services/modal.service';
import { SleepEntry, getRecommendedSleep, SLEEP_QUALITY_LABELS } from '../../models/sleep.model';
import { Header } from '../../components/header/header';

import { PageFooterComponent } from '../../components/page-footer/page-footer.component';
import { ModalLayoutComponent } from '../../components/shared/modal-layout/modal-layout.component';
import { BaseChartDirective } from 'ng2-charts';
import { AuthService } from '../../services/auth.service';
import {
  Chart,
  ChartOptions,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  LineController,
} from 'chart.js';
import zoomPlugin from 'chartjs-plugin-zoom';
import { HistoryListComponent } from '../../components/shared/history-list/history-list.component';
import { AnalyticsService } from '../../services/analytics.service';

Chart.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  LineController,
  zoomPlugin
);

@Component({
  selector: 'app-sleeping',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    TranslateModule,
    Header,
    PageFooterComponent,
    ModalLayoutComponent,
    HistoryListComponent,
    BaseChartDirective,
  ],
  templateUrl: './sleeping.component.html',
  styleUrl: './sleeping.component.css',
})
export class SleepingComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChildren(BaseChartDirective) charts?: QueryList<BaseChartDirective>;

  private document = inject(DOCUMENT);
  private storage = inject(StorageService);
  private sleepService = inject(SleepService);
  private router = inject(Router);
  modal = inject(ModalService);
  private translate = inject(TranslateService);
  auth = inject(AuthService);
  private analytics = inject(AnalyticsService);

  activeChild = computed(() => this.storage.getActiveChild());
  sleepEntries = computed(() => {
    const child = this.activeChild();
    if (!child) return [];
    return this.sleepService.getSleepByChild(child.id)();
  });

  get isDarkTheme(): boolean {
    return this.document.documentElement.classList.contains('dark');
  }

  editingId = signal<string | null>(null);
  pendingDeleteId = signal<string | null>(null);

  form = signal<{
    date: string;
    startTime: string;
    endTime: string;
    quality: 'excellent' | 'good' | 'fair' | 'poor' | 'very-poor';
    notes: string;
  }>({
    date: new Date().toISOString().split('T')[0],
    startTime: '20:00',
    endTime: '08:00',
    quality: 'good',
    notes: '',
  });

  isSleepFormValid = computed(() => {
    const f = this.form();
    return f.date.trim().length > 0 && f.startTime.trim().length > 0 && f.endTime.trim().length > 0;
  });

  childAgeMonths = computed(() => {
    const child = this.activeChild();
    if (!child) return null;
    const birth = new Date(child.birthDate);
    const now = new Date();
    return Math.floor((now.getTime() - birth.getTime()) / (1000 * 60 * 60 * 24 * 30));
  });

  recommendedSleep = computed(() => getRecommendedSleep(this.childAgeMonths()));

  // Get all sleep data from birth to today + 30 days projection
  allSleepSummary = computed(() => {
    const child = this.activeChild();
    if (!child) return [];

    const birthDate = new Date(child.birthDate);
    birthDate.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const future = new Date(today);
    future.setDate(future.getDate() + 30); // 30 days projection

    const entries = this.sleepService.getSleepByChild(child.id)();
    const summary: { date: string; totalHours: number }[] = [];

    // Generate all dates from birth to future (today + 30 days)
    for (let d = new Date(birthDate); d <= future; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0];
      const dayEntries = entries.filter((e) => e.date === dateStr);
      const totalMinutes = dayEntries.reduce((sum, e) => sum + (e.duration || 0), 0);

      summary.push({
        date: dateStr,
        totalHours: Math.round((totalMinutes / 60) * 10) / 10,
      });
    }

    return summary;
  });

  chartLabels = computed(() => {
    const data = this.allSleepSummary();
    return data.map((day) => {
      const date = new Date(day.date);
      return date.toLocaleDateString(this.translate.currentLang || 'ro-RO', {
        month: 'short',
        day: '2-digit',
      });
    });
  });

  chartDatasets = computed(() => {
    const summary = this.allSleepSummary();
    const recommended = this.recommendedSleep();
    const minHours = recommended?.min || 11;
    const maxHours = recommended?.max || 17;

    // Calculate average sleep (without future days for trend calculation)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const historicalData = summary.filter((s) => new Date(s.date) <= today);
    const avgSleep =
      historicalData.length > 0
        ? historicalData.reduce((sum, day) => sum + day.totalHours, 0) / historicalData.length
        : minHours;

    // Create projection for future days
    const projectionStartIdx = historicalData.length;
    const projectionData = summary.map((_, idx) => {
      if (idx < projectionStartIdx) return null;
      return avgSleep;
    });

    return [
      {
        label: this.translate.instant('sleeping.hoursSlept'),
        data: summary.map((day) => day.totalHours),
        borderColor: 'rgba(59, 130, 246, 1)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        borderWidth: 3,
        fill: true,
        tension: 0.4,
        pointRadius: 0,
        pointHoverRadius: 6,
      },
      {
        label: this.translate.instant('sleeping.maxRecommended'),
        data: summary.map(() => maxHours),
        borderColor: 'rgba(34, 197, 94, 0.8)',
        borderDash: [5, 5],
        borderWidth: 2,
        fill: false,
        tension: 0,
        pointRadius: 0,
        type: 'line',
      },
      {
        label: this.translate.instant('sleeping.minRecommended'),
        data: summary.map(() => minHours),
        borderColor: 'rgba(239, 68, 68, 0.8)',
        borderDash: [5, 5],
        borderWidth: 2,
        fill: false,
        tension: 0,
        pointRadius: 0,
        type: 'line',
      },
      {
        label: this.translate.instant('sleeping.projection'),
        data: projectionData,
        borderColor: 'rgba(168, 85, 247, 0.8)',
        borderDash: [3, 3],
        borderWidth: 2,
        fill: false,
        tension: 0.4,
        pointRadius: 0,
        type: 'line',
      },
    ] as any;
  });

  get chartOptions(): ChartOptions<'line'> {
    const textColor = this.isDarkTheme ? '#e2e8f0' : '#475569';
    const tickColor = this.isDarkTheme ? '#cbd5e1' : '#64748b';
    const gridColor = this.isDarkTheme ? 'rgba(148, 163, 184, 0.2)' : 'rgba(100, 116, 139, 0.1)';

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
              weight: 'bold',
              size: window.innerWidth < 768 ? 11 : 12,
            },
            padding: window.innerWidth < 768 ? 8 : 15,
          },
        },
        tooltip: {
          bodyFont: { size: window.innerWidth < 768 ? 13 : 12 },
          titleFont: { size: window.innerWidth < 768 ? 14 : 13, weight: 'bold' },
          padding: window.innerWidth < 768 ? 12 : 10,
          backgroundColor: this.isDarkTheme ? 'rgba(15, 23, 42, 0.9)' : undefined,
          titleColor: textColor,
          bodyColor: textColor,
        },
        zoom: {
          zoom: {
            wheel: {
              enabled: true,
            },
            pinch: {
              enabled: true,
            },
            mode: 'x',
          },
          pan: {
            enabled: true,
            mode: 'x',
          },
          limits: {
            x: { min: 0 },
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          max: 18,
          title: {
            display: true,
            text: this.translate.instant('sleeping.hoursSlept'),
            color: textColor,
            font: { size: 12, weight: 'bold' },
          },
          ticks: {
            color: tickColor,
            font: { size: window.innerWidth < 768 ? 12 : 11 },
            padding: window.innerWidth < 768 ? 8 : 5,
          },
          grid: { color: gridColor },
        },
        x: {
          ticks: {
            color: tickColor,
            font: { size: window.innerWidth < 768 ? 11 : 11 },
            maxRotation: window.innerWidth < 768 ? 45 : 0,
            minRotation: window.innerWidth < 768 ? 45 : 0,
          },
          grid: { color: gridColor },
        },
      },
    };
  }

  todaySleep = computed(() => {
    const child = this.activeChild();
    if (!child) return null;
    const today = new Date().toISOString().split('T')[0];
    return this.sleepService.getDailySummary(child.id, today);
  });

  ngOnInit(): void {
    const child = this.activeChild();
    if (!child) {
      this.router.navigate(['/'], { replaceUrl: true });
    }
  }

  openModal(): void {
    this.editingId.set(null);
    this.form.set({
      date: new Date().toISOString().split('T')[0],
      startTime: '20:00',
      endTime: '08:00',
      quality: 'good',
      notes: '',
    });
    this.modal.openAddSleep();
  }

  closeModal(): void {
    this.modal.closeAddSleep();
    this.editingId.set(null);
  }

  addSleep(): void {
    const child = this.activeChild();
    if (!child) return;

    const currentForm = this.form();
    if (!currentForm.date || !currentForm.startTime || !currentForm.endTime) return;

    this.sleepService.addSleep({
      childId: child.id,
      date: currentForm.date,
      startTime: currentForm.startTime,
      endTime: currentForm.endTime,
      quality: currentForm.quality,
      notes: currentForm.notes,
    });
    this.analytics.trackCoreAction('sleep_logged', 'sleep');

    this.closeModal();
  }

  editSleep(entry: SleepEntry): void {
    this.editingId.set(entry.id);
    this.form.set({
      date: entry.date,
      startTime: entry.startTime,
      endTime: entry.endTime,
      quality: (entry.quality || 'good') as 'excellent' | 'good' | 'fair' | 'poor',
      notes: entry.notes || '',
    });
    this.modal.openAddSleep();
  }

  updateSleep(): void {
    const id = this.editingId();
    if (!id) return;

    const currentForm = this.form();
    this.sleepService.updateSleep(id, {
      date: currentForm.date,
      startTime: currentForm.startTime,
      endTime: currentForm.endTime,
      quality: currentForm.quality,
      notes: currentForm.notes,
    });

    this.closeModal();
  }

  saveSleep(): void {
    if (this.editingId()) {
      this.updateSleep();
    } else {
      this.addSleep();
    }
  }

  confirmDelete(id: string) {
    this.pendingDeleteId.set(id);
  }

  cancelDelete() {
    this.pendingDeleteId.set(null);
  }

  doDelete() {
    const id = this.pendingDeleteId();
    if (id) {
      this.sleepService.deleteSleep(id);
      this.pendingDeleteId.set(null);
    }
  }

  resetChartZoom(): void {
    if (this.charts) {
      this.charts.forEach((chart) => {
        if (chart.chart) {
          chart.chart.resetZoom();
        }
      });
    }
  }

  getQualityLabel(quality: string): string {
    return SLEEP_QUALITY_LABELS[quality] || this.translate.instant('sleeping.unknownQuality');
  }

  formatDuration(hours: number): string {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return `${h}h ${m}m`;
  }

  updateFormDate(value: string): void {
    this.form.set({ ...this.form(), date: value });
  }

  updateFormStartTime(value: string): void {
    this.form.set({ ...this.form(), startTime: value });
  }

  updateFormEndTime(value: string): void {
    this.form.set({ ...this.form(), endTime: value });
  }

  updateFormQuality(value: string): void {
    this.form.set({ ...this.form(), quality: value as any });
  }

  updateFormNotes(value: string): void {
    this.form.set({ ...this.form(), notes: value });
  }

  getProgressWidth(totalHours: number, maxHours: number | undefined): number {
    if (!maxHours) return 0;
    return Math.min((totalHours / maxHours) * 100, 100);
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

  goToUpgrade(): void {
    const current = this.router.url || '/sleeping';
    if (!this.auth.user()) {
      this.router.navigate(['/login'], { queryParams: { from: current } });
      return;
    }
    this.router.navigate(['/upgrade'], { queryParams: { from: current } });
  }

  private updateChart(): void {
    if (this.charts) {
      this.charts.forEach((chart) => {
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
