import { CommonModule, DOCUMENT } from '@angular/common';
import { Component, OnInit, computed, inject, signal, ViewChildren, QueryList, AfterViewInit, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { BaseChartDirective } from 'ng2-charts';
import { AuthService } from '../../services/auth.service';
import { Chart, ChartOptions, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, LineController, BarController } from 'chart.js';
import { StorageService } from '../../services/storage.service';
import { DiaperService, DiaperChange } from '../../services/diaper.service';
import { Header } from '../header/header';
import { PageFooterComponent } from '../page-footer/page-footer.component';
import { ModalLayoutComponent } from '../shared/modal-layout/modal-layout.component';
import { Subscription } from 'rxjs';

Chart.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, LineController, BarController);

@Component({
  selector: 'app-diaper-history',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TranslateModule, BaseChartDirective, Header, PageFooterComponent, ModalLayoutComponent],
  templateUrl: './diaper-history.component.html',
  styleUrl: './diaper-history.component.css'
})
export class DiaperHistoryComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChildren(BaseChartDirective) charts?: QueryList<BaseChartDirective>;
  
  fullScreenChartOpen = signal(false);
  chartPeriod = signal<'daily' | 'weekly' | 'monthly'>('daily');
  chartOffset = signal(0);
  lang = signal('ro');
  
  // Edit/delete state
  editingChange = signal<DiaperChange | null>(null);
  showEditModal = signal(false);
  showDeleteConfirm = signal(false);
  deleteChangeId = signal<string | null>(null);
  
  // Edit form
  editType = signal<'wet' | 'poop' | 'dry'>('wet');
  editNotes = signal('');
  editDiaperId = signal<string | null>(null);
  editConsumedFromStock = signal(false);
  
  private storage = inject(StorageService);
  private diaperService = inject(DiaperService);
  private router = inject(Router);
  private translate = inject(TranslateService);
  auth = inject(AuthService);
  private document = inject(DOCUMENT);
  private langSub?: Subscription;
  protected readonly Math = Math;

  get isDarkMode(): boolean {
    return this.document.documentElement.classList.contains('dark');
  }

  formatDate(timestamp: string): string {
    return new Date(timestamp).toLocaleString(this.lang(), {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  activeChild = computed(() => this.storage.getActiveChild());

  diaperChanges = computed(() => {
    const child = this.activeChild();
    if (!child) return [];
    return this.diaperService.getChangesByChild(child.id)();
  });

  chartData = computed(() => {
    const changes = this.diaperChanges();
    const period = this.chartPeriod();
    const offset = this.chartOffset();
    const lang = this.lang();

    return this.buildChartData(changes, period, offset, lang);
  });

  get chartOptions(): ChartOptions<'bar'> {
    const isDark = this.isDarkMode;
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          position: 'bottom',
          labels: {
            color: isDark ? '#e2e8f0' : '#334155'
          }
        },
        tooltip: {
          backgroundColor: isDark ? '#334155' : '#ffffff',
          titleColor: isDark ? '#f1f5f9' : '#0f172a',
          bodyColor: isDark ? '#e2e8f0' : '#334155',
          borderColor: isDark ? '#475569' : '#e2e8f0',
          borderWidth: 1,
          callbacks: {
            label: (context) => {
              const label = context.dataset.label || '';
              return this.translate.instant('diaperHistory.periods.tooltip', {
                label,
                value: context.parsed.y
              });
            }
          }
        }
      },
      scales: {
        x: {
          ticks: {
            color: isDark ? '#cbd5e1' : '#475569'
          },
          grid: {
            color: isDark ? '#334155' : '#e2e8f0'
          }
        },
        y: {
          beginAtZero: true,
          ticks: {
            stepSize: 1,
            color: isDark ? '#cbd5e1' : '#475569'
          },
          grid: {
            color: isDark ? '#334155' : '#e2e8f0'
          }
        }
      }
    };
  }

  ngOnInit(): void {
    if (!this.activeChild()) {
      this.router.navigate(['/']);
    }

    this.lang.set(this.translate.currentLang || 'ro');
    this.langSub = this.translate.onLangChange.subscribe(event => {
      this.lang.set(event.lang);
      setTimeout(() => this.updateCharts(), 50);
    });
  }

  ngAfterViewInit(): void {
    setTimeout(() => this.updateCharts(), 100);
  }

  updateCharts(): void {
    this.charts?.forEach(chart => chart.update());
  }

  ngOnDestroy(): void {
    this.langSub?.unsubscribe();
  }

  private buildChartData(changes: DiaperChange[], period: 'daily' | 'weekly' | 'monthly', offset: number, lang: string) {
    const now = new Date();
    let startDate: Date;
    let endDate: Date;
    let labels: string[] = [];
    const wetLabel = `💧 ${this.translate.instant('diaperHistory.changeTypes.wet')}`;
    const poopLabel = `💩 ${this.translate.instant('diaperHistory.changeTypes.poop')}`;
    const dryLabel = `✨ ${this.translate.instant('diaperHistory.changeTypes.dry')}`;

    if (period === 'daily') {
      endDate = new Date(now);
      endDate.setDate(endDate.getDate() - offset);
      startDate = new Date(endDate);
      startDate.setDate(startDate.getDate() - 6);
      
      for (let i = 0; i < 7; i++) {
        const d = new Date(startDate);
        d.setDate(d.getDate() + i);
        labels.push(d.toLocaleDateString(lang, { weekday: 'short' }));
      }
    } else if (period === 'weekly') {
      endDate = new Date(now);
      endDate.setDate(endDate.getDate() - (offset * 7));
      startDate = new Date(endDate);
      startDate.setDate(startDate.getDate() - 27);
      
      for (let i = 0; i < 4; i++) {
        const weekStart = new Date(startDate);
        weekStart.setDate(weekStart.getDate() + (i * 7));
        labels.push(this.translate.instant('diaperHistory.periods.weekLabel', { index: i + 1 }));
      }
    } else {
      endDate = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      endDate.setMonth(endDate.getMonth() + 1);
      endDate.setDate(0);
      startDate = new Date(endDate.getFullYear(), endDate.getMonth(), 1);
      
      const daysInMonth = new Date(endDate.getFullYear(), endDate.getMonth() + 1, 0).getDate();
      for (let i = 1; i <= daysInMonth; i++) {
        labels.push(i.toString());
      }
    }

    const wetData: number[] = new Array(labels.length).fill(0);
    const poopData: number[] = new Array(labels.length).fill(0);
    const dryData: number[] = new Array(labels.length).fill(0);

    changes.forEach(change => {
      const changeDate = new Date(change.timestamp);
      if (changeDate >= startDate && changeDate <= endDate) {
        let index = 0;

        if (period === 'daily') {
          index = Math.floor((changeDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
        } else if (period === 'weekly') {
          index = Math.floor((changeDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24 * 7));
        } else {
          index = changeDate.getDate() - 1;
        }

        if (index >= 0 && index < labels.length) {
          if (change.type === 'wet') wetData[index]++;
          else if (change.type === 'poop') poopData[index]++;
          else if (change.type === 'dry') dryData[index]++;
        }
      }
    });

    return {
      labels,
      datasets: [
        {
          label: wetLabel,
          data: wetData,
          backgroundColor: 'rgba(59, 130, 246, 0.6)',
          borderColor: 'rgb(59, 130, 246)',
          borderWidth: 1
        },
        {
          label: poopLabel,
          data: poopData,
          backgroundColor: 'rgba(245, 158, 11, 0.6)',
          borderColor: 'rgb(245, 158, 11)',
          borderWidth: 1
        },
        {
          label: dryLabel,
          data: dryData,
          backgroundColor: 'rgba(107, 114, 128, 0.6)',
          borderColor: 'rgb(107, 114, 128)',
          borderWidth: 1
        }
      ]
    };
  }

  setPeriod(period: 'daily' | 'weekly' | 'monthly'): void {
    this.chartPeriod.set(period);
    this.chartOffset.set(0);
    setTimeout(() => this.updateCharts(), 50);
  }

  previousPeriod(): void {
    this.chartOffset.update(v => v + 1);
    setTimeout(() => this.updateCharts(), 50);
  }

  nextPeriod(): void {
    if (this.chartOffset() > 0) {
      this.chartOffset.update(v => v - 1);
      setTimeout(() => this.updateCharts(), 50);
    }
  }

  canGoNext(): boolean {
    return this.chartOffset() > 0;
  }

  getPeriodLabel(): string {
    const period = this.chartPeriod();
    const offset = this.chartOffset();
    const now = new Date();

    if (period === 'daily') {
      const endDate = new Date(now);
      endDate.setDate(endDate.getDate() - offset);
      const startDate = new Date(endDate);
      startDate.setDate(startDate.getDate() - 6);
      return `${startDate.toLocaleDateString(this.lang(), { day: 'numeric', month: 'short' })} - ${endDate.toLocaleDateString(this.lang(), { day: 'numeric', month: 'short' })}`;
    } else if (period === 'weekly') {
      const endDate = new Date(now);
      endDate.setDate(endDate.getDate() - (offset * 7));
      const startDate = new Date(endDate);
      startDate.setDate(startDate.getDate() - 27);
      return `${startDate.toLocaleDateString(this.lang(), { day: 'numeric', month: 'short' })} - ${endDate.toLocaleDateString(this.lang(), { day: 'numeric', month: 'short' })}`;
    } else {
      const targetDate = new Date(now.getFullYear(), now.getMonth() - offset, 1);
        return targetDate.toLocaleDateString(this.lang(), { month: 'long', year: 'numeric' });
    }
  }

  getStats() {
    const changes = this.diaperChanges();
    const period = this.chartPeriod();
    const offset = this.chartOffset();
    
    const now = new Date();
    let startDate: Date;
    let endDate: Date;

    if (period === 'daily') {
      endDate = new Date(now);
      endDate.setDate(endDate.getDate() - offset);
      startDate = new Date(endDate);
      startDate.setDate(startDate.getDate() - 6);
    } else if (period === 'weekly') {
      endDate = new Date(now);
      endDate.setDate(endDate.getDate() - (offset * 7));
      startDate = new Date(endDate);
      startDate.setDate(startDate.getDate() - 27);
    } else {
      endDate = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      endDate.setMonth(endDate.getMonth() + 1);
      endDate.setDate(0);
      startDate = new Date(endDate.getFullYear(), endDate.getMonth(), 1);
    }

    const periodChanges = changes.filter(c => {
      const date = new Date(c.timestamp);
      return date >= startDate && date <= endDate;
    });

    const wet = periodChanges.filter(c => c.type === 'wet').length;
    const poop = periodChanges.filter(c => c.type === 'poop').length;
    const dry = periodChanges.filter(c => c.type === 'dry').length;
    const total = periodChanges.length;

    const days = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    const avgPerDay = total > 0 ? (total / days).toFixed(1) : '0';

    return {
      total,
      wet,
      poop,
      dry,
      avgPerDay
    };
  }

  openFullScreenChart(): void {
    this.fullScreenChartOpen.set(true);
    setTimeout(() => this.updateCharts(), 100);
  }

  closeFullScreenChart(): void {
    this.fullScreenChartOpen.set(false);
  }

  goBack(): void {
    this.router.navigate(['/']);
  }

  // Edit functionality
  onEditChange(change: DiaperChange): void {
    this.editingChange.set(change);
    this.editType.set(change.type);
    this.editNotes.set(change.notes || '');
    this.editDiaperId.set(change.diaperId || null);
    this.editConsumedFromStock.set(change.consumedFromStock);
    this.showEditModal.set(true);
  }

  saveEditedChange(): void {
    const change = this.editingChange();
    if (!change) return;

    this.diaperService.updateDiaperChange(change.id, {
      type: this.editType(),
      notes: this.editNotes(),
      diaperId: this.editDiaperId() || undefined,
      consumedFromStock: this.editConsumedFromStock()
    });

    this.closeEditModal();
  }

  closeEditModal(): void {
    this.showEditModal.set(false);
    this.editingChange.set(null);
  }

  // Delete functionality
  onDeleteChange(changeId: string): void {
    this.deleteChangeId.set(changeId);
    this.showDeleteConfirm.set(true);
  }

  confirmDelete(): void {
    const id = this.deleteChangeId();
    if (!id) return;
    
    this.diaperService.deleteDiaperChange(id);
    this.closeDeleteConfirm();
  }

  closeDeleteConfirm(): void {
    this.showDeleteConfirm.set(false);
    this.deleteChangeId.set(null);
  }

  goToUpgrade(): void {
    const current = this.router.url || '/diaper-history';
    if (!this.auth.user()) {
      this.router.navigate(['/login'], { queryParams: { from: current } });
      return;
    }
    this.router.navigate(['/upgrade'], { queryParams: { from: current } });
  }

  // Get available diapers for active child
  availableDiapers = computed(() => {
    const child = this.activeChild();
    if (!child) return [];
    return this.diaperService.allDiapers().filter(d => 
      (d.usedBy || []).includes(child.id)
    );
  });
}
