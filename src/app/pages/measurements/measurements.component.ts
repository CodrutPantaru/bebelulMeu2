import { Component, OnInit, inject, ViewChildren, QueryList, HostListener, AfterViewInit, OnDestroy, DOCUMENT } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { signal, computed } from '@angular/core';
import { StorageService } from '../../services/storage.service';
import { MeasurementService } from '../../services/measurement.service';
import { MeasurementUnitsService } from '../../services/measurement-units.service';
import { ToastService } from '../../services/toast.service';
import { ModalService } from '../../services/modal.service';
import { WHODataService, WHODataType } from '../../services/who-data.service';
import { WHOPercentileService } from '../../services/who-percentile.service';
import { Measurement, MEASUREMENT_CATEGORIES } from '../../models/measurement.model';
import { AuthService } from '../../services/auth.service';
import { BaseChartDirective } from 'ng2-charts';
import { Chart, ChartOptions, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, LineController } from 'chart.js';
import zoomPlugin from 'chartjs-plugin-zoom';
import { Subscription } from 'rxjs';
import { Header } from '../../components/header/header';

import { PageFooterComponent } from '../../components/page-footer/page-footer.component';
import { ModalLayoutComponent } from '../../components/shared/modal-layout/modal-layout.component';import { SelectOnFocusDirective } from '../../directives/select-on-focus.directive';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AnalyticsService } from '../../services/analytics.service';

// Register required Chart.js components once for this standalone component
Chart.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, LineController, zoomPlugin);

