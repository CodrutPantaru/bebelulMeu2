import { Injectable } from '@angular/core';
import pdfMake from 'pdfmake/build/pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';
import { TranslateService } from '@ngx-translate/core';
import { Chart, ChartConfiguration } from 'chart.js/auto';
import {
  FeedingEntry,
  DiaperEntry,
  SleepEntry,
  TreatmentEntry,
  VaccineEntry,
  ReportOptions,
  ReportSummary,
  FeedingDailyData,
  SleepDailyData,
  DiaperDailyData,
  FeedingType,
} from '../models/report-types';
import { Measurement } from '../models/measurement.model';
import { WHOPercentileService } from './who-percentile.service';
import {
  formatDateTime,
  formatDate,
  calculateDurationMinutes,
  formatDuration,
  computeFeedingSeriesByDay,
  computeSleepSeriesByDay,
  computeDiaperSeriesByDay,
} from '../utils/report-utils';

// Configure pdfMake fonts
(pdfMake as any).vfs = (pdfFonts as any).pdfMake?.vfs || pdfFonts;

/**
 * Service for generating PDF reports using pdfmake
 */
@Injectable({ providedIn: 'root' })
export class ReportPdfService {
  constructor(
    private translate: TranslateService,
    private whoService: WHOPercentileService
  ) {}

  /** Convenience wrapper for i18n keys */
  private t(key: string): string {
    return this.translate.instant(`reports.${key}`);
  }

  private buildLegend(items: Array<{ color: string; label: string }>): any {
    return {
      columns: items.map((item) => ({
        width: 'auto',
        stack: [
          {
            width: 10,
            canvas: [{ type: 'rect', x: 0, y: 0, w: 10, h: 10, color: item.color }],
            margin: [0, 2, 4, 0] as [number, number, number, number],
          },
          { text: item.label, fontSize: 9 },
        ],
        margin: [0, 0, 8, 0] as [number, number, number, number],
      })),
      columnGap: 4,
      margin: [0, 4, 0, 10] as [number, number, number, number],
    };
  }

  /**
   * Generate and download a PDF report
   */
  async downloadPdf(
    childName: string,
    options: ReportOptions,
    summary: ReportSummary,
    feedingEntries: FeedingEntry[],
    diaperEntries: DiaperEntry[],
    sleepEntries: SleepEntry[],
    treatmentEntries: TreatmentEntry[],
    vaccineEntries: VaccineEntry[],
    measurementEntries: Measurement[]
  ): Promise<void> {
    const docDefinition = await this.buildDocDefinition(
      childName,
      options,
      summary,
      feedingEntries,
      diaperEntries,
      sleepEntries,
      treatmentEntries,
      vaccineEntries,
      measurementEntries
    );

    const fileName = this.generateFileName(childName, options.dateFrom, options.dateTo);
    pdfMake.createPdf(docDefinition).download(fileName);
  }

  /**
   * Build the pdfmake document definition
   */
  private async buildDocDefinition(
    childName: string,
    options: ReportOptions,
    summary: ReportSummary,
    feedingEntries: FeedingEntry[],
    diaperEntries: DiaperEntry[],
    sleepEntries: SleepEntry[],
    treatmentEntries: TreatmentEntry[],
    vaccineEntries: VaccineEntry[],
    measurementEntries: Measurement[]
  ): Promise<any> {
    const content: any[] = [];

    // Header
    content.push(...this.buildHeader(childName, options.dateFrom, options.dateTo));

    // Summary section
    content.push(...this.buildSummary(summary, options));

    // Detailed sections
    if (options.includeSections.measurements) {
      const measurementsContent = await this.buildMeasurementsSection(measurementEntries);
      content.push(...measurementsContent);
    }

    if (options.includeSections.feeding) {
      content.push(...await this.buildFeedingSection(feedingEntries, options));
    }

    if (options.includeSections.diapers) {
      content.push(...await this.buildDiapersSection(diaperEntries, options));
    }

    if (options.includeSections.sleep) {
      content.push(...await this.buildSleepSection(sleepEntries, options));
    }

    if (options.includeSections.treatments) {
      content.push(...this.buildTreatmentsSection(treatmentEntries));
    }

    if (options.includeSections.vaccinations) {
      content.push(...this.buildVaccinationsSection(vaccineEntries));
    }

    return {
      pageSize: 'A4',
      pageMargins: [40, 60, 40, 60],
      content,
      defaultStyle: {
        fontSize: 10,
        font: 'Roboto',
      },
      styles: {
        header: {
          fontSize: 22,
          bold: true,
          margin: [0, 0, 0, 10] as [number, number, number, number],
        },
        subheader: {
          fontSize: 16,
          bold: true,
          margin: [0, 20, 0, 10] as [number, number, number, number],
        },
        sectionTitle: {
          fontSize: 14,
          bold: true,
          margin: [0, 15, 0, 8] as [number, number, number, number],
          color: '#2563eb',
        },
        tableHeader: {
          bold: true,
          fontSize: 11,
          color: 'white',
          fillColor: '#3b82f6',
        },
        summaryCard: {
          fontSize: 10,
          margin: [0, 5, 0, 5] as [number, number, number, number],
        },
      },
    };
  }

