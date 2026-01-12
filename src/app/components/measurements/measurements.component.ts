import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { signal, computed } from '@angular/core';
import { StorageService } from '../../services/storage.service';
import { MeasurementService } from '../../services/measurement.service';
import { ToastService } from '../../services/toast.service';
import { ModalService } from '../../services/modal.service';
import { WHOPercentileService } from '../../services/who-percentile.service';
import { Measurement, MEASUREMENT_CATEGORIES } from '../../models/measurement.model';
import { BaseChartDirective } from 'ng2-charts';
import { Chart, ChartOptions, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, LineController } from 'chart.js';
import { Header } from '../header/header';
import { PageFooterComponent } from '../page-footer/page-footer.component';
import { ModalLayoutComponent } from '../shared/modal-layout/modal-layout.component';
import { SelectOnFocusDirective } from '../../directives/select-on-focus.directive';

// Register required Chart.js components once for this standalone component
Chart.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, LineController);

@Component({
  selector: 'app-measurements',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, Header, BaseChartDirective, PageFooterComponent, ModalLayoutComponent],
  templateUrl: './measurements.component.html',
  styleUrl: './measurements.component.css'
})
export class MeasurementsComponent implements OnInit {
  
  private storageService = inject(StorageService);
  private measurementService = inject(MeasurementService);
  modal = inject(ModalService);
  private whoService = inject(WHOPercentileService);
  private router = inject(Router);

  activeChild = computed(() => this.storageService.getActiveChild());
  measurements = computed(() => this.measurementService.getAllMeasurements());
  
  fullScreenChartOpen = signal(false);
  chartPeriod = signal<'all' | 'last-3-months' | 'last-6-months' | 'last-12-months'>('all');
  chartOffset = signal<number>(0); // Only used for time-based navigation in future

  maxMonths = computed(() => {
    const child = this.activeChild();
    if (!child) return 0;
    const birth = new Date(child.birthDate);
    const now = new Date();
    const ageMonths = Math.floor((now.getTime() - birth.getTime()) / (1000 * 60 * 60 * 24 * 30));
    
    const period = this.chartPeriod();
    const offset = this.chartOffset();
    let maxMonths = ageMonths + 12;
    
    if (period === 'last-3-months') {
      maxMonths = Math.min(3, maxMonths);
    } else if (period === 'last-6-months') {
      maxMonths = Math.min(6, maxMonths);
    } else if (period === 'last-12-months') {
      maxMonths = Math.min(12, maxMonths);
    }
    
    // If offset is used, we shift back in time
    // For now, we'll keep it simple and just return the window size
    return Math.max(0, maxMonths);
  });
  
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
    const value = parseFloat(this.formData().value);
    const child = this.activeChild();
    const dateStr = this.formData().date.trim();
    
