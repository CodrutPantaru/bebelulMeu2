import { Component, Input, Output, EventEmitter, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BaseChartDirective } from 'ng2-charts';
import { Chart, ChartOptions, ChartType } from 'chart.js';

export type ChartPeriodType = 'daily' | 'weekly' | 'monthly' | 'yearly';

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
  @Input() periodLabel: string = '';
  @Input() showNavigation: boolean = true;
  @Input() accentColor: 'blue' | 'emerald' | 'slate' = 'blue';

  @Output() periodChange = new EventEmitter<ChartPeriodType>();
  @Output() navigate = new EventEmitter<'prev' | 'next'>();
  @Output() fullScreenToggle = new EventEmitter<void>();

  fullScreenOpen = signal(false);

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

  onPeriodChange(period: ChartPeriodType): void {
    this.periodChange.emit(period);
  }

  onNavigate(direction: 'prev' | 'next'): void {
    this.navigate.emit(direction);
  }

  onFullScreenToggle(): void {
    this.fullScreenToggle.emit();
  }
}