@Component({
  selector: 'app-measurements',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, Header, BaseChartDirective, PageFooterComponent, ModalLayoutComponent, TranslateModule],
  templateUrl: './measurements.component.html',
  styleUrl: './measurements.component.css'
})
export class MeasurementsComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChildren(BaseChartDirective) charts?: QueryList<BaseChartDirective>;
  
  private storageService = inject(StorageService);
  private measurementService = inject(MeasurementService);
  private unitsService = inject(MeasurementUnitsService);
  modal = inject(ModalService);
  private whoService = inject(WHOPercentileService);
  private whoDataService = inject(WHODataService);
  private router = inject(Router);
  private translate = inject(TranslateService);
  private toastService = inject(ToastService);
  auth = inject(AuthService);
  private document = inject(DOCUMENT);
  private analytics = inject(AnalyticsService);

  Math=Math;

  private langSub?: Subscription;
  lang = signal(this.translate.currentLang || 'ro-RO');

  get isDarkMode(): boolean {
    return this.document.documentElement.classList.contains('dark');
  }

  activeChild = computed(() => this.storageService.getActiveChild());
  measurements = computed(() => this.measurementService.getAllMeasurements());
  
  minDate = computed(() => {
    const child = this.activeChild();
    if (!child) return '';
    return child.birthDate;
  });
  
  maxDate = computed(() => {
    return new Date().toISOString().split('T')[0];
  });
  
  formData = signal({
    type: 'height' as 'height' | 'weight' | 'headCircumference',
    value: '',
    date: new Date().toISOString().split('T')[0],
    notes: ''
  });

  isMeasurementFormValid = computed(() => {
    const displayValue = parseFloat(this.formData().value);
    const child = this.activeChild();
    const dateStr = this.formData().date.trim();
    
    if (isNaN(displayValue) || displayValue <= 0 || dateStr.length === 0 || !child) {
      return false;
    }
    
    const measurementDate = new Date(dateStr);
    const birthDate = new Date(child.birthDate);
    const today = new Date();
    today.setHours(23, 59, 59, 999); // Allow today's date
    
    // Date must be between birth date and today
    return measurementDate >= birthDate && measurementDate <= today;
  });

  measurementCategories = MEASUREMENT_CATEGORIES;

  private getUnitForType(type: 'height' | 'weight' | 'headCircumference') {
    return this.unitsService.getUnit(type);
  }

  setUnitPreference(type: 'height' | 'weight' | 'headCircumference', unit: 'g' | 'lb' | 'cm' | 'in'): void {
    const prevUnit = this.getUnitForType(type);
    if (prevUnit === unit) return;

    // Convert current form value to preserve meaning when switching unit
    const currentValue = parseFloat(this.formData().value);
    let newFormValue = this.formData().value;
    if (!isNaN(currentValue)) {
      const baseVal = this.toBaseValue(currentValue, type, prevUnit as any);
      const displayVal = this.fromBaseValue(baseVal, type, unit as any);
      newFormValue = this.formatNumber(displayVal, unit as any);
    }

    this.unitsService.setUnit(type, unit);
    if (this.formData().type === type) {
      this.formData.update(f => ({ ...f, value: newFormValue }));
    }
  }

  private getMonthDiff(birth: Date, date: Date): number {
    return (date.getFullYear() - birth.getFullYear()) * 12 + (date.getMonth() - birth.getMonth());
  }

  maxMonths = computed(() => {
    const child = this.activeChild();
    if (!child) return 0;

    const birth = new Date(child.birthDate);
    const now = new Date();
    const ageMonths = Math.max(0, this.getMonthDiff(birth, now));

    const measurements = this.measurementService
      .getMeasurementsByType(child.id, this.formData().type)();

    const lastMeasurementMonth = measurements.reduce((max, m) => {
      const mDate = typeof m.date === 'string' ? new Date(m.date) : m.date;
      const mAge = Math.max(0, this.getMonthDiff(birth, mDate));
      return Math.max(max, mAge);
    }, 0);

    const projectionMonths = 12;
    const windowMonths = Math.max(ageMonths, lastMeasurementMonth) + projectionMonths;
    return Math.min(120, Math.max(0, windowMonths));
  });

  chartLabels = computed(() => {
    const child = this.activeChild();
    if (!child) return [];

    const lang = this.lang();

    const labels: string[] = [];
    const totalMonths = this.maxMonths();
    const birth = new Date(child.birthDate);
    const start = new Date(birth.getFullYear(), birth.getMonth(), 1);

    for (let m = 0; m <= totalMonths; m++) {
      const date = new Date(start.getFullYear(), start.getMonth() + m, 1);
      labels.push(date.toLocaleDateString(lang, { month: 'short', year: 'numeric' }));
    }

    return labels;
  });

  chartDatasets = computed(() => {
    const child = this.activeChild();
    if (!child) return [];

    // Depend on language to refresh translated labels/colors
    this.lang();

    const unit = this.getUnitForType(this.formData().type);

    const maxMonths = this.maxMonths();
    const measurements = this.measurementService
      .getMeasurementsByType(child.id, this.formData().type)();

    const whoCurves = this.buildWhoSeries(maxMonths, this.formData().type, child.sex);
    const childSeries = this.buildChildSeries(maxMonths, measurements)
      .map(v => v === null ? null : this.fromBaseValue(v, this.formData().type, unit));
    const projectionSeriesRaw = this.calculateTrendProjection(maxMonths, measurements);
    const projectionSeries = projectionSeriesRaw
      ? projectionSeriesRaw.map(v => v === null ? null : this.fromBaseValue(v, this.formData().type, unit))
      : null;

    const whoConverted = {
      p97: whoCurves.p97.map(v => this.convertWhoToDisplay(v, this.formData().type, unit)),
      p50: whoCurves.p50.map(v => this.convertWhoToDisplay(v, this.formData().type, unit)),
      p3: whoCurves.p3.map(v => this.convertWhoToDisplay(v, this.formData().type, unit))
    };

    const isDark = this.isDarkMode;
    const primaryColor = isDark ? 'rgb(56, 189, 248)' : 'rgb(59, 130, 246)';
    const primaryBg = isDark ? 'rgba(56, 189, 248, 0.15)' : 'rgba(59, 130, 246, 0.15)';
    const pointBorder = isDark ? '#0f172a' : '#fff';

    const datasets: any[] = [
      {
        type: 'line',
        label: this.translate.instant('measurements.whoOrg.p97'),
        data: whoConverted.p97,
        borderColor: 'rgba(239, 68, 68, 0.7)',
        borderWidth: 2,
        borderDash: [5, 5],
        fill: false,
        pointRadius: 0,
        tension: 0.2
      },
      {
        type: 'line',
        label: this.translate.instant('measurements.whoOrg.p50'),
        data: whoConverted.p50,
        borderColor: isDark ? 'rgba(148, 163, 184, 0.9)' : 'rgba(107, 114, 128, 0.8)',
        borderWidth: 2,
        borderDash: [5, 5],
        fill: false,
        pointRadius: 0,
        tension: 0.2
      },
      {
        type: 'line',
        label: this.translate.instant('measurements.whoOrg.p3'),
        data: whoConverted.p3,
        borderColor: 'rgba(59, 130, 246, 0.6)',
        borderWidth: 2,
        borderDash: [5, 5],
        fill: false,
        pointRadius: 0,
        tension: 0.2
      }
    ];

    if (measurements.length > 0) {
      const isMobile = window.innerWidth < 768;
      datasets.push({
        label: this.getCategoryLabel(this.formData().type),
        data: childSeries,
        borderColor: primaryColor,
        backgroundColor: primaryBg,
        borderWidth: isMobile ? 4 : 3,
        tension: 0.35,
        fill: true,
        pointRadius: isMobile ? 8 : 6,
        pointBackgroundColor: primaryColor,
        pointBorderColor: pointBorder,
        pointBorderWidth: isMobile ? 3 : 2,
        pointHoverRadius: isMobile ? 10 : 8,
        spanGaps: true
      });
    }

    if (projectionSeries) {
      datasets.push({
        type: 'line',
        label: this.translate.instant('projection'),
        data: projectionSeries,
        borderColor: 'rgba(168, 85, 247, 0.85)',
        borderDash: [3, 3],
        borderWidth: 2,
        fill: false,
        tension: 0.35,
        pointRadius: 0,
        spanGaps: true
      });
    }

    return datasets;
  });

  hasProjection = computed(() => {
    const child = this.activeChild();
    if (!child) return false;
    const measurements = this.measurementService
      .getMeasurementsByType(child.id, this.formData().type)();
    return measurements.length >= 2;
  });

  chartOptions = computed<ChartOptions<'line'>>(() => {
    const type = this.formData().type;
    const category = MEASUREMENT_CATEGORIES.find(c => c.type === type);
    const unit = this.getDisplayUnit(type);
    this.lang(); // force recompute on language change for translated strings
    const isDark = this.isDarkMode;
    const textColor = isDark ? '#cbd5e1' : '#475569';
    const tickColor = isDark ? '#94a3b8' : '#64748b';
    const gridColor = isDark ? 'rgba(148, 163, 184, 0.2)' : 'rgba(100, 116, 139, 0.1)';
    const tooltipBg = isDark ? 'rgba(15, 23, 42, 0.95)' : undefined;

    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          position: 'bottom',
          labels: {
            color: textColor,
            font: { weight: 'bold', size: window.innerWidth < 768 ? 11 : 12 },
            padding: window.innerWidth < 768 ? 8 : 10,
            boxWidth: window.innerWidth < 768 ? 30 : 40,
            boxHeight: window.innerWidth < 768 ? 2 : 3
          }
        },
        tooltip: {
          bodyFont: { size: window.innerWidth < 768 ? 13 : 12 },
          titleFont: { size: window.innerWidth < 768 ? 14 : 13, weight: 'bold' },
          padding: window.innerWidth < 768 ? 12 : 10,
          backgroundColor: tooltipBg,
          titleColor: textColor,
          bodyColor: textColor
        },
        zoom: {
          zoom: {
            wheel: { enabled: true },
            pinch: { enabled: true },
            mode: 'x',
            limits: { x: { min: 0 } }
          },
          pan: {
            enabled: true,
            mode: 'x'
          }
        }
      },
      scales: {
        y: {
          beginAtZero: false,
          title: {
            display: true,
            text: unit ? this.translate.instant('measurements.chartValueUnit', { unit }) : this.translate.instant('measurements.chartValue'),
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
            minRotation: window.innerWidth < 768 ? 45 : 0,
            padding: window.innerWidth < 768 ? 5 : 5
          },
          grid: { color: gridColor }
        }
      }
    };
  });

  ngOnInit(): void {
    // Scroll to top when entering the page (with delay to ensure render)
    setTimeout(() => window.scrollTo(0, 0), 500);
    
    // Guard: redirect if no active child
    const child = this.storageService.getActiveChild();
    if (!child) {
      this.router.navigate(['/'], { replaceUrl: true });
    }

    this.langSub = this.translate.onLangChange.subscribe(evt => {
      const nextLang = evt?.lang || this.translate.currentLang || 'ro-RO';
      this.lang.set(nextLang);
    });
  }

  goBack(): void {
    this.router.navigate(['/'], { replaceUrl: true });
  }

  toggleAddForm(): void {
    this.modal.toggleAddMeasurement();
    if (!this.modal.modalState().addMeasurement) {
      this.resetForm();
    }
  }

  resetForm(): void {
    const currentType = this.formData().type;
    this.formData.set({
      type: currentType,
      value: '',
      date: new Date().toISOString().split('T')[0],
      notes: ''
    });
  }

  addMeasurement(): void {
    const child = this.activeChild();
    if (!child) return;

    const form = this.formData();
    const displayValue = parseFloat(form.value);
    const unit = this.getDisplayUnit(form.type);
    const value = this.toBaseValue(displayValue, form.type, unit as any);
    
    if (!value || value <= 0 || !form.date) {
      this.modal.openError(this.translate.instant('modals.errors.title'), this.translate.instant('modals.errors.invalidValue'));
      return;
    }

    const birthDate = new Date(child.birthDate);
    const measurementDate = new Date(form.date);
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    
    if (measurementDate < birthDate) {
      this.modal.openError(this.translate.instant('modals.errors.title'), this.translate.instant('modals.errors.dateBeforeBirth'));
      return;
    }
    
    if (measurementDate > today) {
      this.modal.openError(this.translate.instant('modals.errors.title'), this.translate.instant('modals.errors.dateInFuture'));
      return;
    }

    // Check if a measurement with the same date and type already exists (only when adding, not editing)
    const editingId = this.editingId();
    if (!editingId) {
      const dateStr = form.date;
      const measurements = this.measurementService
        .getMeasurementsByType(child.id, form.type as 'height' | 'weight' | 'headCircumference')();
      
      const existingMeasurement = measurements.find(m => {
        const mDate = typeof m.date === 'string' ? m.date : new Date(m.date).toISOString().split('T')[0];
        return mDate === dateStr;
      });

      if (existingMeasurement) {
        this.modal.openError(
          this.translate.instant('measurements.existingMeasurement'),
          this.translate.instant('measurements.existingMeasurementMessage', {
            type: this.getCategoryLabel(form.type).toLowerCase(),
            date: new Date(form.date).toLocaleDateString(this.translate.currentLang || 'ro-RO', { day: '2-digit', month: 'long', year: 'numeric' })
          })
        );
        return;
      }
    }

    const ageInMonths = Math.floor(
      (measurementDate.getTime() - birthDate.getTime()) / (1000 * 60 * 60 * 24 * 30)
    );
    const ageInDays = Math.floor(
      (measurementDate.getTime() - birthDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    // Map measurement type to WHO data type
    const whoType: WHODataType = 
      form.type === 'height' ? 'length-for-age' :
      form.type === 'weight' ? 'weight-for-age' :
      'head-circumference';

    // Convert value to WHO units (kg for weight, cm for height/circumference)
    let whoValue = value;
    if (form.type === 'weight') {
      whoValue = value / 1000; // grams -> kg
    }

    // Get sex (1=male, 2=female)
    const sex: 1 | 2 = child.sex === 'male' ? 1 : 2;

    // Calculate WHO percentile
    this.whoDataService.calculatePercentile(whoType, whoValue, sex, ageInDays).subscribe({
      next: (result) => {
        const measurementData = {
          type: form.type as 'height' | 'weight' | 'headCircumference',
          value,
          date: measurementDate,
          notes: form.notes,
          ageInMonths,
          percentile: result?.percentile,
          zScore: result?.zScore,
          interpretation: result?.interpretation
        };

        if (editingId) {
          // Update existing measurement
          this.measurementService.updateMeasurement(editingId, measurementData);
        } else {
          // Add new measurement
          this.measurementService.addMeasurement({
            childId: child.id,
            ...measurementData
          });
          this.analytics.trackCoreAction('measurement_logged', 'growth');
        }

        // Show success message with percentile info
        if (result) {
          const percentileMsg = this.translate.instant('measurements.percentileInfo', {
            percentile: result.percentile.toFixed(1),
            interpretation: this.translate.instant(`measurements.interpretation.${result.interpretation}`)
          });
          this.toastService.success(percentileMsg);
        }

        this.resetForm();
        this.editingId.set(null);
        this.modal.closeAddMeasurement();
      },
      error: (error) => {
        console.error('Error calculating WHO percentile:', error);
        // Still save measurement without percentile
        const measurementData = {
          type: form.type as 'height' | 'weight' | 'headCircumference',
          value,
          date: measurementDate,
          notes: form.notes,
          ageInMonths
        };

        if (editingId) {
          this.measurementService.updateMeasurement(editingId, measurementData);
        } else {
          this.measurementService.addMeasurement({
            childId: child.id,
            ...measurementData
          });
          this.analytics.trackCoreAction('measurement_logged', 'growth');
        }

        this.resetForm();
        this.editingId.set(null);
        this.modal.closeAddMeasurement();
      }
    });
  }

  openModal(): void {
    this.editingId.set(null);
    this.modal.openAddMeasurement();
    this.formData.update(current => ({ ...current, type: current.type }));
  }

  closeModal(): void {
    this.editingId.set(null);
    this.modal.closeAddMeasurement();
  }

  editMeasurement(measurement: any, event: Event): void {
    event.stopPropagation();
    this.editingId.set(measurement.id);
    
    // Format date to YYYY-MM-DD for input[type="date"]
    const dateObj = typeof measurement.date === 'string' ? new Date(measurement.date) : measurement.date;
    const formattedDate = dateObj.toISOString().split('T')[0];

    const unit = this.getUnitForType(measurement.type);
    const displayVal = this.fromBaseValue(measurement.value, measurement.type, unit as any);
    
    this.formData.set({
      type: measurement.type,
      value: this.formatNumber(displayVal, unit as any),
      date: formattedDate,
      notes: measurement.notes || ''
    });
    
    this.modal.openAddMeasurement();
  }

  editingId = signal<string | null>(null);
  pendingDeleteId = signal<string | null>(null);

  confirmDelete(id: string, event: Event): void {
    event.stopPropagation();
    this.pendingDeleteId.set(id);
  }

  cancelDelete(): void {
    this.pendingDeleteId.set(null);
  }

  doDelete(): void {
    const id = this.pendingDeleteId();
    if (id) {
      this.measurementService.deleteMeasurement(id);
      this.pendingDeleteId.set(null);
    }
  }

  getChildMeasurements() {
    const child = this.activeChild();
    if (!child) return [];
    
    return this.measurementService
      .getMeasurementsByChild(child.id)()
      .filter(m => m.type === this.formData().type);
  }

  getLastMeasurement(): Measurement | undefined {
    const measurements = this.getChildMeasurements();
    if (measurements.length === 0) return undefined;
    return measurements[measurements.length - 1];
  }

  getAgeInMonthsForMeasurement(measurement: Measurement): number {
    const child = this.activeChild();
    if (!child) return measurement.ageInMonths;

    const birthDate = new Date(child.birthDate);
    const measurementDate = typeof measurement.date === 'string' ? new Date(measurement.date) : measurement.date;
    
    return Math.floor(
      (measurementDate.getTime() - birthDate.getTime()) / (1000 * 60 * 60 * 24 * 30)
    );
  }

  getCategoryLabel(type: string): string {
    const labelKey = this.measurementCategories.find(c => c.type === type)?.labelKey;
    return labelKey ? this.translate.instant(labelKey) : '';
  }

  getCategoryUnit(type: string): string {
    return this.getDisplayUnit(type as any);
  }

  getCategoryIcon(type: string): string {
    return this.measurementCategories.find(c => c.type === type)?.icon || '📏';
  }

  hasMeasurementsForSelected(): boolean {
    const child = this.activeChild();
    if (!child) return false;
    return this.measurementService
      .getMeasurementsByType(child.id, this.formData().type)()
      .length > 0;
  }

  resetChartZoom(): void {
    if (this.charts) {
      this.charts.forEach(chart => chart.chart?.resetZoom());
    }
  }

  private getDisplayUnit(type: 'height' | 'weight' | 'headCircumference'): string {
    const unit = this.getUnitForType(type);
    if (type === 'weight') return unit === 'lb' ? 'lb' : 'g';
    return unit === 'in' ? 'in' : 'cm';
  }

  private toBaseValue(displayValue: number, type: 'height' | 'weight' | 'headCircumference', unit: 'g' | 'lb' | 'cm' | 'in'): number {
    if (type === 'weight') {
      // base = grams
      return unit === 'lb' ? displayValue * 453.59237 : displayValue;
    }
    // height/head: base = cm
    return unit === 'in' ? displayValue * 2.54 : displayValue;
  }

  private fromBaseValue(baseValue: number, type: 'height' | 'weight' | 'headCircumference', unit: 'g' | 'lb' | 'cm' | 'in'): number {
    if (type === 'weight') {
      return unit === 'lb' ? baseValue / 453.59237 : baseValue;
    }
    return unit === 'in' ? baseValue / 2.54 : baseValue;
  }

  private convertWhoToDisplay(value: number | null, type: 'height' | 'weight' | 'headCircumference', unit: 'g' | 'lb' | 'cm' | 'in'): number | null {
    if (value === null || value === undefined) return null;
    if (type === 'weight') {
      // WHO usually returns kg. If values are already in grams (legacy), auto-detect.
      const looksLikeGrams = value > 500; // heuristic: anything above 500 is probably grams
      if (unit === 'g') {
        return looksLikeGrams ? value : value * 1000;
      }
      // lb display
      if (looksLikeGrams) {
        return value / 453.59237;
      }
      return value * 2.20462262;
    }
    return unit === 'in' ? value / 2.54 : value; // WHO returns cm
  }

  private formatNumber(val: number, unit: 'g' | 'lb' | 'cm' | 'in'): string {
    if (unit === 'g') return Math.round(val).toString();
    if (unit === 'lb') return val.toFixed(2).replace(/\.0+$/, '').replace(/\.([1-9]*)0+$/, '.$1');
    if (unit === 'cm') return val.toFixed(1).replace(/\.0$/, '');
    return val.toFixed(2).replace(/\.0+$/, '').replace(/\.([1-9]*)0+$/, '.$1');
  }

  formatMeasurementValue(measurement: Measurement): string {
    const unit = this.getUnitForType(measurement.type);
    const displayVal = this.fromBaseValue(measurement.value, measurement.type, unit as any);
    return this.formatNumber(displayVal, unit as any);
  }

  private buildWhoSeries(maxMonths: number, type: 'height' | 'weight' | 'headCircumference', sex: 'male' | 'female') {
    const p97: (number | null)[] = [];
    const p50: (number | null)[] = [];
    const p3: (number | null)[] = [];

    for (let m = 0; m <= maxMonths; m++) {
      const pct = this.whoService.getPercentiles(type, m, sex);
      p97.push(pct?.p97 ?? null);
      p50.push(pct?.p50 ?? null);
      p3.push(pct?.p3 ?? null);
    }

    return { p97, p50, p3 };
  }

  private buildChildSeries(maxMonths: number, measurements: Measurement[]) {
    const child = this.activeChild();
    if (!child) return Array(maxMonths + 1).fill(null);

    const series = Array(maxMonths + 1).fill(null) as (number | null)[];
    const birthDate = new Date(child.birthDate);

    measurements.forEach(m => {
      const measurementDate = typeof m.date === 'string' ? new Date(m.date) : m.date;
      const ageInMonths = Math.max(0, this.getMonthDiff(birthDate, measurementDate));
      const idx = Math.max(0, Math.min(maxMonths, ageInMonths));
      series[idx] = m.value; // keep latest in month (measurements sorted asc)
    });
    return series;
  }

  private calculateTrendProjection(maxMonths: number, measurements: Measurement[]): (number | null)[] | null {
    if (measurements.length < 2) return null;

    const child = this.activeChild();
    if (!child) return null;

    const birthDate = new Date(child.birthDate);

    // Recalculate ageInMonths for all measurements based on current child's birth date (monthly buckets)
    const measurementsWithRecalculatedAge = measurements.map(m => {
      const measurementDate = typeof m.date === 'string' ? new Date(m.date) : m.date;
      const ageInMonths = Math.max(0, this.getMonthDiff(birthDate, measurementDate));
      return { ...m, ageInMonths };
    });

    // Sort measurements by ageInMonths
    const sorted = [...measurementsWithRecalculatedAge].sort((a, b) => a.ageInMonths - b.ageInMonths);

    // Calculate linear regression
    const n = sorted.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;

    sorted.forEach(m => {
      sumX += m.ageInMonths;
      sumY += m.value;
      sumXY += m.ageInMonths * m.value;
      sumX2 += m.ageInMonths * m.ageInMonths;
    });

    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;

    // Build projection series
    const series = Array(maxMonths + 1).fill(null) as (number | null)[];
    
    // Fill in actual measurements first
    sorted.forEach(m => {
      const idx = Math.max(0, Math.min(maxMonths, Math.round(m.ageInMonths)));
      series[idx] = m.value;
    });

    // Extend projection beyond last measurement (future projection)
    const lastMeasurement = sorted[sorted.length - 1];
    const projectionStartMonth = Math.ceil(lastMeasurement.ageInMonths);

    for (let m = projectionStartMonth; m <= maxMonths; m++) {
      series[m] = intercept + slope * m;
    }

    return series;
  }

  updateFormType(type: 'height' | 'weight' | 'headCircumference'): void {
    const current = this.formData();
    // When switching type, also switch unit preference to defaults for clarity
    this.formData.set({ ...current, type });
  }

  getValuePlaceholder(): string {
    const type = this.formData().type;
    const unit = this.getDisplayUnit(type);
    if (type === 'weight') return unit === 'lb' ? '13.6' : '6200';
    if (type === 'headCircumference') return unit === 'in' ? '16.5' : '42.0';
    return unit === 'in' ? '25.8' : '65.5';
  }

  updateFormValue(value: string): void {
    const current = this.formData();
    this.formData.set({ ...current, value });
  }

  updateFormDate(date: string): void {
    const current = this.formData();
    this.formData.set({ ...current, date });
  }

  updateFormNotes(notes: string): void {
    const current = this.formData();
    this.formData.set({ ...current, notes });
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
    this.langSub?.unsubscribe();
  }

  goToUpgrade(): void {
    const current = this.router.url || '/measurements';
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