    if (isNaN(value) || value <= 0 || dateStr.length === 0 || !child) {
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

  // Chart signals
  chartLabels = computed(() => {
    const child = this.activeChild();
    const maxMonths = this.maxMonths();
    if (!child || maxMonths === 0) return [];

    const labels: string[] = [];
    for (let m = 0; m <= maxMonths; m++) {
      labels.push(m === 0 ? '0 luni' : m === 1 ? '1 lună' : `${m} luni`);
    }
    return labels;
  });

  chartDatasets = computed(() => this.getChartDatasets());

  getChartDatasets() {
    const child = this.activeChild();
    if (!child) return [];

    const maxMonths = this.maxMonths();
    if (maxMonths === 0) return [];

    const measurements = this.measurementService
      .getMeasurementsByType(child.id, this.formData().type)();

    const whoCurves = this.buildWhoSeries(maxMonths, this.formData().type, child.sex);
    const childSeries = this.buildChildSeries(maxMonths, measurements);

    const datasets: any[] = [
      {
        label: 'P97 (OMS)',
        data: whoCurves.p97,
        borderColor: 'rgba(239, 68, 68, 0.6)',
        borderWidth: 2,
        borderDash: [5, 5],
        fill: false,
        pointRadius: 0,
        tension: 0.2
      },
      {
        label: 'P50 (OMS)',
        data: whoCurves.p50,
        borderColor: 'rgba(107, 114, 128, 0.7)',
        borderWidth: 2,
        borderDash: [5, 5],
        fill: false,
        pointRadius: 0,
        tension: 0.2
      },
      {
        label: 'P3 (OMS)',
        data: whoCurves.p3,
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
      datasets.unshift({
        label: this.getCategoryLabel(this.formData().type),
        data: childSeries,
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.12)',
        borderWidth: isMobile ? 4 : 3,
        tension: 0.35,
        fill: true,
        pointRadius: isMobile ? 8 : 6,
        pointBackgroundColor: 'rgb(59, 130, 246)',
        pointBorderColor: '#fff',
        pointBorderWidth: isMobile ? 3 : 2,
        pointHoverRadius: isMobile ? 10 : 8,
        spanGaps: true
      });

      // Add trend/projection line if we have at least 2 measurements
      if (measurements.length >= 2) {
        const trendSeries = this.calculateTrendProjection(maxMonths, measurements);
        if (trendSeries) {
          datasets.push({
            label: 'Proiecție tendință',
            data: trendSeries,
            borderColor: 'rgba(168, 85, 247, 0.7)',
            borderWidth: 2,
            borderDash: [3, 3],
            fill: false,
            pointRadius: 0,
            tension: 0.2,
            pointStyle: false
          });
        }
      }
    }

    return datasets;
  }

  chartOptions: ChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: 'bottom',
        labels: {
          color: '#475569',
          font: { weight: 'bold', size: window.innerWidth < 768 ? 11 : 12 },
          padding: window.innerWidth < 768 ? 8 : 10,
          boxWidth: window.innerWidth < 768 ? 30 : 40,
          boxHeight: window.innerWidth < 768 ? 2 : 3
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
        beginAtZero: false,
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
          minRotation: window.innerWidth < 768 ? 45 : 0,
          padding: window.innerWidth < 768 ? 5 : 5
        },
        grid: { color: 'rgba(100, 116, 139, 0.1)' }
      }
    }
  };

  ngOnInit(): void {
    // Guard: redirect if no active child
    const child = this.storageService.getActiveChild();
    if (!child) {
      this.router.navigate(['/'], { replaceUrl: true });
    }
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
    const value = parseFloat(form.value);
    
    if (!value || value <= 0 || !form.date) {
      this.modal.openError('Eroare', 'Introduceți o valoare validă');
      return;
    }

    const birthDate = new Date(child.birthDate);
    const measurementDate = new Date(form.date);
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    
    if (measurementDate < birthDate) {
      this.modal.openError('Eroare', 'Data măsurătorii nu poate fi înainte de data nașterii');
      return;
    }
    
    if (measurementDate > today) {
      this.modal.openError('Eroare', 'Data măsurătorii nu poate fi în viitor');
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
          'Măsurare existentă',
          `Deja ai o măsurare de ${this.getCategoryLabel(form.type).toLowerCase()} pentru ziua ${new Date(form.date).toLocaleDateString('ro-RO', { day: '2-digit', month: 'long', year: 'numeric' })}. Poți edita măsurarea existentă sau alege o altă dată.`
        );
        return;
      }
    }

    const ageInMonths = Math.floor(
      (measurementDate.getTime() - birthDate.getTime()) / (1000 * 60 * 60 * 24 * 30)
    );

    if (editingId) {
      // Update existing measurement
      this.measurementService.updateMeasurement(editingId, {
        type: form.type as 'height' | 'weight' | 'headCircumference',
        value,
        date: measurementDate,
        notes: form.notes,
        ageInMonths
      });
    } else {
      // Add new measurement
      this.measurementService.addMeasurement({
        childId: child.id,
        type: form.type as 'height' | 'weight' | 'headCircumference',
        value,
        date: measurementDate,
        notes: form.notes,
        ageInMonths
      });
    }

    this.resetForm();
    this.editingId.set(null);
    this.modal.closeAddMeasurement();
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
    
    this.formData.set({
      type: measurement.type,
      value: measurement.value.toString(),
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
    return this.measurementCategories.find(c => c.type === type)?.label || '';
  }

  getCategoryUnit(type: string): string {
    return this.measurementCategories.find(c => c.type === type)?.unit || '';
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
      // Recalculate age based on current child's birth date
      const measurementDate = typeof m.date === 'string' ? new Date(m.date) : m.date;
      const ageInMonths = Math.floor(
        (measurementDate.getTime() - birthDate.getTime()) / (1000 * 60 * 60 * 24 * 30)
      );
      
      const idx = Math.max(0, Math.min(maxMonths, Math.round(ageInMonths)));
      series[idx] = m.value;
    });
    return series;
  }

  private calculateTrendProjection(maxMonths: number, measurements: Measurement[]): (number | null)[] | null {
    if (measurements.length < 2) return null;

    const child = this.activeChild();
    if (!child) return null;

    const birthDate = new Date(child.birthDate);

    // Recalculate ageInMonths for all measurements based on current child's birth date
    const measurementsWithRecalculatedAge = measurements.map(m => {
      const measurementDate = typeof m.date === 'string' ? new Date(m.date) : m.date;
      const ageInMonths = Math.floor(
        (measurementDate.getTime() - birthDate.getTime()) / (1000 * 60 * 60 * 24 * 30)
      );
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
    this.formData.set({ ...current, type });
  }

  getValuePlaceholder(): string {
    const type = this.formData().type;
    if (type === 'weight') return '6000'; // grams
    if (type === 'headCircumference') return '42,0';
    return '65,5'; // height default example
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

  toggleFullScreenChart(): void {
    this.fullScreenChartOpen.set(!this.fullScreenChartOpen());
  }

  setChartPeriod(period: 'all' | 'last-3-months' | 'last-6-months' | 'last-12-months'): void {
    this.chartPeriod.set(period);
    this.chartOffset.set(0);
  }

  navigatePeriod(direction: 'prev' | 'next'): void {
    const current = this.chartOffset();
    if (direction === 'prev') {
      this.chartOffset.set(current + 1);
    } else if (direction === 'next' && current > 0) {
      this.chartOffset.set(current - 1);
    }
  }

  getCurrentPeriodLabel(): string {
    const offset = this.chartOffset();
    const period = this.chartPeriod();
    
    if (offset === 0) {
      if (period === 'all') return 'Tot istoricul';
      if (period === 'last-3-months') return 'Ultimele 3 luni';
      if (period === 'last-6-months') return 'Ultimele 6 luni';
      return 'Ultimul an';
    }
    
    // For measurements, offset navigation could shift the time window
    if (period === 'last-3-months') {
      return `Luni ${offset * 3}-${(offset + 1) * 3} în urmă`;
    }
    if (period === 'last-6-months') {
      return `Luni ${offset * 6}-${(offset + 1) * 6} în urmă`;
    }
    if (period === 'last-12-months') {
      return `An ${offset + 1} în urmă`;
    }
    return 'Tot istoricul';
  }
}
