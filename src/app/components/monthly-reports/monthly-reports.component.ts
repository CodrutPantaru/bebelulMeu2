import { Component, OnInit, inject, DOCUMENT, AfterViewInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { signal, computed, effect } from '@angular/core';
import { StorageService } from '../../services/storage.service';
import { MeasurementService } from '../../services/measurement.service';
import { SleepService } from '../../services/sleep.service';
import { FeedingService } from '../../services/feeding.service';
import { DiaperService, DiaperChange } from '../../services/diaper.service';
import { TreatmentService } from '../../services/treatment.service';
import { ToastService } from '../../services/toast.service';
import { Header } from '../header/header';
import { PageFooterComponent } from '../page-footer/page-footer.component';
import { ModalLayoutComponent } from '../shared/modal-layout/modal-layout.component';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { Chart, ChartConfiguration, registerables } from 'chart.js';

// Register Chart.js components
Chart.register(...registerables);

@Component({
  selector: 'app-monthly-reports',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, Header, PageFooterComponent, TranslateModule, HttpClientModule],
  templateUrl: './monthly-reports.component.html',
  styleUrl: './monthly-reports.component.css'
})
export class MonthlyReportsComponent implements OnInit, AfterViewInit {
  private storage = inject(StorageService);
  private measurementService = inject(MeasurementService);
  private sleepService = inject(SleepService);
  private feedingService = inject(FeedingService);
  private diaperService = inject(DiaperService);
  private treatmentService = inject(TreatmentService);
  private toastService = inject(ToastService);
  private router = inject(Router);
  private translate = inject(TranslateService);
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private route = inject(ActivatedRoute);
  private document = inject(DOCUMENT);

  // WHO percentile data loaded from assets (0–36 months)
  private whoData: {
    weight?: { male: Array<any>; female: Array<any> };
    height?: { male: Array<any>; female: Array<any> };
    headCircumference?: { male: Array<any>; female: Array<any> };
  } = {};

  get isDarkMode(): boolean {
    return this.document.documentElement.classList.contains('dark');
  }

  selectedMonth = signal<Date>(new Date());
  isExporting = signal<boolean>(false);
  
  activeChild = computed(() => this.storage.getActiveChild());
  
  childAge = computed(() => {
    const child = this.activeChild();
    if (!child) return 0;
    const birthDate = new Date(child.birthDate);
    const now = new Date();
    return Math.floor((now.getTime() - birthDate.getTime()) / (1000 * 60 * 60 * 24 * 30));
  });

  monthlyMeasurements = computed(() => {
    const child = this.activeChild();
    if (!child) return [];
    const month = this.selectedMonth();
    const allMeasurements = this.measurementService.getAllMeasurements()();
    return allMeasurements
      .filter(m => m.childId === child.id && 
                   new Date(m.date).getMonth() === month.getMonth() &&
                   new Date(m.date).getFullYear() === month.getFullYear())
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  });

  monthlySleep = computed(() => {
    const child = this.activeChild();
    if (!child) return [];
    const month = this.selectedMonth();
    const allSleep = this.sleepService.getAllSleep();
    return allSleep
      .filter(s => s.childId === child.id &&
                   new Date(s.date || new Date()).getMonth() === month.getMonth() &&
                   new Date(s.date || new Date()).getFullYear() === month.getFullYear())
      .sort((a, b) => new Date(b.date || new Date()).getTime() - new Date(a.date || new Date()).getTime());
  });

  monthlyFeeding = computed(() => {
    const child = this.activeChild();
    if (!child) return [];
    const month = this.selectedMonth();
    const allFeeding = this.feedingService.exportData();
    return allFeeding
      .filter(f => f.childId === child.id &&
                   new Date(f.timestamp).getMonth() === month.getMonth() &&
                   new Date(f.timestamp).getFullYear() === month.getFullYear())
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  });

