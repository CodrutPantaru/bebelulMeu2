import { Component, Input, Output, EventEmitter, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BaseChartDirective } from 'ng2-charts';
import { Chart, ChartOptions, ChartType } from 'chart.js';

export type ChartPeriodType =
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'yearly'
  // Extended to support measurements custom windows
  | 'all'
  | 'last-3-months'
  | 'last-6-months'
  | 'last-12-months';

export interface ChartPeriodConfig {
  type: ChartPeriodType;
  label: string;
  icon: string;
}

export interface ChartData {
  labels: string[];
  datasets: any[];
}

@Component({
  selector: 'app-chart-view',
  standalone: true,
  imports: [CommonModule, BaseChartDirective],
  templateUrl: './chart-view.component.html',
  styleUrl: './chart-view.component.css'
})
export class ChartViewComponent {
  @Input() title: string = 'Grafic';
  @Input() subtitle: string = '';
  @Input() chartType: ChartType = 'bar';
  @Input() chartData!: ChartData;
  @Input() chartOptions!: ChartOptions;
  @Input() periods: ChartPeriodConfig[] = [
    { type: 'daily', label: 'Zilnic', icon: '📊' },
    { type: 'weekly', label: 'Săptămânal', icon: '📅' },
    { type: 'monthly', label: 'Lunar', icon: '📆' },
    { type: 'yearly', label: 'Anual', icon: '📈' }
  ];
  @Input() currentPeriod: ChartPeriodType = 'daily';
  @Input() currentOffset: number = 0;
  @Input() maxOffset: number = Number.POSITIVE_INFINITY;
  @Input() periodLabel: string = '';
  @Input() showNavigation: boolean = true;
  @Input() accentColor: 'blue' | 'emerald' | 'slate' = 'blue';

  @Output() periodChange = new EventEmitter<ChartPeriodType>();
  @Output() navigate = new EventEmitter<'prev' | 'next'>();
  @Output() fullScreenToggle = new EventEmitter<void>();

  fullScreenOpen = signal(false);
  isAnimating = signal(false);

  getAccentClasses(active: boolean): string {
    const colors = {
      blue: active ? 'bg-blue-600 text-white shadow-lg' : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
      emerald: active ? 'bg-emerald-600 text-white shadow-lg' : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
      slate: active ? 'bg-slate-600 text-white shadow-lg' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
    };
    return colors[this.accentColor];
  }

  getBgColorClass(): string {
    const colors = {
      blue: 'bg-blue-50',
      emerald: 'bg-emerald-50',
      slate: 'bg-slate-50'
    };
    return colors[this.accentColor];
  }

  getNavBgClass(): string {
    const colors = {
      blue: 'bg-blue-50',
      emerald: 'bg-emerald-50',
      slate: 'bg-slate-100'
    };
    return colors[this.accentColor];
  }

  getNavButtonClass(disabled: boolean): string {
    const base = 'px-2 md:px-4 py-1 md:py-2 rounded-lg font-bold text-xs md:text-sm transition-all active:scale-95 shadow-sm ';
    const activeStates = {
      blue: 'bg-white hover:bg-blue-50 text-slate-700',
      emerald: 'bg-white hover:bg-emerald-50 text-slate-700',
      slate: 'bg-white hover:bg-slate-100 text-slate-700'
    };
    const disabledClass = 'bg-slate-200 text-slate-400 cursor-not-allowed';
    return base + (disabled ? disabledClass : activeStates[this.accentColor]);
  }

  onPeriodChange(period: ChartPeriodType): void {
    this.periodChange.emit(period);
  }

  onNavigate(direction: 'prev' | 'next'): void {
    this.isAnimating.set(true);
    this.navigate.emit(direction);
    setTimeout(() => this.isAnimating.set(false), 300);
  }

  onFullScreenToggle(): void {
    this.fullScreenToggle.emit();
  }
}
