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
  chartPeriod = signal<'weekly' | 'monthly' | 'yearly'>('weekly');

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
    const period = this.chartPeriod();
    
    if (period === 'weekly') {
      return this.sleepService.getWeeklySummary(child.id);
    } else if (period === 'monthly') {
      return this.getMonthlySummary(child.id);
    } else {
      return this.getYearlySummaryByAge(child.id);
    }
  });

  private getMonthlySummary(childId: string): { date: string; totalHours: number }[] {
    const entries = this.sleepService.getSleepByChild(childId)();
    const monthlyMap = new Map<string, number>();

    // Get last 12 months
    const now = new Date();
    for (let i = 11; i >= 0; i--) {
      const month = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`;
      monthlyMap.set(key, 0);
    }

    // Aggregate sleep by month
    entries.forEach(entry => {
      const date = new Date(entry.date);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      if (monthlyMap.has(key)) {
        monthlyMap.set(key, (monthlyMap.get(key) || 0) + ((entry.duration || 0) / 60));
      }
    });

    return Array.from(monthlyMap.entries()).map(([key, totalHours]) => ({
      date: `${key}-15`,
      totalHours: Math.round(totalHours * 10) / 10
    }));
  }

  private getYearlySummaryByAge(childId: string): { date: string; totalHours: number }[] {
    const child = this.activeChild();
    if (!child) return [];

    const entries = this.sleepService.getSleepByChild(childId)();
    const birthDate = new Date(child.birthDate);
    const ageYearsMap = new Map<number, number>();

    const now = new Date();
    const ageInMonths = Math.floor((now.getTime() - birthDate.getTime()) / (1000 * 60 * 60 * 24 * 30));
    const currentAgeYears = Math.floor(ageInMonths / 12);

    for (let i = 0; i <= currentAgeYears; i++) {
      ageYearsMap.set(i, 0);
    }

    entries.forEach(entry => {
      const sleepDate = new Date(entry.date);
      const ageMonths = Math.floor((sleepDate.getTime() - birthDate.getTime()) / (1000 * 60 * 60 * 24 * 30));
      const ageYears = Math.floor(ageMonths / 12);
      
      if (ageYears >= 0 && ageYears <= currentAgeYears) {
        ageYearsMap.set(ageYears, (ageYearsMap.get(ageYears) || 0) + ((entry.duration || 0) / 60));
      }
    });

    return Array.from(ageYearsMap.entries()).map(([ageYears, totalHours]) => ({
      date: `age-${ageYears}`,
      totalHours: Math.round(totalHours * 10) / 10
    }));
  }

  chartLabels = computed(() => {
    const period = this.chartPeriod();
    const data = this.weeklySummary();
    
    if (period === 'weekly') {
      return data.map(day => new Date(day.date).toLocaleDateString('ro-RO', { weekday: 'short', day: '2-digit' }));
    } else if (period === 'monthly') {
      return data.map(day => new Date(day.date).toLocaleDateString('ro-RO', { month: 'short', year: 'numeric' }));
    } else {
      return data.map(day => {
        const ageYears = parseInt(day.date.replace('age-', ''));
        return ageYears === 0 ? 'An 1' : `An ${ageYears + 1}`;
      });
    }
  });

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

  setChartPeriod(period: 'weekly' | 'monthly' | 'yearly'): void {
    this.chartPeriod.set(period);
  }
}