  monthlyDiapers = computed(() => {
    const child = this.activeChild();
    if (!child) return [];
    const month = this.selectedMonth();
    const allDiaperChanges = this.diaperService.getChangesByChild(child.id)();
    return allDiaperChanges
      .filter((d: DiaperChange) => new Date(d.timestamp).getMonth() === month.getMonth() &&
                   new Date(d.timestamp).getFullYear() === month.getFullYear())
      .sort((a: DiaperChange, b: DiaperChange) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  });

  monthlyTreatments = computed(() => {
    const child = this.activeChild();
    if (!child) return [];
    const month = this.selectedMonth();
    const allTreatments = this.treatmentService.getTreatmentsByChild(child.id)();
    const allDoses = this.treatmentService.allDoses();
    
    return allTreatments
      .filter(t => {
        const treatmentDoses = allDoses.filter(d => d.treatmentId === t.id);
        if (treatmentDoses.length === 0) return false;
        return treatmentDoses.some(d => {
          const doseDate = new Date(d.takenAt);
          return doseDate.getMonth() === month.getMonth() && doseDate.getFullYear() === month.getFullYear();
        });
      })
      .map(t => ({
        ...t,
        dosesForMonth: allDoses.filter(d => {
          const doseDate = new Date(d.takenAt);
          return d.treatmentId === t.id && 
                 doseDate.getMonth() === month.getMonth() && 
                 doseDate.getFullYear() === month.getFullYear();
        })
      }))
      .sort((a, b) => {
        const aDate = new Date((a.dosesForMonth?.[0]?.takenAt) || 0);
        const bDate = new Date((b.dosesForMonth?.[0]?.takenAt) || 0);
        return bDate.getTime() - aDate.getTime();
      });
  });

  monthlyStats = computed(() => {
    const measurements = this.monthlyMeasurements();
    const sleep = this.monthlySleep();
    const feeding = this.monthlyFeeding();
    const diapers = this.monthlyDiapers();

    const totalSleepMinutes = sleep.reduce((sum, s) => sum + (s.duration || 0), 0);
    const totalSleepHours = (totalSleepMinutes / 60).toFixed(1);
    
    const totalFeedingMl = feeding.reduce((sum, f) => sum + (f.volumeMl || 0), 0);
    const feedingCount = feeding.length;
    const avgFeedingMl = feedingCount > 0 ? (totalFeedingMl / feedingCount).toFixed(0) : 0;

    const wetDiapers = diapers.filter((d: DiaperChange) => d.type === 'wet').length;
    const dirtyDiapers = diapers.filter((d: DiaperChange) => d.type === 'poop').length;

    return {
      totalMeasurements: measurements.length,
      totalSleepHours,
      totalFeedingMl: totalFeedingMl.toFixed(0),
      avgFeedingMl,
      feedingCount,
      wetDiapers,
      dirtyDiapers,
      totalDiapers: diapers.length
    };
  });

  // Separate measurements by type
  weightMeasurements = computed(() => {
    return this.monthlyMeasurements().filter(m => m.type === 'weight');
  });

  heightMeasurements = computed(() => {
    return this.monthlyMeasurements().filter(m => m.type === 'height');
  });

  headCircumferenceMeasurements = computed(() => {
    return this.monthlyMeasurements().filter(m => m.type === 'headCircumference');
  });

  private charts: { [key: string]: Chart } = {};

  constructor() {
    // Recreate charts when month changes
    effect(() => {
      // Trigger on month change
      this.selectedMonth();
      // Recreate charts after a short delay
      setTimeout(() => {
        this.createMeasurementChart('weightChart', 'weight');
        this.createMeasurementChart('heightChart', 'height');
        this.createMeasurementChart('headChart', 'headCircumference');
      }, 100);
    });
  }

  ngOnInit() {
    // Get child ID from query params or use active child
    this.route.queryParams.subscribe(params => {
      if (params['childId']) {
        this.storage.setActiveChild(params['childId']);
      }
    });

    if (!this.activeChild()) {
      this.router.navigate(['/']);
    }

    // Load WHO LMS datasets from assets/WHOData and build percentiles for 0–36 months
    forkJoin({
      weight: this.http.get('/assets/WHOData/weianthro.txt', { responseType: 'text' }),
      height: this.http.get('/assets/WHOData/lenanthro.txt', { responseType: 'text' }),
      head: this.http.get('/assets/WHOData/hcanthro.txt', { responseType: 'text' })
    }).subscribe({
      next: (res) => {
        const parse = (text: string): WhoRow[] => {
          const lines = text.trim().split(/\r?\n/);
          const header = lines[0].split(/\t|\s+/);
          const idx = {
            sex: header.indexOf('sex'),
            age: header.indexOf('age'),
            l: header.indexOf('l'),
            m: header.indexOf('m'),
            s: header.indexOf('s')
          };
          return lines.slice(1).map(line => {
            const parts = line.split(/\t|\s+/);
            const sexVal: 'male' | 'female' = parts[idx.sex] === '1' ? 'male' : 'female';
            const row: WhoRow = {
              sex: sexVal,
              age: Number(parts[idx.age]),
              l: Number(parts[idx.l]),
              m: Number(parts[idx.m]),
              s: Number(parts[idx.s])
            };
            return row;
          });
        };

        const computeVal = (l: number, m: number, s: number, z: number) => {
          if (l !== 0) {
            return m * Math.pow(1 + l * s * z, 1 / l);
          } else {
            return m * Math.exp(s * z);
          }
        };

        type WhoRow = { sex: 'male' | 'female'; age: number; l: number; m: number; s: number };
        const buildPercentiles = (rows: WhoRow[]) => {
          const percentilesZ = {
            p3: -1.8807936081512509,
            p15: -1.0364333894937898,
            p50: 0,
            p85: 1.0364333894937898,
            p97: 1.8807936081512509,
            p100: 3.0 // approximate upper bound
          } as const;
          const bySex: { male: any[]; female: any[] } = { male: [], female: [] };
          rows.forEach((r: WhoRow) => {
            if (r.age <= 36) {
              const entry: any = { month: r.age };
              for (const key of Object.keys(percentilesZ)) {
                const z = (percentilesZ as any)[key];
                entry[key] = computeVal(r.l, r.m, r.s, z);
              }
              const sexKey: 'male' | 'female' = r.sex;
              bySex[sexKey].push(entry);
            }
          });
          // Ensure sorted by month
          bySex.male.sort((a, b) => a.month - b.month);
          bySex.female.sort((a, b) => a.month - b.month);
          return bySex;
        };

        const weightRows = parse(res.weight);
        const heightRows = parse(res.height);
        const headRows = parse(res.head);

        this.whoData = {
          weight: buildPercentiles(weightRows),
          height: buildPercentiles(heightRows),
          headCircumference: buildPercentiles(headRows)
        };

        // Recreate charts to include WHO overlays after data loads
        setTimeout(() => {
          this.createMeasurementChart('weightChart', 'weight');
          this.createMeasurementChart('heightChart', 'height');
          this.createMeasurementChart('headChart', 'headCircumference');
        }, 50);
      },
      error: () => {
        // Silent fail; charts will render without WHO overlays
        this.whoData = {};
      }
    });
  }

  previousMonth() {
    const current = this.selectedMonth();
    const prev = new Date(current.getFullYear(), current.getMonth() - 1, 1);
    this.selectedMonth.set(prev);
  }

  nextMonth() {
    const current = this.selectedMonth();
    const next = new Date(current.getFullYear(), current.getMonth() + 1, 1);
    const now = new Date();
    if (next <= now) {
      this.selectedMonth.set(next);
    }
  }

  async exportToPDF() {
    const child = this.activeChild();
    if (!child) {
      this.toastService.error(this.translate.instant('monthlyReports.errors.selectChild'));
      return;
    }

    this.isExporting.set(true);
    try {
      // Recreate charts to ensure they're fresh
      this.createMeasurementChart('weightChart', 'weight');
      this.createMeasurementChart('heightChart', 'height');
      this.createMeasurementChart('headChart', 'headCircumference');
      
      // Wait for charts to render
      await new Promise(resolve => setTimeout(resolve, 500));

      const element = this.document.querySelector('.report-content') as HTMLElement;
      if (!element) {
        throw new Error('Report content not found');
      }

      // Clone element for PDF to avoid affecting the visible page
      const clonedElement = element.cloneNode(true) as HTMLElement;
      
      // Convert canvas charts to images in the cloned element
      const canvases = element.querySelectorAll('canvas');
      const clonedCanvases = clonedElement.querySelectorAll('canvas');
      
      canvases.forEach((canvas, index) => {
        try {
          const imgData = canvas.toDataURL('image/png');
          const img = this.document.createElement('img');
          img.src = imgData;
          img.style.width = '100%';
          img.style.maxHeight = '280px';
          if (clonedCanvases[index] && clonedCanvases[index].parentNode) {
            clonedCanvases[index].parentNode!.replaceChild(img, clonedCanvases[index]);
          }
        } catch (e) {
          console.error('Error converting canvas to image:', e);
        }
      });
      
      // Inject a safe style reset so html2canvas does not try to parse oklch colors
      const pdfStyleReset = this.document.createElement('style');
      pdfStyleReset.textContent = `
        * {
          color: #1f2937 !important;
          background-color: #ffffff !important;
          border-color: #e5e7eb !important;
          box-shadow: none !important;
          text-shadow: none !important;
          filter: none !important;
          --tw-shadow-color: rgba(0, 0, 0, 0.08) !important;
          --tw-ring-color: rgba(59, 130, 246, 0.25) !important;
          --tw-ring-offset-color: #ffffff !important;
        }
        img { background-color: transparent !important; }
      `;
      clonedElement.prepend(pdfStyleReset);

      // Force inline backgrounds/text and strip classes that can inject oklch colors
      const sanitizeColor = (value: string, fallback: string) => value && value.includes('oklch') ? fallback : value;
      const originalElements = element.querySelectorAll('*');
      const allElements = clonedElement.querySelectorAll('*');
      let originalIndex = 0;
      allElements.forEach((el: Element) => {
        if (el.tagName === 'STYLE') {
          return;
        }
        const htmlEl = el as HTMLElement;
        const classList = Array.from(htmlEl.classList);
        classList.forEach(className => {
          if (className.includes('dark:') || className.includes('slate-')) {
            htmlEl.classList.remove(className);
          }
        });

        const originalNode = originalElements[originalIndex] as HTMLElement | undefined;
        originalIndex += 1;
        const computed = originalNode ? this.document.defaultView?.getComputedStyle(originalNode) : null;
        if (computed) {
          const safeText = sanitizeColor(computed.color, '#1f2937');
          const safeBg = sanitizeColor(computed.backgroundColor, '#ffffff');
          const safeBorder = sanitizeColor(computed.borderColor, '#e5e7eb');
          const safeShadow = computed.boxShadow && computed.boxShadow.includes('oklch') ? 'none' : computed.boxShadow;

          if (htmlEl.tagName !== 'IMG') {
            htmlEl.style.color = safeText;
            htmlEl.style.backgroundColor = safeBg;
          }
          htmlEl.style.borderColor = safeBorder;
          if (safeShadow) {
            htmlEl.style.boxShadow = safeShadow;
          }
        }
      });
      
      const tempContainer = this.document.createElement('div');
      tempContainer.style.position = 'fixed';
      tempContainer.style.left = '-9999px';
      tempContainer.style.top = '-9999px';
      tempContainer.style.width = '800px'; // Fixed width for consistent rendering
      tempContainer.style.backgroundColor = 'white';
      tempContainer.style.padding = '20px';
      tempContainer.appendChild(clonedElement);
      this.document.body.appendChild(tempContainer);

      // Use scale 3 for much better quality
      const canvas = await html2canvas(clonedElement, {
        scale: 3,
        backgroundColor: '#ffffff',
        allowTaint: true,
        useCORS: true,
        logging: false,
        width: 800,
        windowWidth: 800
      });

      this.document.body.removeChild(tempContainer);

      // A4 dimensions
      const pageWidth = 210; // mm
      const pageHeight = 297; // mm
      const imgWidth = pageWidth - 10; // 5mm margins
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      let heightLeft = imgHeight;
      let position = 5; // 5mm margin
      const imgData = canvas.toDataURL('image/png');

      // Add image to PDF (handle multi-page)
      pdf.addImage(imgData, 'PNG', 5, position, imgWidth, imgHeight);
      heightLeft -= (pageHeight - 10);

      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 5, position + 5, imgWidth, imgHeight);
        heightLeft -= (pageHeight - 10);
      }

      const monthName = this.selectedMonth().toLocaleDateString(this.translate.currentLang || 'ro-RO', { 
        month: 'long', 
        year: 'numeric' 
      });
      const sanitizedName = child.name.replace(/[^a-zA-Z0-9-_]/g, '');
      pdf.save(`${sanitizedName}_report_${monthName}.pdf`);

      this.toastService.success(this.translate.instant('monthlyReports.exportSuccess'));
    } catch (error) {
      console.error('PDF export error:', error);
      this.toastService.error(this.translate.instant('monthlyReports.exportError'));
    } finally {
      this.isExporting.set(false);
    }
  }

  getMonthLabel(): string {
    const month = this.selectedMonth();
    return month.toLocaleDateString(this.translate.currentLang || 'ro-RO', { month: 'long', year: 'numeric' });
  }

  createMeasurementChart(canvasId: string, type: 'weight' | 'height' | 'headCircumference'): void {
    const canvas = this.document.getElementById(canvasId) as HTMLCanvasElement;
    if (!canvas) return;

    // Destroy existing chart if any
    if (this.charts[canvasId]) {
      this.charts[canvasId].destroy();
    }

    const child = this.activeChild();
    if (!child) return;

    // Use ALL measurements for the child (not only current month)
    const allMeasurements = this.measurementService.getAllMeasurements()();
    const measurements = allMeasurements
      .filter(m => m.childId === child.id && m.type === type);

    if (measurements.length === 0) return;

    // Sort by date
    const sortedMeasurements = [...measurements].sort((a, b) => 
      new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    // Compute months since birth for each measurement (x-axis 0..36)
    const birthDate = new Date(child.birthDate);
    const toMonths = (d: Date) => {
      const years = d.getFullYear() - birthDate.getFullYear();
      const months = d.getMonth() - birthDate.getMonth();
      const days = d.getDate() - birthDate.getDate();
      return years * 12 + months + (days / 30);
    };

    const dataPoints = sortedMeasurements.map(m => ({
      x: Math.max(0, Math.min(36, toMonths(new Date(m.date)))),
      y: m.value
    }));

    // WHO percentile overlays (if available)
    const childSex = child.sex === 'female' ? 'female' : 'male';
    const whoSeries = (this.whoData as any)?.[type]?.[childSex] as Array<any> | undefined;
    const percentileColors: Record<string, string> = {
      p3: '#9ca3af',
      p15: '#6b7280',
      p50: '#10b981',
      p85: '#6b7280',
      p97: '#ef4444',
      p100: '#1f2937'
    };
    const percentileStyles: Record<string, { borderColor: string; borderDash?: number[] }> = {
      ['p3']: { borderColor: percentileColors['p3'], borderDash: [4, 4] },
      ['p15']: { borderColor: percentileColors['p15'], borderDash: [4, 4] },
      ['p50']: { borderColor: percentileColors['p50'] },
      ['p85']: { borderColor: percentileColors['p85'], borderDash: [4, 4] },
      ['p97']: { borderColor: percentileColors['p97'] },
      ['p100']: { borderColor: percentileColors['p100'] }
    };

    const whoDatasets: any[] = [];
    let yMaxFromWho: number | undefined;
    if (whoSeries && whoSeries.length) {
      const percentiles = ['p3', 'p15', 'p50', 'p85', 'p97', 'p100'];
      percentiles.forEach(p => {
        if (whoSeries[0][p] !== undefined) {
          const points = whoSeries.map(row => ({ x: row.month, y: row[p] }));
          whoDatasets.push({
            label: `WHO ${p.toUpperCase()}`,
            data: points,
            borderColor: percentileStyles[p].borderColor,
            borderWidth: 1.5,
            fill: false,
            tension: 0.3,
            pointRadius: 0,
            pointHoverRadius: 0,
            borderDash: percentileStyles[p].borderDash
          });
        }
      });
      // Find P100 at 36 months (fallback to P97) for y-axis max
      const row36 = whoSeries.find(r => Math.round(r.month) === 36) || whoSeries[whoSeries.length - 1];
      if (row36) {
        yMaxFromWho = row36.p100 ?? row36.p97;
      }
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const config: ChartConfiguration = {
      type: 'line',
      data: {
        datasets: [{
          label: type === 'weight' ? 'Greutate (kg)' : type === 'height' ? 'Înălțime (cm)' : 'Circumferință cap (cm)',
          data: dataPoints,
          borderColor: '#3b82f6',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointRadius: 4,
          pointHoverRadius: 6
        },
        ...whoDatasets]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: true,
            position: 'top'
          },
          title: {
            display: false
          }
        },
        scales: {
          y: {
            beginAtZero: false,
            max: yMaxFromWho,
            ticks: {
              font: {
                size: 11
              }
            }
          },
          x: {
            type: 'linear',
            min: 0,
            max: 36,
            ticks: {
              stepSize: 3,
              callback: (value) => `${value}m`,
              font: {
                size: 10
              }
            },
          }
        }
      }
    };

    this.charts[canvasId] = new Chart(ctx, config);
  }

  ngAfterViewInit(): void {
    // Create charts after view init
    setTimeout(() => {
      this.createMeasurementChart('weightChart', 'weight');
      this.createMeasurementChart('heightChart', 'height');
      this.createMeasurementChart('headChart', 'headCircumference');
    }, 100);
  }

  ngOnDestroy(): void {
    // Destroy all charts on component destroy
    Object.values(this.charts).forEach(chart => chart.destroy());
  }
}