  /**
   * Build the header section
   */
  private buildHeader(childName: string, dateFrom: Date, dateTo: Date): any[] {
    return [
      { text: this.t('pdfReportTitle'), style: 'header' },
      {
        columns: [
          { text: `${this.t('childLabel')}: ${childName}`, fontSize: 12, bold: true },
          {
            text: `${this.t('periodLabel')}: ${formatDate(dateFrom)} - ${formatDate(dateTo)}`,
            fontSize: 12,
            alignment: 'right' as const,
          },
        ],
      },
      {
        text: `${this.t('generatedLabel')}: ${formatDateTime(new Date())}`,
        fontSize: 9,
        color: '#666',
        margin: [0, 5, 0, 20] as [number, number, number, number],
      },
    ];
  }

  /**
   * Build the summary section
   */
  private buildSummary(summary: ReportSummary, options: ReportOptions): any[] {
    const content: any[] = [{ text: this.t('summaryTitle'), style: 'subheader' }];

    const summaryCards: any[] = [];

    if (options.includeSections.feeding) {
      summaryCards.push({
        text: [
          { text: `${this.t('feedingSection')}\n`, bold: true, fontSize: 11 },
          `${this.t('total')}: ${summary.feeding.total}\n`,
          `${this.t('natural')}: ${summary.feeding.byType.natural}\n`,
          `${this.t('bottleBreastmilk')}: ${summary.feeding.byType.bottle_breastmilk}\n`,
          `${this.t('formula')}: ${summary.feeding.byType.formula}`,
        ],
        style: 'summaryCard',
        fillColor: '#eff6ff',
        margin: [5, 5, 5, 5] as [number, number, number, number],
      });
    }

    if (options.includeSections.diapers) {
      summaryCards.push({
        text: [
          { text: `${this.t('diapersSection')}\n`, bold: true, fontSize: 11 },
          `${this.t('total')}: ${summary.diapers.total}\n`,
          `${this.t('pee')}: ${summary.diapers.byKind.pee}\n`,
          `${this.t('poo')}: ${summary.diapers.byKind.poo}\n`,
          `${this.t('mixed')}: ${summary.diapers.byKind.mixed}`,
        ],
        style: 'summaryCard',
        fillColor: '#fef3c7',
        margin: [5, 5, 5, 5] as [number, number, number, number],
      });
    }

    if (options.includeSections.sleep) {
      summaryCards.push({
        text: [
          { text: `${this.t('sleepSection')}\n`, bold: true, fontSize: 11 },
          `${this.t('entries')}: ${summary.sleep.entriesCount}\n`,
          `${this.t('total')}: ${summary.sleep.totalDurationHours.toFixed(1)}h\n`,
          `${this.t('avgPerDay')}: ${summary.sleep.averageDurationPerDayHours.toFixed(1)}h`,
        ],
        style: 'summaryCard',
        fillColor: '#ddd6fe',
        margin: [5, 5, 5, 5] as [number, number, number, number],
      });
    }

    if (options.includeSections.treatments) {
      summaryCards.push({
        text: [
          { text: `${this.t('treatments')}\n`, bold: true, fontSize: 11 },
          `${this.t('total')}: ${summary.treatments.total}`,
        ],
        style: 'summaryCard',
        fillColor: '#fecaca',
        margin: [5, 5, 5, 5] as [number, number, number, number],
      });
    }

    if (options.includeSections.vaccinations) {
      summaryCards.push({
        text: [
          { text: `${this.t('vaccinations')}\n`, bold: true, fontSize: 11 },
          `${this.t('done')}: ${summary.vaccinations.done}\n`,
          `${this.t('planned')}: ${summary.vaccinations.planned}`,
        ],
        style: 'summaryCard',
        fillColor: '#bbf7d0',
        margin: [5, 5, 5, 5] as [number, number, number, number],
      });
    }
   if (options.includeSections.measurements) {
      const latestLines = summary.measurements.latestByType.map(
        (item) =>
          `${this.formatMeasurementType(item.type)}: ${item.value} ${item.unit} (${formatDate(new Date(item.date))})`
      );

      const measurementText: any[] = [
        { text: `${this.translate.instant('measurements.title')}\n`, bold: true, fontSize: 11 },
        `${this.t('total')}: ${summary.measurements.total}`,
      ];

      latestLines.forEach((line) => measurementText.push(`\n${line}`));

      summaryCards.push({
        text: measurementText,
        style: 'summaryCard',
        fillColor: '#e0f2fe',
        margin: [5, 5, 5, 5] as [number, number, number, number],
      });
    }

    // Create a grid layout for summary cards
    const columns: any[] = [];
    for (let i = 0; i < summaryCards.length; i += 2) {
      const col: any[] = [summaryCards[i]];
      if (summaryCards[i + 1]) {
        col.push(summaryCards[i + 1]);
      }
      columns.push({ width: '*', stack: col });
    }

    content.push({
      columns,
      columnGap: 10,
      margin: [0, 0, 0, 10] as [number, number, number, number],
    });

    return content;
  }

