import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { signal, computed, effect } from '@angular/core';
import { StorageService } from '../../services/storage.service';
import { MeasurementService } from '../../services/measurement.service';
import { ModalService } from '../../services/modal.service';
import { WHOPercentileService } from '../../services/who-percentile.service';
import { Measurement, MEASUREMENT_CATEGORIES } from '../../models/measurement.model';
import { BaseChartDirective } from 'ng2-charts';
import { Chart, ChartOptions, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, LineController } from 'chart.js';
import { Header } from '../header/header';

// Register required Chart.js components once for this standalone component
Chart.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, LineController);

@Component({
  selector: 'app-measurements',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, Header, BaseChartDirective],
  templateUrl: './measurements.component.html',
  styleUrl: './measurements.component.css'
})
export class MeasurementsComponent implements OnInit {
  
  constructor(
    private storageService: StorageService,
    private measurementService: MeasurementService,
    private modalService: ModalService,
    private whoService: WHOPercentileService,
    private router: Router
  ) {}

  activeChild = computed(() => this.storageService.getActiveChild());
  measurements = computed(() => this.measurementService.getAllMeasurements());
  
  selectedType = signal<'height' | 'weight' | 'headCircumference'>('height');
  showAddForm = signal(false);
  modalOpen = signal(false);
  
  formData = signal({
    type: 'height' as 'height' | 'weight' | 'headCircumference',
    value: '',
    date: new Date().toISOString().split('T')[0],
    notes: ''
  });

  measurementCategories = MEASUREMENT_CATEGORIES;

  // Chart signals
  chartLabels = computed(() => {
    const child = this.activeChild();
    if (!child) return [];
    
    const childMeasurements = this.measurementService.getMeasurementsByType(child.id, this.selectedType())();
    return childMeasurements.map(m => new Date(m.date).toLocaleDateString('ro-RO'));
  });

  chartData = computed(() => {
    const child = this.activeChild();
    if (!child) return [];
    
    const childMeasurements = this.measurementService.getMeasurementsByType(child.id, this.selectedType())();
    return childMeasurements.map(m => m.value);
  });

  chartDatasets = computed(() => this.getChartDatasets());

  getChartDatasets() {
    const child = this.activeChild();
    if (!child) return [];

    const measurements = this.measurementService
      .getMeasurementsByType(child.id, this.selectedType())();

    if (measurements.length === 0) return [];

    // Build WHO percentile series for each measurement age (avoids flat lines)
    const p97 = measurements.map(m => this.whoService.getPercentiles(this.selectedType(), m.ageInMonths, child.sex)?.p97 ?? null);
    const p50 = measurements.map(m => this.whoService.getPercentiles(this.selectedType(), m.ageInMonths, child.sex)?.p50 ?? null);
    const p3 = measurements.map(m => this.whoService.getPercentiles(this.selectedType(), m.ageInMonths, child.sex)?.p3 ?? null);

    const datasets: any[] = [
      {
        label: this.getCategoryLabel(this.selectedType()),
        data: measurements.map(m => m.value),
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        borderWidth: 3,
        tension: 0.4,
        fill: true,
        pointRadius: 6,
        pointBackgroundColor: 'rgb(59, 130, 246)',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointHoverRadius: 8
      },
      {
        label: 'P97 (OMS)',
        data: p97,
        borderColor: 'rgba(239, 68, 68, 0.6)',
        borderWidth: 2,
        borderDash: [5, 5],
        fill: false,
        pointRadius: 0,
        tension: 0
      },
      {
        label: 'P50 (OMS)',
        data: p50,
        borderColor: 'rgba(107, 114, 128, 0.6)',
        borderWidth: 2,
        borderDash: [5, 5],
        fill: false,
        pointRadius: 0,
        tension: 0
      },
      {
        label: 'P3 (OMS)',
        data: p3,
        borderColor: 'rgba(59, 130, 246, 0.6)',
        borderWidth: 2,
        borderDash: [5, 5],
        fill: false,
        pointRadius: 0,
        tension: 0
      }
    ];

    return datasets;
  }

  chartOptions: ChartOptions = {
    responsive: true,
    maintainAspectRatio: true,
    plugins: {
      legend: {
        display: true,
        labels: {
          color: '#475569',
          font: { weight: 'bold', size: 12 }
        }
      }
    },
    scales: {
      y: {
        beginAtZero: false,
        ticks: { color: '#64748b', font: { size: 11 } },
        grid: { color: 'rgba(100, 116, 139, 0.1)' }
      },
      x: {
        ticks: { color: '#64748b', font: { size: 11 } },
        grid: { color: 'rgba(100, 116, 139, 0.1)' }
      }
    }
  };

  ngOnInit(): void {
    // Guard: redirect if no active child
    const child = this.storageService.getActiveChild();
    if (!child) {
      this.router.navigate(['/']);
    }
    console.log('MeasurementsComponent initialized', {
      activeChild: child,
      allMeasurements: this.measurements(),
      childMeasurements: child ? this.measurementService.getMeasurementsByChild(child.id)() : []
    });
  }

  goBack(): void {
    this.router.navigate(['/']);
  }

  toggleAddForm(): void {
    // Deprecated inline form toggle — open modal instead
    this.modalOpen.update(v => !v);
    if (this.modalOpen()) {
      this.formData.update(current => ({ ...current, type: this.selectedType() }));
    } else {
      this.resetForm();
    }
  }

  resetForm(): void {
    this.formData.set({
      type: this.selectedType() ?? 'height',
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
      alert('Introduceți o valoare validă');
      return;
    }

    const birthDate = new Date(child.birthDate);
    const measurementDate = new Date(form.date);
    const ageInMonths = Math.floor(
      (measurementDate.getTime() - birthDate.getTime()) / (1000 * 60 * 60 * 24 * 30)
    );

    this.measurementService.addMeasurement({
      childId: child.id,
      type: form.type as 'height' | 'weight' | 'headCircumference',
      value,
      date: measurementDate,
      notes: form.notes,
      ageInMonths
    });

    this.resetForm();
    this.modalOpen.set(false);
  }

  openModal(): void {
    this.modalOpen.set(true);
    this.formData.update(current => ({ ...current, type: this.selectedType() }));
  }

  closeModal(): void {
    this.modalOpen.set(false);
  }

  deleteMeasurement(id: string, event: Event): void {
    event.stopPropagation();
    if (confirm('Sigur doriți să ștergeți această măsurare?')) {
      this.measurementService.deleteMeasurement(id);
    }
  }

  getChildMeasurements() {
    const child = this.activeChild();
    if (!child) return [];
    
    return this.measurementService
      .getMeasurementsByChild(child.id)()
      .filter(m => m.type === this.selectedType());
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

  updateFormType(type: 'height' | 'weight' | 'headCircumference'): void {
    const current = this.formData();
    this.formData.set({ ...current, type });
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
}
