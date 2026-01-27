import { Component, OnInit, inject, signal, computed, ViewChildren, QueryList, AfterViewInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DOCUMENT } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { StorageService } from '../../services/storage.service';
import { TummyTimeService } from '../../services/tummy-time.service';
import { ModalService } from '../../services/modal.service';
import { TummyTimeEntry } from '../../models/tummy-time.model';
import { Header } from '../../components/header/header';
import { PageFooterComponent } from '../../components/page-footer/page-footer.component';
import { ModalLayoutComponent } from '../../components/shared/modal-layout/modal-layout.component';
import { BaseChartDirective } from 'ng2-charts';
import { AuthService } from '../../services/auth.service';
import { Chart, ChartOptions, CategoryScale, LinearScale, PointElement, LineElement, BarElement, BarController, Title, Tooltip, Legend, LineController } from 'chart.js';
import zoomPlugin from 'chartjs-plugin-zoom';
import { HistoryListComponent } from '../../components/shared/history-list/history-list.component';

Chart.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, BarController, Title, Tooltip, Legend, LineController, zoomPlugin);

@Component({
  selector: 'app-tummy-time',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TranslateModule, Header, PageFooterComponent, ModalLayoutComponent, HistoryListComponent, BaseChartDirective],
  templateUrl: './tummy-time.component.html',
  styleUrl: './tummy-time.component.css'
})
export class TummyTimeComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChildren(BaseChartDirective) charts?: QueryList<BaseChartDirective>;
  
  private document = inject(DOCUMENT);
  private storage = inject(StorageService);
  private tummyTimeService = inject(TummyTimeService);
  private router = inject(Router);
  modal = inject(ModalService);
  private translate = inject(TranslateService);
  auth = inject(AuthService);

  activeChild = computed(() => this.storage.getActiveChild());
  tummyTimeEntries = computed(() => {
    const child = this.activeChild();
    if (!child) return [];
    return this.tummyTimeService.getEntriesForChild(child.id)();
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
    notes: string;
  }>({
    date: new Date().toISOString().split('T')[0],
    startTime: '10:00',
    endTime: '10:15',
    notes: ''
  });

  isTummyTimeFormValid = computed(() => {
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

  recommendedMinutes = 30; // Daily goal: 30 minutes

  // Get today's tummy time summary
  todayTummyTime = computed(() => {
    const child = this.activeChild();
    if (!child) return { totalMinutes: 0, entries: [] };
    
    const todayIso = new Date().toISOString().split('T')[0];
    const entries = this.tummyTimeEntries().filter(e => e.date === todayIso);
    const totalMinutes = entries.reduce((sum, e) => sum + e.duration, 0);
    
    return { totalMinutes, entries };
  });

  // Get all tummy time data from birth to today + 7 days
  allTummyTimeSummary = computed(() => {
    const child = this.activeChild();
    if (!child) return [];
    
    const birthDate = new Date(child.birthDate);
    birthDate.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const future = new Date(today);
    future.setDate(future.getDate() + 7); // 7 days projection
    
    const entries = this.tummyTimeEntries();
    const summary: { date: string; totalMinutes: number }[] = [];
    
    // Generate all dates from birth to future (today + 7 days)
    for (let d = new Date(birthDate); d <= future; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0];
      const dayEntries = entries.filter(e => e.date === dateStr);
      const totalMinutes = dayEntries.reduce((sum, e) => sum + e.duration, 0);
      summary.push({ date: dateStr, totalMinutes });
    }
    
    return summary;
  });

  chartLabels = computed(() => this.allTummyTimeSummary().map(s => s.date));
  
  chartDatasets = computed(() => {
    const isDark = this.isDarkTheme;
    return [
      {
        label: this.translate.instant('tummyTime.dailyMinutes'),
        data: this.allTummyTimeSummary().map(s => s.totalMinutes),
        borderColor: isDark ? 'rgb(94, 234, 212)' : 'rgb(20, 184, 166)',
        backgroundColor: isDark ? 'rgba(94, 234, 212, 0.1)' : 'rgba(20, 184, 166, 0.1)',
        borderWidth: 2,
        pointRadius: 3,
        pointHoverRadius: 6,
        tension: 0.3,
        fill: true
      },
      {
        label: this.translate.instant('tummyTime.goalLine'),
        data: this.allTummyTimeSummary().map(() => this.recommendedMinutes),
        borderColor: isDark ? 'rgba(251, 191, 36, 0.6)' : 'rgba(251, 191, 36, 0.8)',
        backgroundColor: 'transparent',
        borderWidth: 2,
        borderDash: [5, 5],
        pointRadius: 0,
        tension: 0
      }
    ];
  });

  chartOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: 'top',
        labels: {
          color: this.isDarkTheme ? '#cbd5e1' : '#475569',
          font: { size: 12, weight: 'bold' },
          padding: 15,
          usePointStyle: true
        }
      },
      tooltip: {
        enabled: true,
        backgroundColor: this.isDarkTheme ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
        titleColor: this.isDarkTheme ? '#e2e8f0' : '#1e293b',
        bodyColor: this.isDarkTheme ? '#cbd5e1' : '#475569',
        borderColor: this.isDarkTheme ? '#334155' : '#e2e8f0',
        borderWidth: 1,
        padding: 12,
        displayColors: true,
        callbacks: {
          label: (context) => {
            return `${context.dataset.label}: ${context.parsed.y} min`;
          }
        }
      },
      zoom: {
        zoom: {
          wheel: { enabled: true, speed: 0.05 },
          pinch: { enabled: true },
          mode: 'x'
        },
        pan: {
          enabled: true,
          mode: 'x'
        }
      }
    },
    scales: {
      x: {
        grid: {
          color: this.isDarkTheme ? 'rgba(71, 85, 105, 0.2)' : 'rgba(203, 213, 225, 0.4)'
        },
        ticks: {
          color: this.isDarkTheme ? '#94a3b8' : '#64748b',
          font: { size: 11, weight: 'bold' },
          maxRotation: 45,
          minRotation: 0,
          autoSkip: true,
          maxTicksLimit: 15
        }
      },
      y: {
        beginAtZero: true,
        grid: {
          color: this.isDarkTheme ? 'rgba(71, 85, 105, 0.2)' : 'rgba(203, 213, 225, 0.4)'
        },
        ticks: {
          color: this.isDarkTheme ? '#94a3b8' : '#64748b',
          font: { size: 11, weight: 'bold' },
          callback: (value) => `${value} min`
        }
      }
    }
  };

  ngOnInit(): void {
    if (!this.activeChild()) {
      this.router.navigate(['/']);
    }
  }

  ngAfterViewInit(): void {
    // Charts are ready
  }

  ngOnDestroy(): void {
    // Cleanup
  }

  resetChartZoom(): void {
    this.charts?.forEach(chart => chart.chart?.resetZoom());
  }

  openAddModal(): void {
    this.editingId.set(null);
    this.form.set({
      date: new Date().toISOString().split('T')[0],
      startTime: '10:00',
      endTime: '10:15',
      notes: ''
    });
    this.modal.openTummyTimeForm();
  }

  openEditModal(entry: TummyTimeEntry): void {
    this.editingId.set(entry.id);
    this.form.set({
      date: entry.date,
      startTime: entry.startTime,
      endTime: entry.endTime,
      notes: entry.notes || ''
    });
    this.modal.openTummyTimeForm();
  }

  saveTummyTime(): void {
    const child = this.activeChild();
    if (!child || !this.isTummyTimeFormValid()) return;

    const f = this.form();
    const startDate = new Date(`${f.date}T${f.startTime}`);
    const endDate = new Date(`${f.date}T${f.endTime}`);
    
    // Calculate duration
    let duration = Math.round((endDate.getTime() - startDate.getTime()) / 60000);
    if (duration <= 0) {
      // Assume end time is next day
      duration = Math.round((endDate.getTime() + 24 * 60 * 60 * 1000 - startDate.getTime()) / 60000);
    }

    if (this.editingId()) {
      // Update existing entry
      const entries = this.tummyTimeService.getAll();
      const index = entries.findIndex((e: TummyTimeEntry) => e.id === this.editingId());
      if (index >= 0) {
        const updated = {
          ...entries[index],
          date: f.date,
          startTime: f.startTime,
          endTime: f.endTime,
          duration,
          notes: f.notes
        };
        const newEntries = [...entries];
        newEntries[index] = updated;
        this.tummyTimeService.setFromDrive(newEntries);
      }
    } else {
      // Add new entry
      this.tummyTimeService.addManualEntry(child.id, duration, f.notes);
    }

    this.tummyTimeService.refresh();
    this.modal.closeTummyTimeForm();
  }

  confirmDelete(entryId: string): void {
    this.pendingDeleteId.set(entryId);
    this.modal.openDeleteTummyTime();
  }

  deleteTummyTime(): void {
    const id = this.pendingDeleteId();
    if (!id) return;

    const entries = this.tummyTimeService.getAll();
    const filtered = entries.filter((e: TummyTimeEntry) => e.id !== id);
    this.tummyTimeService.setFromDrive(filtered);
    this.tummyTimeService.refresh();
    
    this.pendingDeleteId.set(null);
    this.modal.closeDeleteTummyTime();
  }

  cancelDelete(): void {
    this.pendingDeleteId.set(null);
    this.modal.closeDeleteTummyTime();
  }

  closeModal(): void {
    this.modal.closeTummyTimeForm();
  }

  getProgressWidth(minutes: number): number {
    return Math.min(100, (minutes / this.recommendedMinutes) * 100);
  }

  formatMinutes(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  }

  goToUpgrade(): void {
    this.router.navigate(['/upgrade']);
  }
}
