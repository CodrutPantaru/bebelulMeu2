import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal, ViewChildren, QueryList, HostListener, AfterViewInit, OnDestroy, DOCUMENT } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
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
  imports: [CommonModule, FormsModule, RouterModule, TranslateModule, BaseChartDirective, Header, PageFooterComponent, ModalLayoutComponent, HistoryListComponent, NumberInputDirective],
  templateUrl: './feeding.component.html',
  styleUrl: './feeding.component.css'
})
export class FeedingComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChildren(BaseChartDirective) charts?: QueryList<BaseChartDirective>;
  
  fullScreenChartOpen = signal(false);
  private storage = inject(StorageService);
  private feedingService = inject(FeedingService);
  translate = inject(TranslateService);
  private measurementService = inject(MeasurementService);
  private formulaService = inject(FormulaService);
  private router = inject(Router);
  modal = inject(ModalService);
  private document = inject(DOCUMENT);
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

  chartPeriod = signal<'daily' | 'weekly' | 'monthly' | 'yearly'>('daily');
  chartOffset = signal<number>(0); // 0 = current period, 1 = previous, etc.

  form = signal({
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

  get childAgeMonths(): number | null {
    const child = this.activeChild();
    if (!child) return null;
    const birth = new Date(child.birthDate);
    const now = new Date();
    return Math.floor((now.getTime() - birth.getTime()) / (1000 * 60 * 60 * 24 * 30));
  }

  dailyTarget = computed(() => recommendedDailyIntake(this.childAgeMonths, this.latestWeightKg));
  
  isWeightEstimated = computed(() => this.latestWeightKg === null);
  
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
    // Allow limited forward navigation based on period type
    if (period === 'daily') return -1; // Up to one period ahead (7 days with projections)
    if (period === 'weekly') return -1; // Up to one period ahead (4 weeks + 3 future)
    if (period === 'monthly') return -1; // Up to one period ahead (12 months + 3 future)
    return -1; // Up to one period ahead (3 years + 2 future)
  });
  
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
    const offset = this.chartOffset();
    
    if (period === 'daily') {
      return this.getDailyTotals(child.id, offset); // 7 days
    } else if (period === 'weekly') {
      return this.getWeeklyTotals(child.id, offset); // 4 weeks
    } else if (period === 'monthly') {
      return this.getMonthlyTotals(child.id, offset); // 12 months
    } else {
      return this.getYearlyTotals(child.id, offset); // 3 years
    }
  });

  // Daily = 7 days (3 past + today + 3 future)
  private getDailyTotals(childId: string, offset: number): { date: string; total: number }[] {
    const child = this.activeChild();
    if (!child) return [];
    
    const birthDate = new Date(child.birthDate);
    birthDate.setHours(0, 0, 0, 0);
    
    const feedings = this.feedingService.getFeedingsByChild(childId)();
    const totals: { date: string; total: number }[] = [];
    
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
      
      const dayFeedings = feedings.filter(f => {
        const feedDate = new Date(f.timestamp).toISOString().split('T')[0];
        return feedDate === dateStr;
      });
      
      const total = dayFeedings.reduce((sum, f) => sum + f.volumeMl, 0);
      totals.push({ date: dateStr, total });
    }
    
    return totals;
  }

  // Weekly = 4 weeks (1 past + 3 future)
  private getWeeklyTotals(childId: string, offset: number): { date: string; total: number }[] {
    const child = this.activeChild();
    if (!child) return [];
    
    const birthDate = new Date(child.birthDate);
    birthDate.setHours(0, 0, 0, 0);
    
    const feedings = this.feedingService.getFeedingsByChild(childId)();
    const totals: { date: string; total: number }[] = [];
    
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
      
      let weekTotal = 0;
      for (let d = new Date(weekStart); d <= weekEnd; d.setDate(d.getDate() + 1)) {
        // Skip dates before birth
        if (d < birthDate) {
          continue;
        }
        
        const dateStr = d.toISOString().split('T')[0];
        const dayFeedings = feedings.filter(f => {
          const feedDate = new Date(f.timestamp).toISOString().split('T')[0];
          return feedDate === dateStr;
        });
        weekTotal += dayFeedings.reduce((sum, f) => sum + f.volumeMl, 0);
      }
      
      totals.push({ date: weekEnd.toISOString().split('T')[0], total: weekTotal });
    }
    
    return totals;
  }

  // Monthly = up to 12 months from birth month, extending 3 months into future
  private getMonthlyTotals(childId: string, offset: number = 0): { date: string; total: number }[] {
    const child = this.activeChild();
    if (!child) return [];
    
    const birthDate = new Date(child.birthDate);
    birthDate.setHours(0, 0, 0, 0);
    
    const feedings = this.feedingService.getFeedingsByChild(childId)();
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

  private getYearlyTotals(childId: string, offset: number = 0): { date: string; total: number }[] {
    const child = this.activeChild();
    if (!child) return [];
    
    const birthDate = new Date(child.birthDate);
    const birthYear = birthDate.getFullYear();
    
    const feedings = this.feedingService.getFeedingsByChild(childId)();
    const yearlyMap = new Map<string, number>();

    // Get 3 years (36 months) starting from offset * 3 years ago, extending 2 years into future
    const now = new Date();
    now.setFullYear(now.getFullYear() - (offset * 3) + 2); // Shift forward by 2 years
    
    for (let yearOffset = 2; yearOffset >= 0; yearOffset--) {
      const year = now.getFullYear() - yearOffset;
      
      // Skip years before birth
      if (year < birthYear) {
        continue;
      }
      
      yearlyMap.set(String(year), 0);
    }

    // Aggregate feedings by year
    feedings.forEach(f => {
      const date = new Date(f.timestamp);
      const year = String(date.getFullYear());
      if (yearlyMap.has(year)) {
        yearlyMap.set(year, (yearlyMap.get(year) || 0) + f.volumeMl);
      }
    });

    return Array.from(yearlyMap.entries()).map(([year, total]) => ({
      date: `${year}-06-15`, // middle of year for display
      total
    }));
  }

  chartLabels = computed(() => {
    const period = this.chartPeriod();
    const data = this.weeklyTotals();
    
    if (period === 'daily') {
      return data.map((t: { date: string; total: number }) => new Date(t.date).toLocaleDateString(this.getLocale(), { weekday: 'short', day: '2-digit' }));
    } else if (period === 'weekly') {
      return data.map((t: { date: string; total: number }) => {
        const endDate = new Date(t.date);
        const startDate = new Date(endDate);
        startDate.setDate(endDate.getDate() - 6);
        const start = startDate.toLocaleDateString(this.getLocale(), { month: 'short', day: '2-digit' });
        const end = endDate.toLocaleDateString(this.getLocale(), { month: 'short', day: '2-digit' });
        return `${start} - ${end}`;
      });
    } else if (period === 'monthly') {
      return data.map((t: { date: string; total: number }) => new Date(t.date).toLocaleDateString(this.getLocale(), { month: 'short' }));
    } else {
      // Yearly - show years
      return data.map((t: { date: string; total: number }) => new Date(t.date).getFullYear().toString());
    }
  });
  chartData = computed(() => this.weeklyTotals().map((t: { date: string; total: number }) => t.total));

  chartDatasets = computed(() => {
    const target = this.dailyTarget();
    const data = this.chartData();
    const isDark = this.isDarkMode;
    
    // Calculate min and max reference lines based on age
    const child = this.activeChild();
    const ageMonths = this.childAgeMonths ?? 0;
    
    // Min: 80% of target, Max: 120% of target
    const minTarget = Math.round(target * 0.8);
    const maxTarget = Math.round(target * 1.2);
    
    // Dark mode colors
    const primaryColor = isDark ? 'rgb(56, 189, 248)' : 'rgb(59, 130, 246)';
    const primaryBg = isDark ? 'rgba(56, 189, 248, 0.15)' : 'rgba(59, 130, 246, 0.15)';
    const primaryPoint = isDark ? 'rgb(56, 189, 248)' : 'rgb(59, 130, 246)';
    const targetColor = isDark ? 'rgba(16, 185, 129, 0.9)' : 'rgba(16, 185, 129, 0.8)';
    const intervalColor = isDark ? 'rgba(34, 197, 94, 0.5)' : 'rgba(34, 197, 94, 0.3)';
    const minimumColor = isDark ? 'rgba(239, 68, 68, 0.6)' : 'rgba(239, 68, 68, 0.4)';
    const minimumBg = isDark ? 'rgba(34, 197, 94, 0.08)' : 'rgba(34, 197, 94, 0.05)';
    const pointBorder = isDark ? '#0f172a' : '#fff';
    
    return [
      {
        label: this.translate.instant('feeding.chart.datasets.consumption'),
        data: data,
        borderColor: primaryColor,
        backgroundColor: primaryBg,
        borderWidth: 3,
        tension: 0.35,
        fill: true,
        pointRadius: 5,
        pointBackgroundColor: primaryPoint,
        pointBorderColor: pointBorder,
        pointBorderWidth: 2
      },
      {
        label: this.translate.instant('feeding.chart.datasets.recommendedTarget'),
        data: data.map(() => target),
        borderColor: targetColor,
        borderDash: [6, 6],
        borderWidth: 2,
        fill: false,
        pointRadius: 0,
        tension: 0
      },
      {
        label: this.translate.instant('feeding.chart.datasets.interval'),
        data: data.map(() => maxTarget),
        borderColor: intervalColor,
        borderDash: [3, 3],
        borderWidth: 1,
        fill: false,
        pointRadius: 0,
        tension: 0
      },
      {
        label: this.translate.instant('feeding.chart.datasets.minimum'),
        data: data.map(() => minTarget),
        borderColor: minimumColor,
        borderDash: [3, 3],
        borderWidth: 1,
        fill: '-1',
        backgroundColor: minimumBg,
        pointRadius: 0,
        tension: 0
      }
    ];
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

  getChartPeriodLabel(): string {
    const period = this.chartPeriod();
    return this.translate.instant(`feeding.chart.periodLabels.${period}`);
  }

  getChartConsumptionLabel(): string {
    const period = this.chartPeriod();
    return this.translate.instant(`feeding.chart.consumptionLabels.${period}`);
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

  toggleFullScreenChart(): void {
    this.fullScreenChartOpen.set(!this.fullScreenChartOpen());
  }

  setChartPeriod(period: 'daily' | 'weekly' | 'monthly' | 'yearly'): void {
    this.chartPeriod.set(period);
    this.chartOffset.set(0);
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
      const startLabel = start.toLocaleDateString(this.getLocale(), { day: '2-digit', month: 'short' });
      const endLabel = end.toLocaleDateString(this.getLocale(), { day: '2-digit', month: 'short' });
      return `${startLabel} - ${endLabel}`;
    }
    
    if (period === 'weekly') {
      // Show: 12 ian - 18 ian (week start - week end)
      const end = new Date(now);
      end.setDate(end.getDate() - offset * 7);
      const start = new Date(end);
      start.setDate(end.getDate() - 27);
      const startLabel = start.toLocaleDateString(this.getLocale(), { day: '2-digit', month: 'short' });
      const endLabel = end.toLocaleDateString(this.getLocale(), { day: '2-digit', month: 'short' });
      return `${startLabel} - ${endLabel}`;
    }
    
    if (period === 'monthly') {
      // Show: ian 2025 - dec 2025
      const current = new Date(now.getFullYear(), now.getMonth(), 1);
      current.setMonth(current.getMonth() - offset);
      const startDate = new Date(current.getFullYear(), current.getMonth() - 11, 1);
      const endDate = new Date(current.getFullYear(), current.getMonth() + 1, 0);
      const startLabel = startDate.toLocaleDateString(this.getLocale(), { month: 'short', year: 'numeric' });
      const endLabel = endDate.toLocaleDateString(this.getLocale(), { month: 'short', year: 'numeric' });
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
