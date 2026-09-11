import { CommonModule } from '@angular/common';
import {
  Component,
  inject,
  signal,
  computed,
  OnInit,
  OnDestroy,
  DOCUMENT,
  ViewChildren,
  QueryList,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { BaseChartDirective } from 'ng2-charts';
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
import { Header } from '../../components/header/header';

import { PageFooterComponent } from '../../components/page-footer/page-footer.component';
import { ModalService } from '../../services/modal.service';
import { AuthService } from '../../services/auth.service';
import { StorageService } from '../../services/storage.service';
import { TemperatureService } from '../../services/temperature.service';
import { Temperature } from '../../models/temperature.model';
import { ToastService } from '../../services/toast.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { ModalLayoutComponent } from '../../components/shared/modal-layout/modal-layout.component';
import {
  HistoryListComponent,
  HistoryListConfig,
} from '../../components/shared/history-list/history-list.component';
import { AnalyticsService } from '../../services/analytics.service';
@Component({
  selector: 'app-temperature',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    Header,
    TranslatePipe,
    HistoryListComponent,
    PageFooterComponent,
    ModalLayoutComponent,
    BaseChartDirective,
  ],
  templateUrl: './temperature.component.html',
  styleUrls: ['./temperature.component.css'],
})
export class TemperatureComponent implements OnInit, OnDestroy {
  @ViewChildren(BaseChartDirective) charts?: QueryList<BaseChartDirective>;
  auth = inject(AuthService);
  private storage = inject(StorageService);
  temperatureService = inject(TemperatureService);
  private toast = inject(ToastService);
  private translate = inject(TranslateService);
  modal = inject(ModalService);
  private destroy$ = new Subject<void>();
  private document = inject(DOCUMENT);
  private analytics = inject(AnalyticsService);

  get isDarkMode(): boolean {
    return this.document.documentElement.classList.contains('dark');
  }

  selectedUnit = signal<'C' | 'F' | 'K'>('C');
  inputTemperature = signal<number>(37.0);
  selectedDate = signal<string>(new Date().toISOString().split('T')[0]);
  selectedTime = signal<string>(new Date().toTimeString().slice(0, 5));
  notes = signal<string>('');
  addTemperatureModal = signal<boolean>(false);

  activeChild = computed(() => this.storage.getActiveChild());
  temperatures = computed(() => {
    const child = this.activeChild();
    if (!child) return [];
    return this.temperatureService.getTemperaturesByChild(child.id)();
  });

  // Temperature bar configuration
  minTemp = 35.0;
  maxTemp = 42.0;
  normalTemp = 37.0;

  // Temperature ranges for color coding (in Celsius)
  lowTemp = 36.0;
  highTemp = 38.0;
  veryHighTemp = 39.0;

  // Available units for template
  units: ('C' | 'F' | 'K')[] = ['C', 'F', 'K'];

  // Drag state
  private isDragging = false;

  // Edit state
  editingId = signal<string | null>(null);
  editValue = signal<number>(37.0);
  editDate = signal<string>(this.getLocalDate());
  editTime = signal<string>(this.getLocalTime());
  editNotes = signal<string>('');

  // History config
  historyConfig: HistoryListConfig = {
    title: 'temperature.history',
    emptyIcon: '🌡️',
    emptyMessage: 'temperature.noRecords',
    emptySubtitle: 'temperature.addFirst',
  };

  // Chart data (full history)
  chartData = computed(() => {
    const temps = this.temperatures();
    return [...temps].reverse().map((t) => t.value);
  });

  chartLabels = computed(() => {
    const temps = this.temperatures();
    return [...temps].reverse().map((t) => {
      const date = new Date(t.date);
      const dateStr = date.toLocaleDateString(this.translate.currentLang || 'ro', {
        month: 'short',
        day: 'numeric',
      });
      const timeStr = date.toLocaleTimeString(this.translate.currentLang || 'ro', {
        hour: '2-digit',
        minute: '2-digit',
      });
      return `${dateStr} ${timeStr}`;
    });
  });

  chartDatasets = computed(() => [
    {
      data: this.chartData(),
      label: this.translate.instant('temperature.chart.temperature'),
      borderColor: 'rgb(239, 68, 68)',
      backgroundColor: 'rgba(239, 68, 68, 0.1)',
      tension: 0.4,
      fill: true,
    },
    {
      data: new Array(this.chartData().length).fill(37),
      label: this.translate.instant('temperature.chart.normal'),
      borderColor: 'rgb(16, 185, 129)',
      borderDash: [5, 5],
      pointRadius: 0,
      tension: 0,
    },
    {
      data: new Array(this.chartData().length).fill(38),
      label: this.translate.instant('temperature.chart.fever'),
      borderColor: 'rgb(251, 146, 60)',
      borderDash: [5, 5],
      pointRadius: 0,
      tension: 0,
    },
  ]);

  chartOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: 'bottom',
      },
      tooltip: {
        callbacks: {
          label: (context) => {
            const value = context.parsed.y?.toFixed(1) ?? '0';
            return `${context.dataset.label}: ${value}°C`;
          },
        },
      },
      zoom: {
        zoom: {
          wheel: { enabled: true },
          pinch: { enabled: true },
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
        beginAtZero: false,
        min: 35,
        max: 42,
        ticks: {
          callback: (value) => `${value}°C`,
        },
        title: {
          display: true,
          text: this.translate.instant('temperature.chart.yAxisLabel'),
        },
      },
      x: {
        title: {
          display: false,
        },
      },
    },
  };

  constructor() {
    // Register Chart.js components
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
  }

  ngOnInit(): void {
    setTimeout(() => window.scrollTo(0, 0), 500);
    // SeupdateHistoryTitle();

    // Subscribe to language changes
    this.translate.onLangChange
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.updateHistoryTitle());
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private updateHistoryTitle(): void {
    this.historyConfig.title = this.translate.instant('temperature.history');
  }

  getTemperatureInCurrentUnit(celsius: number): number {
    return this.temperatureService.convertTemperature(celsius, 'C', this.selectedUnit());
  }

  convertToDisplayValue(celsius: number): number {
    return this.getTemperatureInCurrentUnit(celsius);
  }

  getBarPosition(): number {
    const temp = this.inputTemperature();
    const unit = this.selectedUnit();

    // Convert to Celsius for calculation
    const celsiusValue = this.temperatureService.convertTemperature(temp, unit, 'C');

    // Clamp between min and max
    const clamped = Math.max(this.minTemp, Math.min(this.maxTemp, celsiusValue));

    // Calculate percentage (inverted because bar goes from top to bottom)
    const percentage = ((clamped - this.minTemp) / (this.maxTemp - this.minTemp)) * 100;
    return percentage;
  }

  getBarColor(): string {
    const temp = this.inputTemperature();
    const unit = this.selectedUnit();
    const celsiusValue = this.temperatureService.convertTemperature(temp, unit, 'C');

    if (celsiusValue < this.lowTemp) return '#60a5fa'; // blue - low
    if (celsiusValue < this.normalTemp) return '#34d399'; // green - normal low
    if (celsiusValue < this.highTemp) return '#10b981'; // green - normal
    if (celsiusValue < this.veryHighTemp) return '#fb923c'; // orange - elevated
    return '#ef4444'; // red - high fever
  }

  onBarClick(event: MouseEvent): void {
    this.updateTemperatureFromPosition(event.currentTarget as HTMLElement, event.clientY);
  }

  onBarMouseDown(event: MouseEvent): void {
    this.isDragging = true;
    event.preventDefault();
  }

  onBarMouseMove(event: MouseEvent): void {
    if (!this.isDragging) return;
    this.updateTemperatureFromPosition(event.currentTarget as HTMLElement, event.clientY);
  }

  onBarMouseUp(): void {
    this.isDragging = false;
  }

  onBarTouchStart(event: TouchEvent): void {
    this.isDragging = true;
    event.preventDefault();
  }

  onBarTouchMove(event: TouchEvent): void {
    if (!this.isDragging || event.touches.length === 0) return;
    const touch = event.touches[0];
    this.updateTemperatureFromPosition(event.currentTarget as HTMLElement, touch.clientY);
  }

  onBarTouchEnd(): void {
    this.isDragging = false;
  }

  private updateTemperatureFromPosition(bar: HTMLElement, clientY: number): void {
    const rect = bar.getBoundingClientRect();
    const y = clientY - rect.top;
    const percentage = Math.max(0, Math.min(100, (y / rect.height) * 100));

    // Convert percentage to temperature in Celsius (inverted)
    const celsiusValue = this.minTemp + ((100 - percentage) / 100) * (this.maxTemp - this.minTemp);

    // Convert to selected unit
    const unitValue = this.temperatureService.convertTemperature(
      celsiusValue,
      'C',
      this.selectedUnit()
    );
    this.inputTemperature.set(Number(unitValue.toFixed(1)));
  }

  changeUnit(unit: 'C' | 'F' | 'K'): void {
    const currentCelsius = this.temperatureService.convertTemperature(
      this.inputTemperature(),
      this.selectedUnit(),
      'C'
    );
    this.selectedUnit.set(unit);
    const newValue = this.temperatureService.convertTemperature(currentCelsius, 'C', unit);
    this.inputTemperature.set(Number(newValue.toFixed(1)));
  }

  incrementTemperature(delta: number): void {
    this.inputTemperature.update((val) => Number((val + delta).toFixed(1)));
  }

  saveTemperature(): void {
    const child = this.activeChild();
    if (!child) {
      this.toast.error(this.translate.instant('common.noActiveChild'));
      return;
    }

    // Convert to Celsius for storage
    const celsiusValue = this.temperatureService.convertTemperature(
      this.inputTemperature(),
      this.selectedUnit(),
      'C'
    );

    const dateTime = new Date(`${this.selectedDate()}T${this.selectedTime()}`);

    this.temperatureService.addTemperature({
      childId: child.id,
      value: celsiusValue,
      unit: this.selectedUnit(),
      date: dateTime,
      notes: this.notes() || undefined,
    });
    this.analytics.trackCoreAction('temperature_logged', 'temperature');

    this.toast.success(this.translate.instant('temperature.saved'));

    // Reset form
    this.inputTemperature.set(37.0);
    this.selectedDate.set(new Date().toISOString().split('T')[0]);
    this.selectedTime.set(new Date().toTimeString().slice(0, 5));
    this.notes.set('');
  }

  async deleteTemperature(id: string): Promise<void> {
    const confirmed = await this.modal.openConfirm(
      this.translate.instant('common.confirm'),
      this.translate.instant('temperature.confirmDelete'),
      this.translate.instant('common.delete'),
      this.translate.instant('common.cancel')
    );

    if (!confirmed) return;

    this.temperatureService.deleteTemperature(id);
    this.toast.success(this.translate.instant('temperature.deleted'));
  }

  onHistoryEdit(temp: Temperature): void {
    this.startEdit(temp);
  }

  onHistoryDelete(id: string): void {
    void this.deleteTemperature(id);
  }

  startEdit(temp: Temperature): void {
    const displayValue = this.temperatureService.convertTemperature(
      temp.value,
      'C',
      this.selectedUnit()
    );
    this.editingId.set(temp.id);
    this.editValue.set(displayValue);

    // Extract date and time in local timezone to avoid UTC shift
    const year = temp.date.getFullYear();
    const month = String(temp.date.getMonth() + 1).padStart(2, '0');
    const day = String(temp.date.getDate()).padStart(2, '0');
    const hours = String(temp.date.getHours()).padStart(2, '0');
    const minutes = String(temp.date.getMinutes()).padStart(2, '0');

    this.editDate.set(`${year}-${month}-${day}`);
    this.editTime.set(`${hours}:${minutes}`);
    this.editNotes.set(temp.notes || '');
  }

  cancelEdit(): void {
    this.editingId.set(null);
  }

  saveEdit(id: string): void {
    const celsiusValue = this.temperatureService.convertTemperature(
      this.editValue(),
      this.selectedUnit(),
      'C'
    );
    const dateTime = new Date(`${this.editDate()}T${this.editTime()}`);

    this.temperatureService.updateTemperature(id, {
      value: celsiusValue,
      unit: this.selectedUnit(),
      date: dateTime,
      notes: this.editNotes() || undefined,
    });

    this.toast.success(this.translate.instant('temperature.updated'));
    this.editingId.set(null);
  }

  getTemperatureStatus(celsius: number): string {
    if (celsius < this.lowTemp) return this.translate.instant('temperature.statusLow');
    if (celsius < this.normalTemp) return this.translate.instant('temperature.statusNormalLow');
    if (celsius < this.highTemp) return this.translate.instant('temperature.statusNormal');
    if (celsius < this.veryHighTemp) return this.translate.instant('temperature.statusElevated');
    return this.translate.instant('temperature.statusFever');
  }

  getStatusColor(celsius: number): string {
    if (celsius < this.lowTemp) return 'text-blue-500';
    if (celsius < this.normalTemp) return 'text-green-400';
    if (celsius < this.highTemp) return 'text-green-500';
    if (celsius < this.veryHighTemp) return 'text-orange-500';
    return 'text-red-500';
  }

  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString(this.translate.currentLang || 'ro', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  getUnitSymbol(): string {
    const unit = this.selectedUnit();
    return unit === 'C' ? '°C' : unit === 'F' ? '°F' : 'K';
  }

  scrollToForm(): void {
    const formElement = document.querySelector('[id="temperature-input-card"]');
    if (formElement) {
      formElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  private getLocalDate(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private getLocalTime(): string {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  }

  openModal(): void {
    this.editingId.set(null);
    this.addTemperatureModal.set(true);
  }

  closeModal(): void {
    this.addTemperatureModal.set(false);
    this.editingId.set(null);
    this.resetForm();
  }

  private resetForm(): void {
    this.inputTemperature.set(37.0);
    this.selectedDate.set(new Date().toISOString().split('T')[0]);
    this.selectedTime.set(new Date().toTimeString().slice(0, 5));
    this.notes.set('');
  }

  resetChartZoom(): void {
    this.charts?.forEach((chart) => chart.chart?.resetZoom());
  }
}
