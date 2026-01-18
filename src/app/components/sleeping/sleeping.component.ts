import { Component, OnInit, inject, signal, computed, ViewChildren, QueryList, HostListener, AfterViewInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DOCUMENT } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { StorageService } from '../../services/storage.service';
import { SleepService } from '../../services/sleep.service';
import { ModalService } from '../../services/modal.service';
import { SleepEntry, getRecommendedSleep, SLEEP_QUALITY_LABELS } from '../../models/sleep.model';
import { Header } from '../header/header';
import { PageFooterComponent } from '../page-footer/page-footer.component';
import { ModalLayoutComponent } from '../shared/modal-layout/modal-layout.component';
import { HistoryListComponent } from '../shared/history-list/history-list.component';
import { BaseChartDirective } from 'ng2-charts';
import { AuthService } from '../../services/auth.service';
import { Chart, ChartOptions, CategoryScale, LinearScale, PointElement, BarElement, Title, Tooltip, Legend, BarController } from 'chart.js';

Chart.register(CategoryScale, LinearScale, PointElement, BarElement, Title, Tooltip, Legend, BarController);

@Component({
  selector: 'app-sleeping',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TranslateModule, Header, PageFooterComponent, ModalLayoutComponent, HistoryListComponent, BaseChartDirective],
  templateUrl: './sleeping.component.html',
  styleUrl: './sleeping.component.css'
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
  fullScreenChartOpen = signal(false);
  pendingDeleteId = signal<string | null>(null);
  chartPeriod = signal<'daily' | 'weekly' | 'monthly' | 'yearly'>('daily');
  chartOffset = signal<number>(0); // 0 = current period, 1 = previous, etc.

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

  maxOffset = computed(() => {
    const child = this.activeChild();
    if (!child) return 0;
    
    const birthDate = new Date(child.birthDate);
    const now = new Date();
    const ageInDays = Math.floor((now.getTime() - birthDate.getTime()) / (1000 * 60 * 60 * 24));
    
    const period = this.chartPeriod();
    if (period === 'daily') {
      return Math.floor(ageInDays / 7); // Each offset = 7 days
    } else if (period === 'weekly') {
      return Math.floor(ageInDays / 28); // Each offset = 4 weeks (28 days)
    } else if (period === 'monthly') {
      const ageInMonths = Math.floor(ageInDays / 30);
      return Math.floor(ageInMonths / 12); // Each offset = 12 months
    } else {
      // Yearly: each offset = 3 years
      const ageInMonths = Math.floor(ageInDays / 30);
      const ageInYears = Math.floor(ageInMonths / 12);
      return Math.floor(ageInYears / 3);
    }
  });

  minOffset = computed(() => {
    const period = this.chartPeriod();
    // Permite navigarea în viitor în funcție de tipul perioadei
    if (period === 'daily') return -1; // Până la 1 perioadă în viitor (7 zile cu proiecții)
    if (period === 'weekly') return -1; // Până la 1 perioadă în viitor (4 săpt + 3 viitor)
    if (period === 'monthly') return -1; // Până la 1 perioadă în viitor (12 luni + 3 viitor)
    return -1; // Până la 1 perioadă în viitor
  });

  weeklySummary = computed(() => {
    const child = this.activeChild();
    if (!child) return [];
    const period = this.chartPeriod();
    const offset = this.chartOffset();
    
    if (period === 'daily') {
      return this.getDailySummary(child.id, offset); // 7 days
    } else if (period === 'weekly') {
      return this.getWeeklySummary(child.id, offset); // 4 weeks
    } else if (period === 'monthly') {
      return this.getMonthlySummary(child.id, offset); // 12 months
    } else {
      return this.getYearlySummary(child.id, offset); // 3 years
    }
  });

  // Daily = 7 days (3 past + today + 3 future)
  private getDailySummary(childId: string, offset: number): { date: string; totalHours: number }[] {
    const child = this.activeChild();
    if (!child) return [];
    
    const birthDate = new Date(child.birthDate);
    birthDate.setHours(0, 0, 0, 0);
    
    const entries = this.sleepService.getSleepByChild(childId)();
    const summary: { date: string; totalHours: number }[] = [];
    
    const now = new Date();
    now.setDate(now.getDate() - (offset * 7) + 3); // Shift forward by 3 days
    
    for (let i = 6; i >= 0; i--) {
      const currentDate = new Date(now);
      currentDate.setDate(now.getDate() - i);
      
      // Skip dates before birth
      if (currentDate < birthDate) {
        continue;
      }
      
      const dateStr = currentDate.toISOString().split('T')[0];
      
      const dayEntries = entries.filter(e => e.date === dateStr);
      const totalMinutes = dayEntries.reduce((sum, e) => sum + (e.duration || 0), 0);
      
      summary.push({
        date: dateStr,
        totalHours: Math.round((totalMinutes / 60) * 10) / 10
      });
    }
    
    return summary;
  }

  // Weekly = 4 weeks (1 past + 3 future)
  private getWeeklySummary(childId: string, offset: number): { date: string; totalHours: number }[] {
    const child = this.activeChild();
    if (!child) return [];
    
    const birthDate = new Date(child.birthDate);
    birthDate.setHours(0, 0, 0, 0);
    
    const entries = this.sleepService.getSleepByChild(childId)();
    const summary: { date: string; totalHours: number }[] = [];
    
    const now = new Date();
    now.setDate(now.getDate() - (offset * 28) + 21); // Go forward by 3 weeks
    
    for (let week = 3; week >= 0; week--) {
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - (week * 7 + 6));
      const weekEnd = new Date(now);
      weekEnd.setDate(now.getDate() - (week * 7));
      
      // For weekly: include weeks that contain or are after birth date
      // Skip only if week ends before birth AND birth date is NOT in this week
      const weekContainsBirth = weekStart <= birthDate && weekEnd >= birthDate;
      if (weekEnd < birthDate && !weekContainsBirth) {
        continue;
      }
      
      let totalMinutes = 0;
      for (let d = new Date(weekStart); d <= weekEnd; d.setDate(d.getDate() + 1)) {
        // Skip dates before birth
        if (d < birthDate) {
          continue;
        }
        
        const dateStr = d.toISOString().split('T')[0];
        const dayEntries = entries.filter(e => e.date === dateStr);
        totalMinutes += dayEntries.reduce((sum, e) => sum + (e.duration || 0), 0);
      }
      
      summary.push({
        date: weekEnd.toISOString().split('T')[0],
        totalHours: Math.round((totalMinutes / 60) * 10) / 10
      });
    }
    
    return summary;
  }

  // Monthly = up to 12 months from birth month, extending 3 months into future
  private getMonthlySummary(childId: string, offset: number = 0): { date: string; totalHours: number }[] {
    const child = this.activeChild();
    if (!child) return [];
    
    const birthDate = new Date(child.birthDate);
    birthDate.setHours(0, 0, 0, 0);
    
    const entries = this.sleepService.getSleepByChild(childId)();
    const monthlyMap = new Map<string, number>();

    // Get up to 12 months from birth to 3 months in future, offset by offset * 12 months
    const now = new Date();
    now.setMonth(now.getMonth() - (offset * 12) + 3); // Shift forward by 3 months
    
    // Start from birth month
    const startMonth = new Date(birthDate.getFullYear(), birthDate.getMonth(), 1);
    const endMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    // Fill months from start to end (up to 12 months)
    let currentMonth = new Date(startMonth);
    let monthCount = 0;
    while (currentMonth <= endMonth && monthCount < 12) {
      const key = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}`;
      monthlyMap.set(key, 0);
      currentMonth.setMonth(currentMonth.getMonth() + 1);
      monthCount++;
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

  // Yearly = last 3 years
  private getYearlySummary(childId: string, offset: number = 0): { date: string; totalHours: number }[] {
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
    
    if (period === 'daily') {
      return data.map(day => new Date(day.date).toLocaleDateString(this.translate.currentLang || 'ro-RO', { weekday: 'short', day: '2-digit' }));
    } else if (period === 'weekly') {
      return data.map((day: { date: string; totalHours: number }) => {
        const endDate = new Date(day.date);
        const startDate = new Date(endDate);
        startDate.setDate(endDate.getDate() - 6);
        const start = startDate.toLocaleDateString(this.translate.currentLang || 'ro-RO', { month: 'short', day: '2-digit' });
        const end = endDate.toLocaleDateString(this.translate.currentLang || 'ro-RO', { month: 'short', day: '2-digit' });
        return `${start} - ${end}`;
      });
    } else if (period === 'monthly') {
      return data.map(day => new Date(day.date).toLocaleDateString(this.translate.currentLang || 'ro-RO', { month: 'short' }));
    } else {
      return data.map(day => {
        const ageYears = parseInt(day.date.replace('age-', ''));
        return ageYears === 0 ? this.translate.instant('sleeping.year1') : this.translate.instant('sleeping.yearN', { n: ageYears + 1 });
      });
    }
  });

  chartDatasets = computed(() => {
    const summary = this.weeklySummary();
    const recommended = this.recommendedSleep();
    const minHours = recommended?.min || 11;
    const maxHours = recommended?.max || 17;

    return [
      {
        label: this.translate.instant('sleeping.hoursSlept'),
        data: summary.map(day => day.totalHours),
        backgroundColor: 'rgba(59, 130, 246, 0.8)',
        borderColor: 'rgba(59, 130, 246, 1)',
        borderWidth: 2,
        borderRadius: 8,
        hoverBackgroundColor: 'rgba(59, 130, 246, 1)',
      },
      {
        label: this.translate.instant('sleeping.maxRecommended'),
        data: summary.map(() => maxHours),
        borderColor: 'rgba(34, 197, 94, 0.6)',
        borderDash: [5, 5],
        borderWidth: 2,
        fill: false,
        pointRadius: 0,
        type: 'line'
      },
      {
        label: this.translate.instant('sleeping.minRecommended'),
        data: summary.map(() => minHours),
        borderColor: 'rgba(239, 68, 68, 0.6)',
        borderDash: [5, 5],
        borderWidth: 2,
        fill: false,
        pointRadius: 0,
        type: 'line'
      }
    ] as any;
  });

  get chartOptions(): ChartOptions<'bar'> {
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
              size: window.innerWidth < 768 ? 11 : 12 
            },
            padding: window.innerWidth < 768 ? 8 : 15
          }
        },
        tooltip: {
          bodyFont: { size: window.innerWidth < 768 ? 13 : 12 },
          titleFont: { size: window.innerWidth < 768 ? 14 : 13, weight: 'bold' },
          padding: window.innerWidth < 768 ? 12 : 10,
          backgroundColor: this.isDarkTheme ? 'rgba(15, 23, 42, 0.9)' : undefined,
          titleColor: textColor,
          bodyColor: textColor
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          max: 18,
          title: {
            display: true,
            text: 'Ore de somn',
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

  setChartPeriod(period: 'daily' | 'weekly' | 'monthly' | 'yearly'): void {
    this.chartPeriod.set(period);
    this.chartOffset.set(0); // Reset to current period when changing type
  }

  navigatePeriod(direction: 'prev' | 'next'): void {
    const current = this.chartOffset();
    const maxOff = this.maxOffset();
    
    if (direction === 'prev' && current < maxOff) {
      this.chartOffset.set(current + 1);
    } else if (direction === 'next') {
      this.chartOffset.set(current - 1);
    }
  }

  getCurrentPeriodLabel(): string {
    const now = new Date();
    const period = this.chartPeriod();
    const offset = this.chartOffset();
    
    if (period === 'daily') {
      // Show: 12 ian - 18 ian
      const end = new Date(now);
      end.setDate(end.getDate() - offset);
      const start = new Date(end);
      start.setDate(end.getDate() - 6);
      const startLabel = start.toLocaleDateString(this.translate.currentLang || 'ro-RO', { day: '2-digit', month: 'short' });
      const endLabel = end.toLocaleDateString(this.translate.currentLang || 'ro-RO', { day: '2-digit', month: 'short' });
      return `${startLabel} - ${endLabel}`;
    }
    
    if (period === 'weekly') {
      // Show: 12 ian - 18 ian (week start - week end)
      const end = new Date(now);
      end.setDate(end.getDate() - offset * 7);
      const start = new Date(end);
      start.setDate(end.getDate() - 27);
      const startLabel = start.toLocaleDateString(this.translate.currentLang || 'ro-RO', { day: '2-digit', month: 'short' });
      const endLabel = end.toLocaleDateString(this.translate.currentLang || 'ro-RO', { day: '2-digit', month: 'short' });
      return `${startLabel} - ${endLabel}`;
    }
    
    if (period === 'monthly') {
      // Show: ian 2025 - dec 2025
      const current = new Date(now.getFullYear(), now.getMonth(), 1);
      current.setMonth(current.getMonth() - offset);
      const startDate = new Date(current.getFullYear(), current.getMonth() - 11, 1);
      const endDate = new Date(current.getFullYear(), current.getMonth() + 1, 0);
      const startLabel = startDate.toLocaleDateString(this.translate.currentLang || 'ro-RO', { month: 'short', year: 'numeric' });
      const endLabel = endDate.toLocaleDateString(this.translate.currentLang || 'ro-RO', { month: 'short', year: 'numeric' });
      return `${startLabel} - ${endLabel}`;
    }
    
    // Yearly: Show 2024 - 2025
    const currentYear = now.getFullYear() - offset;
    const startYear = currentYear - 2;
    return `${startYear} - ${currentYear}`;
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