  /**
   * Build the measurements section
   */
  private async buildMeasurementsSection(entries: Measurement[]): Promise<any[]> {
    const content: any[] = [{ text: this.translate.instant('measurements.title'), style: 'sectionTitle' }];

    if (entries.length === 0) {
      content.push({ text: this.translate.instant('measurements.noMeasurements'), italics: true, margin: [0, 5, 0, 10] as [number, number, number, number] });
      return content;
    }

    // Group entries by type
    const byType: Record<string, Measurement[]> = {
      weight: [],
      height: [],
      headCircumference: [],
    };

    entries.forEach((entry) => {
      if (byType[entry.type]) {
        byType[entry.type].push(entry);
      }
    });

    // Create separate section (chart + table) for each measurement type
    const measurementTypes: Array<{ key: 'weight' | 'height' | 'headCircumference'; color: string }> = [
      { key: 'weight', color: '#ef4444' },
      { key: 'height', color: '#3b82f6' },
      { key: 'headCircumference', color: '#8b5cf6' },
    ];

    for (const type of measurementTypes) {
      const typeEntries = byType[type.key];
      if (typeEntries.length === 0) {
        continue;
      }

      // Add title for this measurement type
      const title = {
        text: this.translate.instant(`measurements.${type.key}`),
        style: 'subheader',
        margin: [0, 10, 0, 5] as [number, number, number, number],
      };
      content.push(title);

      // Add chart for this type
      const chart = await this.buildMeasurementTypeChart(type.key, typeEntries, type.color);
      content.push(chart);

      // Add table for this type
      const tableBody: any[][] = [
        [
          { text: this.translate.instant('measurements.date'), style: 'tableHeader' },
          { text: this.translate.instant('measurements.value'), style: 'tableHeader' },
          { text: this.translate.instant('measurements.percentile'), style: 'tableHeader' },
          { text: this.translate.instant('measurements.notes'), style: 'tableHeader' },
        ],
      ];

      const sorted = [...typeEntries].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );

      sorted.forEach((entry) => {
        const date = entry.date instanceof Date ? entry.date : new Date(entry.date);
        const percentileText = entry.percentile !== undefined 
          ? `P${Math.round(entry.percentile)}` 
          : '-';
        tableBody.push([
          formatDate(date),
          `${entry.value} ${this.getMeasurementUnit(entry.type)}`,
          percentileText,
          entry.notes || '',
        ]);
      });

      const table: any = {
        table: {
          headerRows: 1,
          widths: ['25%', '25%', '20%', '30%'],
          body: tableBody,
        },
        layout: {
          fillColor: (rowIndex: number) => (rowIndex === 0 ? type.color : rowIndex % 2 === 0 ? '#f3f4f6' : null),
        },
        margin: [0, 5, 0, 15] as [number, number, number, number],
      };

      content.push(table);
    }
    return content;
  }

  /**
   * Build a chart for a single measurement type using Chart.js
   */
  private async buildMeasurementTypeChart(
    type: Measurement['type'],
    entries: Measurement[],
    color: string
  ): Promise<any> {
    const sorted = [...entries].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    // Calculate age range from actual measurements with some padding
    const ageMonths = sorted.map((e) => e.ageInMonths);
    const dataMinAge = Math.floor(Math.min(...ageMonths));
    const dataMaxAge = Math.ceil(Math.max(...ageMonths));
    
    // Add padding: start from birth (0) or a few months before first measurement
    const minAge = Math.max(0, dataMinAge - 2);
    // Extend a few months beyond last measurement or to next milestone
    const maxAge = Math.min(60, Math.ceil((dataMaxAge + 6) / 6) * 6); // Round up to next 6-month mark, max 60 months

    // Generate WHO percentile data for the age range
    const sex = 'male'; // TODO: Get from child profile
    const whoAges: number[] = [];
    const p3Data: number[] = [];
    const p50Data: number[] = [];
    const p97Data: number[] = [];

    for (let age = minAge; age <= maxAge; age++) {
      const whoData = this.whoService.getPercentiles(type, age, sex);
      if (whoData) {
        whoAges.push(age);
        p3Data.push(whoData.p3);
        p50Data.push(whoData.p50);
        p97Data.push(whoData.p97);
      }
    }

    // Create Chart.js configuration
    const chartConfig: ChartConfiguration = {
      type: 'line',
      data: {
        labels: whoAges,
        datasets: [
          {
            label: 'P3',
            data: p3Data,
            borderColor: '#e5e7eb',
            backgroundColor: 'transparent',
            borderWidth: 1,
            pointRadius: 0,
            tension: 0.4,
          },
          {
            label: 'P50',
            data: p50Data,
            borderColor: '#9ca3af',
            backgroundColor: 'transparent',
            borderWidth: 2,
            pointRadius: 0,
            tension: 0.4,
          },
          {
            label: 'P97',
            data: p97Data,
            borderColor: '#e5e7eb',
            backgroundColor: 'transparent',
            borderWidth: 1,
            pointRadius: 0,
            tension: 0.4,
          },
          {
            label: this.translate.instant('measurements.child'),
            data: sorted.map((e) => ({ x: e.ageInMonths, y: e.value })),
            borderColor: color,
            backgroundColor: color,
            borderWidth: 0,
            pointRadius: 6,
            pointHoverRadius: 8,
            showLine: false,
          },
        ],
      },
      options: {
        responsive: false,
        plugins: {
          legend: {
            display: true,
            position: 'bottom',
          },
          title: {
            display: false,
          },
        },
        scales: {
          x: {
            type: 'linear',
            title: {
              display: true,
              text: this.t('ageInMonths'),
            },
            min: minAge,
            max: maxAge,
            ticks: {
              stepSize: 6,
            },
          },
          y: {
            title: {
              display: true,
              text: this.getMeasurementUnit(type),
            },
          },
        },
      },
    };

    // Create canvas and generate chart
    const canvas = document.createElement('canvas');
    canvas.width = 500;
    canvas.height = 300;
    const chart = new Chart(canvas, chartConfig);

    // Wait for chart to render
    await new Promise(resolve => setTimeout(resolve, 100));

    // Get image data URL
    const imageData = canvas.toDataURL('image/png');

    // Cleanup
    chart.destroy();

    return {
      image: imageData,
      width: 500,
      margin: [0, 5, 0, 10] as [number, number, number, number],
    };
  }


  /**
   * Build the feeding section
   */
  private async buildFeedingSection(entries: FeedingEntry[], options: ReportOptions): Promise<any[]> {
    const content: any[] = [{ text: this.t('feedingHistory'), style: 'sectionTitle' }];

    // Add chart if requested
    if (options.feedingFilters.includeChart && entries.length > 0) {
      const chartData = computeFeedingSeriesByDay(entries, options.dateFrom, options.dateTo);
      const chart = await this.buildFeedingChartJS(chartData);
      content.push(chart);
    }

    // Filter by selected types
    const filteredEntries = entries.filter((e) =>
      options.feedingFilters.types.includes(e.type)
    );

    if (filteredEntries.length === 0) {
      content.push({ text: this.t('noFeedingEntries'), italics: true, margin: [0, 5, 0, 10] as [number, number, number, number] });
      return content;
    }

    // Build table
    const tableBody: any[][] = [
      [
        { text: this.t('dateTime'), style: 'tableHeader' },
        { text: this.t('type'), style: 'tableHeader' },
        { text: `${this.t('amount')} (ml)`, style: 'tableHeader' },
        { text: this.t('durationMin'), style: 'tableHeader' },
        { text: this.t('notes'), style: 'tableHeader' },
      ],
    ];

    // Sort by datetime descending
    const sorted = [...filteredEntries].sort(
      (a, b) => new Date(b.datetime).getTime() - new Date(a.datetime).getTime()
    );

    sorted.forEach((entry) => {
      tableBody.push([
        formatDateTime(new Date(entry.datetime)),
        this.formatFeedingType(entry.type),
        entry.amountMl ? entry.amountMl.toString() : '-',
        entry.durationMin ? entry.durationMin.toString() : '-',
        entry.notes || '',
      ]);
    });

    const table: any = {
      table: {
        headerRows: 1,
        widths: ['20%', '15%', '15%', '15%', '35%'],
        body: tableBody,
      },
      layout: {
        fillColor: (rowIndex: number) => (rowIndex === 0 ? '#3b82f6' : rowIndex % 2 === 0 ? '#f3f4f6' : null),
      },
      margin: [0, 5, 0, 15] as [number, number, number, number],
    };

    content.push(table);
    return content;
  }

  /**
   * Build feeding chart using Chart.js (stacked bar chart)
   */
  private async buildFeedingChartJS(data: FeedingDailyData[]): Promise<any> {
    const labels = data.map((d) => formatDate(new Date(d.date)));

    const chartConfig: ChartConfiguration = {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: this.t('natural'),
            data: data.map((d) => d.natural),
            backgroundColor: '#10b981',
            borderColor: '#059669',
            borderWidth: 1,
          },
          {
            label: this.t('bottleBreastmilk'),
            data: data.map((d) => d.bottle_breastmilk),
            backgroundColor: '#3b82f6',
            borderColor: '#2563eb',
            borderWidth: 1,
          },
          {
            label: this.t('formula'),
            data: data.map((d) => d.formula),
            backgroundColor: '#f59e0b',
            borderColor: '#d97706',
            borderWidth: 1,
          },
        ],
      },
      options: {
        responsive: false,
        plugins: {
          legend: {
            display: true,
            position: 'bottom',
          },
          title: {
            display: true,
            text: this.t('dailyFeedingChart'),
          },
        },
        scales: {
          x: {
            stacked: true,
            title: {
              display: true,
              text: this.t('date'),
            },
          },
          y: {
            stacked: true,
            title: {
              display: true,
              text: this.t('entries'),
            },
            beginAtZero: true,
          },
        },
      },
    };

    const canvas = document.createElement('canvas');
    canvas.width = 500;
    canvas.height = 300;
    const chart = new Chart(canvas, chartConfig);

    await new Promise(resolve => setTimeout(resolve, 100));

    const imageData = canvas.toDataURL('image/png');
    chart.destroy();

    return {
      image: imageData,
      width: 500,
      margin: [0, 10, 0, 10] as [number, number, number, number],
    };
  }

  /**
   * Build sleep chart using Chart.js (bar chart)
   */
  private async buildSleepChartJS(data: SleepDailyData[]): Promise<any> {
    const labels = data.map((d) => formatDate(new Date(d.date)));

    const chartConfig: ChartConfiguration = {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: this.t('sleepHours'),
            data: data.map((d) => d.totalHours),
            backgroundColor: '#8b5cf6',
            borderColor: '#7c3aed',
            borderWidth: 1,
          },
        ],
      },
      options: {
        responsive: false,
        plugins: {
          legend: {
            display: true,
            position: 'bottom',
          },
          title: {
            display: true,
            text: this.t('dailySleepChart'),
          },
        },
        scales: {
          x: {
            title: {
              display: true,
              text: this.t('date'),
            },
          },
          y: {
            title: {
              display: true,
              text: this.t('hours'),
            },
            beginAtZero: true,
          },
        },
      },
    };

    const canvas = document.createElement('canvas');
    canvas.width = 500;
    canvas.height = 300;
    const chart = new Chart(canvas, chartConfig);

    await new Promise(resolve => setTimeout(resolve, 100));

    const imageData = canvas.toDataURL('image/png');
    chart.destroy();

    return {
      image: imageData,
      width: 500,
      margin: [0, 10, 0, 10] as [number, number, number, number],
    };
  }

  /**
   * Build a diaper changes chart using Chart.js with stacked bars
   */
  private async buildDiaperChartJS(data: DiaperDailyData[]): Promise<any> {
    const labels = data.map(d => {
      const date = new Date(d.date);
      return date.toLocaleDateString(this.translate.currentLang === 'ro' ? 'ro-RO' : 'it-IT', {
        month: 'short',
        day: 'numeric'
      });
    });

    const peeData = data.map(d => d.pee);
    const pooData = data.map(d => d.poo);
    const mixedData = data.map(d => d.mixed);

    const chartConfig: ChartConfiguration = {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: this.t('pee'),
            data: peeData,
            backgroundColor: '#fbbf24',
            borderColor: '#f59e0b',
            borderWidth: 1,
            stack: 'stack0'
          },
          {
            label: this.t('poo'),
            data: pooData,
            backgroundColor: '#92400e',
            borderColor: '#78350f',
            borderWidth: 1,
            stack: 'stack0'
          },
          {
            label: this.t('mixed'),
            data: mixedData,
            backgroundColor: '#f97316',
            borderColor: '#ea580c',
            borderWidth: 1,
            stack: 'stack0'
          }
        ]
      },
      options: {
        responsive: false,
        plugins: {
          legend: {
            position: 'top',
            labels: {
              font: { size: 10 }
            }
          },
          title: {
            display: true,
            text: this.t('diaperChangesChart'),
            font: { size: 14, weight: 'bold' }
          }
        },
        scales: {
          x: {
            stacked: true,
            ticks: { font: { size: 9 } },
            title: {
              display: true,
              text: this.t('date'),
              font: { size: 10 }
            }
          },
          y: {
            stacked: true,
            beginAtZero: true,
            ticks: {
              font: { size: 9 },
              stepSize: 1
            },
            title: {
              display: true,
              text: this.t('count'),
              font: { size: 10 }
            }
          }
        }
      }
    };

    const canvas = document.createElement('canvas');
    canvas.width = 500;
    canvas.height = 300;
    const chart = new Chart(canvas, chartConfig);

    await new Promise(resolve => setTimeout(resolve, 100));

    const imageData = canvas.toDataURL('image/png');
    chart.destroy();

    return {
      image: imageData,
      width: 500,
      margin: [0, 10, 0, 10] as [number, number, number, number],
    };
  }

  /**
   * Old canvas-based feeding chart (deprecated - replaced by buildFeedingChartJS)
   */
  private buildFeedingChart(data: FeedingDailyData[]): any {
    const chartWidth = 500;
    const chartHeight = 200;
    const padding = { top: 20, right: 20, bottom: 40, left: 50 };
    const plotWidth = chartWidth - padding.left - padding.right;
    const plotHeight = chartHeight - padding.top - padding.bottom;

    const maxValue = Math.max(
      ...data.map((d) => d.natural + d.bottle_breastmilk + d.formula),
      1
    );

    const barWidth = plotWidth / data.length;
    const barPadding = barWidth * 0.2;
    const actualBarWidth = barWidth - barPadding;

    const canvas: any = {
      canvas: [],
    };

    // Draw axes
    canvas.canvas.push({
      type: 'line',
      x1: padding.left,
      y1: padding.top,
      x2: padding.left,
      y2: padding.top + plotHeight,
      lineWidth: 1,
      lineColor: '#000',
    });
    canvas.canvas.push({
      type: 'line',
      x1: padding.left,
      y1: padding.top + plotHeight,
      x2: padding.left + plotWidth,
      y2: padding.top + plotHeight,
      lineWidth: 1,
      lineColor: '#000',
    });

    // Draw bars
    data.forEach((d, i) => {
      const x = padding.left + i * barWidth + barPadding / 2;
      let yOffset = 0;

      // Stack bars
      const types: Array<{ key: keyof FeedingDailyData; color: string }> = [
        { key: 'natural', color: '#10b981' },
        { key: 'bottle_breastmilk', color: '#3b82f6' },
        { key: 'formula', color: '#f59e0b' },
      ];

      types.forEach(({ key, color }) => {
        const value = d[key] as number;
        if (value > 0) {
          const barHeight = (value / maxValue) * plotHeight;
          canvas.canvas.push({
            type: 'rect',
            x: x,
            y: padding.top + plotHeight - yOffset - barHeight,
            w: actualBarWidth,
            h: barHeight,
            color,
          });
          yOffset += barHeight;
        }
      });
    });

    // Add title
    canvas.canvas.push({
      type: 'text',
      x: padding.left + plotWidth / 2,
      y: 10,
      text: this.t('dailyFeedingChart'),
      fontSize: 12,
      bold: true,
    });

    // Add Y-axis label
    canvas.canvas.push({
      type: 'text',
      x: 5,
      y: padding.top + plotHeight / 2,
      text: this.t('entries'),
      fontSize: 9,
      alignment: 'center' as const,
    });

    // Add X-axis label
    canvas.canvas.push({
      type: 'text',
      x: padding.left + plotWidth / 2,
      y: padding.top + plotHeight + 25,
      text: this.t('dateTime'),
      fontSize: 9,
      alignment: 'center' as const,
    });

    const legend = this.buildLegend([
      { color: '#10b981', label: this.t('natural') },
      { color: '#3b82f6', label: this.t('bottleBreastmilk') },
      { color: '#f59e0b', label: this.t('formula') },
    ]);

    return {
      stack: [
        { text: `${this.t('entries')} (${this.t('dailyFeedingChart')})`, fontSize: 10, margin: [0, 0, 0, 6] as [number, number, number, number] },
        canvas,
        legend,
      ],
      margin: [0, 10, 0, 10] as [number, number, number, number],
    };
  }

  /**
   * Build the diapers section
   */
  private async buildDiapersSection(entries: DiaperEntry[], options: ReportOptions): Promise<any[]> {
    const content: any[] = [{ text: this.t('diaperChanges'), style: 'sectionTitle' }];

    // Add chart if entries exist
    if (entries.length > 0) {
      const chartData = computeDiaperSeriesByDay(entries, options.dateFrom, options.dateTo);
      const chart = await this.buildDiaperChartJS(chartData);
      content.push(chart);
    }

    if (entries.length === 0) {
      content.push({ text: this.t('noDiaperEntries'), italics: true, margin: [0, 5, 0, 10] as [number, number, number, number] });
      return content;
    }

    const tableBody: any[][] = [
      [
        { text: this.t('dateTime'), style: 'tableHeader' },
        { text: this.t('kind'), style: 'tableHeader' },
        { text: this.t('notes'), style: 'tableHeader' },
      ],
    ];

    const sorted = [...entries].sort(
      (a, b) => new Date(b.datetime).getTime() - new Date(a.datetime).getTime()
    );

    sorted.forEach((entry) => {
      tableBody.push([
        formatDateTime(new Date(entry.datetime)),
        this.formatDiaperKind(entry.kind),
        entry.notes || '',
      ]);
    });

    const table: any = {
      table: {
        headerRows: 1,
        widths: ['30%', '20%', '50%'],
        body: tableBody,
      },
      layout: {
        fillColor: (rowIndex: number) => (rowIndex === 0 ? '#3b82f6' : rowIndex % 2 === 0 ? '#f3f4f6' : null),
      },
      margin: [0, 5, 0, 15] as [number, number, number, number],
    };

    content.push(table);
    return content;
  }

  /**
   * Build the sleep section
   */
  private async buildSleepSection(entries: SleepEntry[], options: ReportOptions): Promise<any[]> {
    const content: any[] = [{ text: this.t('sleepHistory'), style: 'sectionTitle' }];

    // Add chart if requested
    if (options.sleepFilters.includeChart && entries.length > 0) {
      const chartData = computeSleepSeriesByDay(entries, options.dateFrom, options.dateTo);
      const chart = await this.buildSleepChartJS(chartData);
      content.push(chart);
    }

    if (entries.length === 0) {
      content.push({ text: this.t('noSleepEntries'), italics: true, margin: [0, 5, 0, 10] as [number, number, number, number] });
      return content;
    }

    const tableBody: any[][] = [
      [
        { text: this.t('start'), style: 'tableHeader' },
        { text: this.t('end'), style: 'tableHeader' },
        { text: this.t('duration'), style: 'tableHeader' },
        { text: this.t('notes'), style: 'tableHeader' },
      ],
    ];

    const sorted = [...entries].sort(
      (a, b) => new Date(b.start).getTime() - new Date(a.start).getTime()
    );

    sorted.forEach((entry) => {
      const duration = calculateDurationMinutes(entry.start, entry.end);
      tableBody.push([
        formatDateTime(new Date(entry.start)),
        formatDateTime(new Date(entry.end)),
        formatDuration(duration),
        entry.notes || '',
      ]);
    });

    const table: any = {
      table: {
        headerRows: 1,
        widths: ['25%', '25%', '15%', '35%'],
        body: tableBody,
      },
      layout: {
        fillColor: (rowIndex: number) => (rowIndex === 0 ? '#3b82f6' : rowIndex % 2 === 0 ? '#f3f4f6' : null),
      },
      margin: [0, 5, 0, 15] as [number, number, number, number],
    };

    content.push(table);
    return content;
  }

  /**
   * Old canvas-based sleep chart (deprecated - replaced by buildSleepChartJS)
   */
  private buildSleepChart(data: SleepDailyData[]): any {
    const chartWidth = 500;
    const chartHeight = 200;
    const padding = { top: 20, right: 20, bottom: 40, left: 50 };
    const plotWidth = chartWidth - padding.left - padding.right;
    const plotHeight = chartHeight - padding.top - padding.bottom;

    const maxHours = Math.max(...data.map((d) => d.totalHours), 1);

    const barWidth = plotWidth / data.length;
    const barPadding = barWidth * 0.2;
    const actualBarWidth = barWidth - barPadding;

    const canvas: any = {
      canvas: [],
    };

    // Draw axes
    canvas.canvas.push({
      type: 'line',
      x1: padding.left,
      y1: padding.top,
      x2: padding.left,
      y2: padding.top + plotHeight,
      lineWidth: 1,
      lineColor: '#000',
    });
    canvas.canvas.push({
      type: 'line',
      x1: padding.left,
      y1: padding.top + plotHeight,
      x2: padding.left + plotWidth,
      y2: padding.top + plotHeight,
      lineWidth: 1,
      lineColor: '#000',
    });

    // Draw bars
    data.forEach((d, i) => {
      const x = padding.left + i * barWidth + barPadding / 2;
      const barHeight = (d.totalHours / maxHours) * plotHeight;

      canvas.canvas.push({
        type: 'rect',
        x: x,
        y: padding.top + plotHeight - barHeight,
        w: actualBarWidth,
        h: barHeight,
        color: '#8b5cf6',
      });
    });

    // Add title
    canvas.canvas.push({
      type: 'text',
      x: padding.left + plotWidth / 2,
      y: 10,
      text: this.t('dailySleepChart'),
      fontSize: 12,
      bold: true,
    });

    // Add Y-axis label
    canvas.canvas.push({
      type: 'text',
      x: 5,
      y: padding.top + plotHeight / 2,
      text: `${this.t('duration')} (h)`,
      fontSize: 9,
      alignment: 'center' as const,
    });

    // Add X-axis label
    canvas.canvas.push({
      type: 'text',
      x: padding.left + plotWidth / 2,
      y: padding.top + plotHeight + 25,
      text: this.t('dateTime'),
      fontSize: 9,
      alignment: 'center' as const,
    });

    const legend = this.buildLegend([
      { color: '#8b5cf6', label: this.t('sleepSection') },
    ]);

    return {
      stack: [
        { text: `${this.t('duration')} (${this.t('dailySleepChart')})`, fontSize: 10, margin: [0, 0, 0, 6] as [number, number, number, number] },
        canvas,
        legend,
      ],
      margin: [0, 10, 0, 10] as [number, number, number, number],
    };
  }

  /**
   * Build the treatments section
   */
  private buildTreatmentsSection(entries: TreatmentEntry[]): any[] {
    const content: any[] = [{ text: this.t('treatments'), style: 'sectionTitle' }];

    if (entries.length === 0) {
      content.push({ text: this.t('noTreatmentEntries'), italics: true, margin: [0, 5, 0, 10] as [number, number, number, number] });
      return content;
    }

    const tableBody: any[][] = [
      [
        { text: this.t('dateTime'), style: 'tableHeader' },
        { text: this.t('name'), style: 'tableHeader' },
        { text: this.t('dose'), style: 'tableHeader' },
        { text: this.t('unit'), style: 'tableHeader' },
        { text: this.t('notes'), style: 'tableHeader' },
      ],
    ];

    const sorted = [...entries].sort(
      (a, b) => new Date(b.datetime).getTime() - new Date(a.datetime).getTime()
    );

    sorted.forEach((entry) => {
      tableBody.push([
        formatDateTime(new Date(entry.datetime)),
        entry.name,
        entry.dose.toString(),
        entry.unit,
        entry.notes || '',
      ]);
    });

    const table: any = {
      table: {
        headerRows: 1,
        widths: ['20%', '20%', '15%', '10%', '35%'],
        body: tableBody,
      },
      layout: {
        fillColor: (rowIndex: number) => (rowIndex === 0 ? '#3b82f6' : rowIndex % 2 === 0 ? '#f3f4f6' : null),
      },
      margin: [0, 5, 0, 15] as [number, number, number, number],
    };

    content.push(table);
    return content;
  }

  /**
   * Build the vaccinations section
   */
  private buildVaccinationsSection(entries: VaccineEntry[]): any[] {
    const content: any[] = [{ text: this.t('vaccinations'), style: 'sectionTitle' }];

    if (entries.length === 0) {
      content.push({ text: this.t('noVaccineEntries'), italics: true, margin: [0, 5, 0, 10] as [number, number, number, number] });
      return content;
    }

    const tableBody: any[][] = [
      [
        { text: this.t('date'), style: 'tableHeader' },
        { text: this.t('name'), style: 'tableHeader' },
        { text: this.t('status'), style: 'tableHeader' },
      ],
    ];

    const sorted = [...entries].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    sorted.forEach((entry) => {
      const isAdministered = entry.status === 'done';
      let dateCell = '-';
      
      if (isAdministered) {
        const date = new Date(entry.date);
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        dateCell = `${day}/${month}/${year}`;
      }
      
      const statusCell = isAdministered ? this.t('administered') : this.t('notAdministered');
      
      tableBody.push([
        dateCell,
        entry.name,
        statusCell,
      ]);
    });

    const table: any = {
      table: {
        headerRows: 1,
        widths: ['25%', '60%', '15%'],
        body: tableBody,
      },
      layout: {
        fillColor: (rowIndex: number) => (rowIndex === 0 ? '#3b82f6' : rowIndex % 2 === 0 ? '#f3f4f6' : null),
      },
      margin: [0, 5, 0, 15] as [number, number, number, number],
    };

    content.push(table);
    return content;
  }

  /**
   * Format feeding type for display
   */
  private formatFeedingType(type: FeedingType): string {
    const labels: Record<FeedingType, string> = {
      natural: this.t('natural'),
      bottle_breastmilk: this.t('bottleBreastmilk'),
      formula: this.t('formula'),
    };
    return labels[type];
  }

  /**
   * Format diaper kind for display
   */
  private formatDiaperKind(kind: string): string {
    const labels: Record<string, string> = {
      pee: this.t('pee'),
      poo: this.t('poo'),
      mixed: this.t('mixed'),
    };
    return labels[kind] || kind;
  }

  /**
   * Format vaccine status for display
   */
  private formatVaccineStatus(status: string): string {
    const labels: Record<string, string> = {
      done: this.t('done'),
      planned: this.t('planned'),
    };
    return labels[status] || status;
  }

  private formatMeasurementType(type: Measurement['type']): string {
    return this.translate.instant(`measurements.categories.${type}`);
  }

  private getMeasurementUnit(type: Measurement['type']): string {
    const units: Record<Measurement['type'], string> = {
      height: 'cm',
      weight: 'g',
      headCircumference: 'cm',
    };
    return units[type];
  }

  /**
   * Generate the PDF filename
   */
  private generateFileName(childName: string, dateFrom: Date, dateTo: Date): string {
    const safeName = childName.replace(/[^a-zA-Z0-9]/g, '_');
    const from = formatDate(dateFrom).replace(/\//g, '-');
    const to = formatDate(dateTo).replace(/\//g, '-');
    return `report_${safeName}_${from}_${to}.pdf`;
  }
}
