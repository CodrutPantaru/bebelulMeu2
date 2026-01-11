import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { StorageService } from '../../services/storage.service';
import { SleepService } from '../../services/sleep.service';
import { ModalService } from '../../services/modal.service';
import { SleepEntry, getRecommendedSleep, SLEEP_QUALITY_LABELS } from '../../models/sleep.model';
import { Header } from '../header/header';
import { PageFooterComponent } from '../page-footer/page-footer.component';
import { ModalLayoutComponent } from '../shared/modal-layout/modal-layout.component';
import { HistoryListComponent } from '../shared/history-list/history-list.component';
import { BaseChartDirective } from 'ng2-charts';
import { Chart, ChartOptions, CategoryScale, LinearScale, PointElement, BarElement, Title, Tooltip, Legend, BarController } from 'chart.js';

Chart.register(CategoryScale, LinearScale, PointElement, BarElement, Title, Tooltip, Legend, BarController);

@Component({
  selector: 'app-sleeping',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, Header, PageFooterComponent, ModalLayoutComponent, HistoryListComponent, BaseChartDirective],
  templateUrl: './sleeping.component.html',
  styleUrl: './sleeping.component.css'
})
export class SleepingComponent implements OnInit {
  private storage = inject(StorageService);
  private sleepService = inject(SleepService);
  private router = inject(Router);
  modal = inject(ModalService);

  activeChild = computed(() => this.storage.getActiveChild());
  sleepEntries = computed(() => {
    const child = this.activeChild();
    if (!child) return [];
    return this.sleepService.getSleepByChild(child.id)();
  });

  editingId = signal<string | null>(null);
  fullScreenChartOpen = signal(false);
  pendingDeleteId = signal<string | null>(null);

  form = signal<{
    date: string;
    startTime: string;
    endTime: string;
    quality: 'excellent' | 'good' | 'fair' | 'poor';
    notes: string;
  }>({
    date: new Date().toISOString().split('T')[0],
    startTime: '20:00',
    endTime: '08:00',
    quality: 'good',
    notes: ''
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

  weeklySummary = computed(() => {
    const child = this.activeChild();
    if (!child) return [];
    return this.sleepService.getWeeklySummary(child.id);
  });

  chartLabels = computed(() => 
    this.weeklySummary().map(day => new Date(day.date).toLocaleDateString('ro-RO', { weekday: 'short', day: '2-digit' }))
  );

  chartDatasets = computed(() => {
    const summary = this.weeklySummary();
    const recommended = this.recommendedSleep();
    const minHours = recommended?.min || 11;

    return [
      {
        label: 'Ore dormite',
        data: summary.map(day => day.totalHours),
        backgroundColor: 'rgba(59, 130, 246, 0.8)',
        borderColor: 'rgba(59, 130, 246, 1)',
        borderWidth: 2,
        borderRadius: 8,
        hoverBackgroundColor: 'rgba(59, 130, 246, 1)',
      }
    ] as any;
  });

  chartOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: 'bottom',
        labels: {
          color: '#475569',
          font: { 
            weight: 'bold', 
            size: window.innerWidth < 768 ? 11 : 12 
          },
          padding: window.innerWidth < 768 ? 8 : 15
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
        max: 18,
        ticks: { 
          color: '#64748b', 
          font: { size: window.innerWidth < 768 ? 12 : 11 },
          padding: window.innerWidth < 768 ? 8 : 5
        },
        grid: { color: 'rgba(100, 116, 139, 0.1)' }
      },
      x: {
        ticks: { 
          color: '#64748b', 
          font: { size: window.innerWidth < 768 ? 11 : 11 },
          maxRotation: window.innerWidth < 768 ? 45 : 0,
          minRotation: window.innerWidth < 768 ? 45 : 0
        },
        grid: { color: 'rgba(100, 116, 139, 0.1)' }
      }
    }
  };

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
      notes: ''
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
      notes: currentForm.notes
    });

    this.closeModal();
  }

  editSleep(entry: SleepEntry): void {
    this.editingId.set(entry.id);
    this.form.set({
      date: entry.date,
      startTime: entry.startTime,
      endTime: entry.endTime,
      quality: (entry.quality || 'good') as 'excellent' | 'good' | 'fair' | 'poor',
      notes: entry.notes || ''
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
      notes: currentForm.notes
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

  toggleFullScreenChart(): void {
    this.fullScreenChartOpen.set(!this.fullScreenChartOpen());
  }

  getQualityLabel(quality: string): string {
    return SLEEP_QUALITY_LABELS[quality] || 'Necunoscut';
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
}
