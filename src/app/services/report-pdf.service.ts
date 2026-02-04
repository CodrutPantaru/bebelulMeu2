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
  TemperatureEntry,
  DiversificareEntry,
  DevelopmentEntry,
  TeethingEntry,
  DiaperStockEntry,
  FormulaStockEntry,
  MedicineStockEntry,
  ReportOptions,
  ReportSummary,
  FeedingDailyData,
  SleepDailyData,
  DiaperDailyData,
  FeedingType,
  SleepQuality,
} from '../models/report-types';
import { Measurement } from '../models/measurement.model';
import { WHOPercentileService } from './who-percentile.service';
import { DevelopmentTranslationService } from './development-translation.service';
import { PlatformConfigService } from './platform-config.service';
import { PRIMARY_TEETH } from '../models/tooth.model';
import { FOOD_STAGES } from '../models/diversificare.model';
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
  private logoDataUrl?: string | null;

  constructor(
    private translate: TranslateService,
    private whoService: WHOPercentileService,
    private developmentTranslations: DevelopmentTranslationService,
    private platformConfig: PlatformConfigService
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
    measurementEntries: Measurement[],
    temperatureEntries: TemperatureEntry[],
    diversificationEntries: DiversificareEntry[],
    developmentEntries: DevelopmentEntry[],
    teethingEntries: TeethingEntry[],
    diaperStocks: DiaperStockEntry[],
    formulaStocks: FormulaStockEntry[],
    medicineStocks: MedicineStockEntry[]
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
      measurementEntries,
      temperatureEntries,
      diversificationEntries,
      developmentEntries,
      teethingEntries,
      diaperStocks,
      formulaStocks,
      medicineStocks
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
    measurementEntries: Measurement[],
    temperatureEntries: TemperatureEntry[],
    diversificationEntries: DiversificareEntry[],
    developmentEntries: DevelopmentEntry[],
    teethingEntries: TeethingEntry[],
    diaperStocks: DiaperStockEntry[],
    formulaStocks: FormulaStockEntry[],
    medicineStocks: MedicineStockEntry[]
  ): Promise<any> {
    const content: any[] = [];
    const missingSections: string[] = [];
    const periodLabel = `${formatDate(options.dateFrom)} - ${formatDate(options.dateTo)}`;

    // Header
    const logoDataUrl = await this.getLogoDataUrl();
    content.push(...this.buildHeader(childName, options.dateFrom, options.dateTo, logoDataUrl));

    // Summary section
    content.push(...this.buildSummary(summary, options));

    // Detailed sections
    if (options.includeSections.measurements) {
      if (measurementEntries.length === 0) {
        missingSections.push(this.translate.instant('measurements.title'));
      } else {
        const measurementsContent = await this.buildMeasurementsSection(measurementEntries);
        content.push(...measurementsContent);
      }
    }

    if (options.includeSections.feeding) {
      const filteredFeeding = feedingEntries.filter((e) =>
        options.feedingFilters.types.includes(e.type)
      );
      if (filteredFeeding.length === 0) {
        missingSections.push(this.t('feedingHistory'));
      } else {
        content.push(...await this.buildFeedingSection(filteredFeeding, options));
      }
    }

    if (options.includeSections.diapers) {
      if (diaperEntries.length === 0) {
        missingSections.push(this.t('diaperChanges'));
      } else {
        content.push(...await this.buildDiapersSection(diaperEntries, options));
      }
    }

    if (options.includeSections.sleep) {
      const filteredSleep = this.filterSleepByQuality(sleepEntries, options.sleepFilters.qualities);
      if (filteredSleep.length === 0) {
        missingSections.push(this.t('sleepHistory'));
      } else {
        content.push(...await this.buildSleepSection(filteredSleep, options));
      }
    }

    if (options.includeSections.treatments) {
      if (treatmentEntries.length === 0) {
        missingSections.push(this.t('treatments'));
      } else {
        content.push(...this.buildTreatmentsSection(treatmentEntries));
      }
    }

    if (options.includeSections.vaccinations) {
      if (vaccineEntries.length === 0) {
        missingSections.push(this.t('vaccinations'));
      } else {
        content.push(...this.buildVaccinationsSection(vaccineEntries));
      }
    }

    if (options.includeSections.temperature) {
      if (temperatureEntries.length === 0) {
        missingSections.push(this.t('temperatureHistory'));
      } else {
        content.push(...this.buildTemperatureSection(temperatureEntries));
      }
    }

    if (options.includeSections.diversification) {
      if (diversificationEntries.length === 0) {
        missingSections.push(this.t('diversificationHistory'));
      } else {
        content.push(...this.buildDiversificationSection(diversificationEntries));
      }
    }

    if (options.includeSections.development) {
      if (developmentEntries.length === 0) {
        missingSections.push(this.t('developmentHistory'));
      } else {
        content.push(...this.buildDevelopmentSection(developmentEntries));
      }
    }

    if (options.includeSections.teething) {
      if (teethingEntries.length === 0) {
        missingSections.push(this.t('teethingHistory'));
      } else {
        content.push(...this.buildTeethingSection(teethingEntries));
      }
    }

    // Stocks section intentionally disabled for now.

    if (missingSections.length > 0) {
      content.push({
        text: this.translate.instant('reports.missingSectionsNotice', {
          sections: missingSections.join(', '),
          period: periodLabel,
        }),
        italics: true,
        margin: [0, 10, 0, 0] as [number, number, number, number],
        color: '#6b7280',
      });
    }

    return {
      pageSize: 'A4',
      pageMargins: [40, 60, 40, 60],
      content,
      pageBreakBefore: (currentNode: any, followingNodesOnPage: any) => {
        if (currentNode?.style === 'sectionTitle') {
          const nodes = Array.isArray(followingNodesOnPage) ? followingNodesOnPage : [];
          const hasContentAfter = nodes.some((node) => {
            if (!node) return false;
            if (node.text && String(node.text).trim().length > 0) return true;
            if (node.table || node.image || node.stack || node.canvas) return true;
            return false;
          });
          if (!hasContentAfter) return true;
        }
        return false;
      },
      footer: (currentPage: number, pageCount: number) => ({
        text: this.translate.instant('reports.pageOf', { current: currentPage, total: pageCount }),
        alignment: 'right',
        margin: [40, 0, 40, 20] as [number, number, number, number],
        fontSize: 9,
        color: '#6b7280',
      }),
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
  private buildHeader(
    childName: string,
    dateFrom: Date,
    dateTo: Date,
    logoDataUrl: string | null
  ): any[] {
    const brandName = this.platformConfig.brandName;
    const brandRow = logoDataUrl
      ? {
          columns: [
            { image: logoDataUrl, width: 22, height: 22 },
            { text: brandName, fontSize: 13, bold: true, margin: [0, 4, 0, 0] as [number, number, number, number] },
          ],
          columnGap: 6,
          alignment: 'center' as const,
          margin: [0, 0, 0, 8] as [number, number, number, number],
        }
      : {
          text: brandName,
          fontSize: 13,
          bold: true,
          alignment: 'center' as const,
          margin: [0, 0, 0, 8] as [number, number, number, number],
        };

    return [
      brandRow,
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

  private async getLogoDataUrl(): Promise<string | null> {
    if (this.logoDataUrl !== undefined) return this.logoDataUrl;
    const logoPath = this.platformConfig.isAdSupportedPlatform
      ? 'assets/mioBebe/icon-192x192.png'
      : 'assets/icons/logo.jpg';

    try {
      const response = await fetch(logoPath);
      if (!response.ok) {
        this.logoDataUrl = null;
        return null;
      }
      const blob = await response.blob();
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error('Failed to read logo'));
        reader.readAsDataURL(blob);
      });
      this.logoDataUrl = dataUrl;
      return dataUrl;
    } catch {
      this.logoDataUrl = null;
      return null;
    }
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
          `${this.t('wet')}: ${summary.diapers.byKind.wet}\n`,
          `${this.t('poop')}: ${summary.diapers.byKind.poop}\n`,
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

    if (options.includeSections.temperature) {
      summaryCards.push({
        text: [
          { text: `${this.t('temperatureHistory')}\n`, bold: true, fontSize: 11 },
          `${this.t('total')}: ${summary.temperature.total}\n`,
          `${this.t('avg')}: ${summary.temperature.avgCelsius.toFixed(1)}°C\n`,
          `${this.t('max')}: ${summary.temperature.maxCelsius.toFixed(1)}°C`,
        ],
        style: 'summaryCard',
        fillColor: '#ffe4e6',
        margin: [5, 5, 5, 5] as [number, number, number, number],
      });
    }

    if (options.includeSections.diversification) {
      summaryCards.push({
        text: [
          { text: `${this.t('diversificationHistory')}\n`, bold: true, fontSize: 11 },
          `${this.t('total')}: ${summary.diversification.total}\n`,
          `${this.t('liked')}: ${summary.diversification.liked}\n`,
          `${this.t('rejected')}: ${summary.diversification.rejected}`,
        ],
        style: 'summaryCard',
        fillColor: '#ecfdf3',
        margin: [5, 5, 5, 5] as [number, number, number, number],
      });
    }

    if (options.includeSections.development) {
      summaryCards.push({
        text: [
          { text: `${this.t('developmentHistory')}\n`, bold: true, fontSize: 11 },
          `${this.t('completed')}: ${summary.development.completed}\n`,
          `${this.t('total')}: ${summary.development.total}`,
        ],
        style: 'summaryCard',
        fillColor: '#e0f2fe',
        margin: [5, 5, 5, 5] as [number, number, number, number],
      });
    }

    if (options.includeSections.teething) {
      summaryCards.push({
        text: [
          { text: `${this.t('teethingHistory')}\n`, bold: true, fontSize: 11 },
          `${this.t('emerged')}: ${summary.teething.emerged}\n`,
          `${this.t('total')}: ${summary.teething.total}`,
        ],
        style: 'summaryCard',
        fillColor: '#fef3c7',
        margin: [5, 5, 5, 5] as [number, number, number, number],
      });
    }

    // Stocks summary intentionally disabled for now.

    // Create a two-column layout for summary cards
    const leftColumn: any[] = [];
    const rightColumn: any[] = [];

    summaryCards.forEach((card, index) => {
      if (index % 2 === 0) {
        leftColumn.push(card);
      } else {
        rightColumn.push(card);
      }
    });

    content.push({
      columns: [
        { width: '*', stack: leftColumn },
        { width: '*', stack: rightColumn },
      ],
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

  private buildTemperatureSection(entries: TemperatureEntry[]): any[] {
    const content: any[] = [{ text: this.t('temperatureHistory'), style: 'sectionTitle' }];

    if (entries.length === 0) {
      content.push({ text: this.t('noTemperatureEntries'), italics: true, margin: [0, 5, 0, 10] as [number, number, number, number] });
      return content;
    }

    const tableBody: any[][] = [
      [
        { text: this.t('dateTime'), style: 'tableHeader' },
        { text: `${this.t('temperatureValue')} (°C)`, style: 'tableHeader' },
        { text: this.t('notes'), style: 'tableHeader' },
      ],
    ];

    const sorted = [...entries].sort(
      (a, b) => new Date(b.datetime).getTime() - new Date(a.datetime).getTime()
    );

    sorted.forEach((entry) => {
      tableBody.push([
        formatDateTime(new Date(entry.datetime)),
        entry.valueC.toFixed(1),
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
        fillColor: (rowIndex: number) => (rowIndex === 0 ? '#ef4444' : rowIndex % 2 === 0 ? '#f3f4f6' : null),
      },
      margin: [0, 5, 0, 15] as [number, number, number, number],
    };

    content.push(table);
    return content;
  }

  private buildDiversificationSection(entries: DiversificareEntry[]): any[] {
    const content: any[] = [{ text: this.t('diversificationHistory'), style: 'sectionTitle' }];

    if (entries.length === 0) {
      content.push({ text: this.t('noDiversificationEntries'), italics: true, margin: [0, 5, 0, 10] as [number, number, number, number] });
      return content;
    }

    const tableBody: any[][] = [
      [
        { text: this.t('food'), style: 'tableHeader' },
        { text: this.t('category'), style: 'tableHeader' },
        { text: this.t('stage'), style: 'tableHeader' },
        { text: this.t('introducedAt'), style: 'tableHeader' },
        { text: this.t('status'), style: 'tableHeader' },
      ],
    ];

    const stageLabel = (stage: string) => {
      const found = FOOD_STAGES.find(s => s.value === stage);
      return found ? this.translate.instant(found.labelKey) : stage;
    };

    const statusLabel = (item: DiversificareEntry) => {
      if (item.liked) return this.t('liked');
      if (item.rejected) return this.t('rejected');
      return this.t('neutral');
    };

    const sorted = [...entries].sort(
      (a, b) => new Date(b.introducedAt).getTime() - new Date(a.introducedAt).getTime()
    );

    sorted.forEach((entry) => {
      tableBody.push([
        entry.name,
        this.translate.instant(entry.categoryKey),
        stageLabel(entry.stage),
        formatDate(new Date(entry.introducedAt)),
        statusLabel(entry),
      ]);
    });

    const table: any = {
      table: {
        headerRows: 1,
        widths: ['25%', '25%', '20%', '15%', '15%'],
        body: tableBody,
      },
      layout: {
        fillColor: (rowIndex: number) => (rowIndex === 0 ? '#10b981' : rowIndex % 2 === 0 ? '#f3f4f6' : null),
      },
      margin: [0, 5, 0, 15] as [number, number, number, number],
    };

    content.push(table);
    return content;
  }

  private buildDevelopmentSection(entries: DevelopmentEntry[]): any[] {
    const content: any[] = [{ text: this.t('developmentHistory'), style: 'sectionTitle' }];

    const completed = entries.filter(e => !!e.completedAt);
    if (completed.length === 0) {
      content.push({ text: this.t('noDevelopmentEntries'), italics: true, margin: [0, 5, 0, 10] as [number, number, number, number] });
      return content;
    }

    const tableBody: any[][] = [
      [
        { text: this.t('date'), style: 'tableHeader' },
        { text: this.t('category'), style: 'tableHeader' },
        { text: this.t('milestone'), style: 'tableHeader' },
        { text: this.t('notes'), style: 'tableHeader' },
      ],
    ];

    const sorted = [...completed].sort(
      (a, b) => new Date(b.completedAt || 0).getTime() - new Date(a.completedAt || 0).getTime()
    );

    sorted.forEach((entry) => {
      const translation = this.developmentTranslations.getMilestoneTranslation(entry.milestoneId);
      tableBody.push([
        entry.completedAt ? formatDate(new Date(entry.completedAt)) : '-',
        this.translate.instant(`development.categories.${entry.category}`),
        translation.title || entry.milestoneId,
        entry.notes || '',
      ]);
    });

    const table: any = {
      table: {
        headerRows: 1,
        widths: ['20%', '20%', '35%', '25%'],
        body: tableBody,
      },
      layout: {
        fillColor: (rowIndex: number) => (rowIndex === 0 ? '#8b5cf6' : rowIndex % 2 === 0 ? '#f3f4f6' : null),
      },
      margin: [0, 5, 0, 15] as [number, number, number, number],
    };

    content.push(table);
    return content;
  }

  private buildTeethingSection(entries: TeethingEntry[]): any[] {
    const content: any[] = [{ text: this.t('teethingHistory'), style: 'sectionTitle' }];

    const emerged = entries.filter(e => !!e.emergedAt);
    if (emerged.length === 0) {
      content.push({ text: this.t('noTeethingEntries'), italics: true, margin: [0, 5, 0, 10] as [number, number, number, number] });
      return content;
    }

    const tableBody: any[][] = [
      [
        { text: this.t('date'), style: 'tableHeader' },
        { text: this.t('tooth'), style: 'tableHeader' },
        { text: this.t('notes'), style: 'tableHeader' },
      ],
    ];

    const sorted = [...emerged].sort(
      (a, b) => new Date(b.emergedAt || 0).getTime() - new Date(a.emergedAt || 0).getTime()
    );

    sorted.forEach((entry) => {
      const tooth = PRIMARY_TEETH.find(t => t.id === entry.toothId);
      const toothName = tooth?.nameKey ? this.translate.instant(tooth.nameKey) : entry.toothId;
      tableBody.push([
        entry.emergedAt ? formatDate(new Date(entry.emergedAt)) : '-',
        toothName,
        entry.notes || '',
      ]);
    });

    const table: any = {
      table: {
        headerRows: 1,
        widths: ['20%', '40%', '40%'],
        body: tableBody,
      },
      layout: {
        fillColor: (rowIndex: number) => (rowIndex === 0 ? '#0ea5e9' : rowIndex % 2 === 0 ? '#f3f4f6' : null),
      },
      margin: [0, 5, 0, 15] as [number, number, number, number],
    };

    content.push(table);
    return content;
  }

  private buildStocksSection(diapers: DiaperStockEntry[], formulas: FormulaStockEntry[], medicines: MedicineStockEntry[]): any[] {
    const content: any[] = [{ text: this.t('stocksSection'), style: 'sectionTitle' }];

    // Diapers
    content.push({ text: this.t('stocksDiapers'), style: 'subheader', margin: [0, 5, 0, 5] as [number, number, number, number] });
    if (diapers.length === 0) {
      content.push({ text: this.t('noStockEntries'), italics: true, margin: [0, 5, 0, 10] as [number, number, number, number] });
    } else {
      const tableBody: any[][] = [
        [
          { text: this.t('brand'), style: 'tableHeader' },
          { text: this.t('size'), style: 'tableHeader' },
          { text: this.t('stock'), style: 'tableHeader' },
          { text: this.t('avgPerDay'), style: 'tableHeader' },
        ],
      ];

      diapers.forEach((d) => {
        tableBody.push([
          this.translate.instant(d.brandLabel),
          this.translate.instant(d.sizeLabel),
          d.stockCount.toString(),
          d.avgDailyUsage ? d.avgDailyUsage.toString() : '0',
        ]);
      });

      content.push({
        table: {
          headerRows: 1,
          widths: ['30%', '20%', '20%', '30%'],
          body: tableBody,
        },
        layout: { fillColor: (rowIndex: number) => (rowIndex === 0 ? '#10b981' : rowIndex % 2 === 0 ? '#f3f4f6' : null) },
        margin: [0, 5, 0, 10] as [number, number, number, number],
      });
    }

    // Formula
    content.push({ text: this.t('stocksFormula'), style: 'subheader', margin: [0, 5, 0, 5] as [number, number, number, number] });
    if (formulas.length === 0) {
      content.push({ text: this.t('noStockEntries'), italics: true, margin: [0, 5, 0, 10] as [number, number, number, number] });
    } else {
      const tableBody: any[][] = [
        [
          { text: this.t('formulaBatch'), style: 'tableHeader' },
          { text: this.t('remainingPortions'), style: 'tableHeader' },
          { text: this.t('avgPerDay'), style: 'tableHeader' },
        ],
      ];

      formulas.forEach((f) => {
        tableBody.push([
          f.label,
          f.remainingPortions.toString(),
          f.avgDailyUsage ? f.avgDailyUsage.toString() : '0',
        ]);
      });

      content.push({
        table: {
          headerRows: 1,
          widths: ['50%', '25%', '25%'],
          body: tableBody,
        },
        layout: { fillColor: (rowIndex: number) => (rowIndex === 0 ? '#f59e0b' : rowIndex % 2 === 0 ? '#f3f4f6' : null) },
        margin: [0, 5, 0, 10] as [number, number, number, number],
      });
    }

    // Medicines
    content.push({ text: this.t('stocksMedicines'), style: 'subheader', margin: [0, 5, 0, 5] as [number, number, number, number] });
    if (medicines.length === 0) {
      content.push({ text: this.t('noStockEntries'), italics: true, margin: [0, 5, 0, 10] as [number, number, number, number] });
    } else {
      const tableBody: any[][] = [
        [
          { text: this.t('name'), style: 'tableHeader' },
          { text: this.t('quantity'), style: 'tableHeader' },
          { text: this.t('unit'), style: 'tableHeader' },
          { text: this.t('status'), style: 'tableHeader' },
        ],
      ];

      medicines.forEach((m) => {
        tableBody.push([
          m.name,
          m.quantity.toString(),
          m.unit,
          m.status,
        ]);
      });

      content.push({
        table: {
          headerRows: 1,
          widths: ['40%', '20%', '15%', '25%'],
          body: tableBody,
        },
        layout: { fillColor: (rowIndex: number) => (rowIndex === 0 ? '#ef4444' : rowIndex % 2 === 0 ? '#f3f4f6' : null) },
        margin: [0, 5, 0, 15] as [number, number, number, number],
      });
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
        animation: false,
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
      if (options.feedingFilters.chartMode === 'stacked') {
        const chart = await this.buildFeedingChartJS(chartData);
        if (chart) chart.margin = [0, 2, 0, 10] as [number, number, number, number];
        content.push(chart);
      } else {
        for (const type of options.feedingFilters.types) {
          const chart = await this.buildFeedingSingleChartJS(chartData, type);
          if (chart) {
            chart.margin = [0, 2, 0, 10] as [number, number, number, number];
            content.push(chart);
          }
        }
      }
      const volumeChart = await this.buildFeedingVolumeChartJS(chartData);
      if (volumeChart) content.push(volumeChart);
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
        { text: this.t('date'), style: 'tableHeader' },
        { text: this.t('time'), style: 'tableHeader' },
        { text: this.t('feedingType'), style: 'tableHeader' },
        { text: `${this.t('amount')} (ml)`, style: 'tableHeader' },
      ],
    ];

    // Sort by datetime ascending for daily grouping
    const sorted = [...filteredEntries].sort(
      (a, b) => new Date(a.datetime).getTime() - new Date(b.datetime).getTime()
    );

    let currentDate = '';
    let totalNatural = 0;
    let totalMixed = 0;
    let totalFormula = 0;
    let totalAll = 0;

    const flushTotalRows = () => {
      if (!currentDate) return;
      tableBody.push([
        { text: `${this.t('totalBreast')}`, bold: true, colSpan: 3 },
        {},
        {},
        { text: totalNatural.toString(), bold: true },
      ]);
      tableBody.push([
        { text: `${this.t('totalMixed')}`, bold: true, colSpan: 3 },
        {},
        {},
        { text: totalMixed.toString(), bold: true },
      ]);
      tableBody.push([
        { text: `${this.t('totalFormula')}`, bold: true, colSpan: 3 },
        {},
        {},
        { text: totalFormula.toString(), bold: true },
      ]);
      tableBody.push([
        { text: `${currentDate} - ${this.t('totalDay')}`, bold: true, colSpan: 3 },
        {},
        {},
        { text: totalAll.toString(), bold: true },
      ]);

      totalNatural = 0;
      totalMixed = 0;
      totalFormula = 0;
      totalAll = 0;
    };

    sorted.forEach((entry) => {
      const entryDate = new Date(entry.datetime);
      const dateLabel = formatDate(entryDate);
      if (currentDate && currentDate !== dateLabel) {
        flushTotalRows();
      }
      currentDate = dateLabel;

      const amount = entry.amountMl ? Math.round(entry.amountMl) : 0;
      if (entry.type === 'natural') totalNatural += amount;
      if (entry.type === 'bottle_breastmilk') totalMixed += amount;
      if (entry.type === 'formula') totalFormula += amount;
      totalAll += amount;

      tableBody.push([
        dateLabel,
        this.formatTime(entryDate),
        this.formatFeedingType(entry.type),
        amount > 0 ? amount.toString() : '-',
      ]);
    });

    flushTotalRows();

    const table: any = {
      table: {
        headerRows: 1,
        widths: ['20%', '15%', '35%', '30%'],
        body: tableBody,
      },
      layout: {
        hLineWidth: (i: number, node: any) => {
          const rowAbove = node?.table?.body?.[i - 1];
          const isTotalRowAbove = rowAbove && rowAbove[0]?.colSpan === 3 && rowAbove[0]?.bold === true;
          if (isTotalRowAbove) return 1.5;
          const rowAt = node?.table?.body?.[i];
          const isTotalRowAt = rowAt && rowAt[0]?.colSpan === 3 && rowAt[0]?.bold === true;
          if (isTotalRowAt) return 1.5;
          return 0.5;
        },
        hLineColor: (i: number, node: any) => {
          const rowAbove = node?.table?.body?.[i - 1];
          const isTotalRowAbove = rowAbove && rowAbove[0]?.colSpan === 3 && rowAbove[0]?.bold === true;
          if (isTotalRowAbove) return '#94a3b8';
          const rowAt = node?.table?.body?.[i];
          const isTotalRowAt = rowAt && rowAt[0]?.colSpan === 3 && rowAt[0]?.bold === true;
          if (isTotalRowAt) return '#94a3b8';
          return '#e5e7eb';
        },
        fillColor: (rowIndex: number, node: any) => {
          if (rowIndex === 0) return '#3b82f6';
          const row = node?.table?.body?.[rowIndex];
          const isTotalRow = row && row[0]?.colSpan === 3 && row[0]?.bold === true && row[3]?.bold === true;
          if (isTotalRow) return '#e2e8f0';
          return rowIndex % 2 === 0 ? '#f3f4f6' : null;
        },
      },
      margin: [0, 5, 0, 15] as [number, number, number, number],
    };

    content.push(table);
    return content;
  }

  private buildSleepDailySummaryTable(data: SleepDailyData[]): any {
    const tableBody: any[][] = [
      [
        { text: this.t('date'), style: 'tableHeader' },
        { text: this.t('sleepHours'), style: 'tableHeader' },
      ],
    ];

    data.forEach((day) => {
      tableBody.push([
        formatDate(new Date(day.date)),
        day.totalHours ? day.totalHours.toFixed(1) : '0',
      ]);
    });

    return {
      table: {
        headerRows: 1,
        widths: ['50%', '50%'],
        body: tableBody,
      },
      layout: {
        fillColor: (rowIndex: number) => (rowIndex === 0 ? '#3b82f6' : rowIndex % 2 === 0 ? '#f3f4f6' : null),
      },
      margin: [0, 5, 0, 10] as [number, number, number, number],
    };
  }

  /**
   * Build feeding chart using Chart.js (stacked bar chart)
   */
  private async buildFeedingChartJS(data: FeedingDailyData[]): Promise<any> {
    const labels = data.map((d) => formatDate(new Date(d.date)));
    const maxEntries = Math.max(
      1,
      ...data.map((d) => d.natural + d.bottle_breastmilk + d.formula)
    );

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
        animation: false,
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
            ticks: {
              stepSize: 1,
              precision: 0,
            },
            min: 0,
            max: maxEntries,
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

  private async buildFeedingSingleChartJS(
    data: FeedingDailyData[],
    type: FeedingType
  ): Promise<any | null> {
    const labels = data.map((d) => formatDate(new Date(d.date)));
    const values = data.map((d) => d[type]);
    const hasData = values.some((value) => value > 0);
    if (!hasData) return null;

    const maxEntries = Math.max(1, ...values);
    const colors: Record<FeedingType, { background: string; border: string }> = {
      natural: { background: '#10b981', border: '#059669' },
      bottle_breastmilk: { background: '#3b82f6', border: '#2563eb' },
      formula: { background: '#f59e0b', border: '#d97706' },
    };

    const chartConfig: ChartConfiguration = {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: this.formatFeedingType(type),
            data: values,
            backgroundColor: colors[type].background,
            borderColor: colors[type].border,
            borderWidth: 1,
          },
        ],
      },
      options: {
        responsive: false,
        animation: false,
        plugins: {
          legend: {
            display: true,
            position: 'bottom',
          },
          title: {
            display: true,
            text: `${this.t('dailyFeedingChart')} - ${this.formatFeedingType(type)}`,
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
              text: this.t('entries'),
            },
            ticks: {
              stepSize: 1,
              precision: 0,
            },
            min: 0,
            max: maxEntries,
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

  private async buildFeedingVolumeChartJS(data: FeedingDailyData[]): Promise<any | null> {
    const hasVolume = data.some((d) => (d.totalMl || 0) > 0);
    if (!hasVolume) return null;

    const labels = data.map((d) => formatDate(new Date(d.date)));
    const chartConfig: ChartConfiguration = {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: `${this.t('amount')} (ml)`,
            data: data.map((d) => Math.round(d.totalMl || 0)),
            backgroundColor: '#60a5fa',
            borderColor: '#3b82f6',
            borderWidth: 1,
          },
        ],
      },
      options: {
        responsive: false,
        animation: false,
        plugins: {
          legend: {
            display: true,
            position: 'bottom',
          },
          title: {
            display: true,
            text: this.t('dailyFeedingVolumeChart'),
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
              text: this.t('amount'),
            },
            beginAtZero: true,
          },
        },
      },
    };

    const canvas = document.createElement('canvas');
    canvas.width = 500;
    canvas.height = 260;
    const chart = new Chart(canvas, chartConfig);

    await new Promise(resolve => setTimeout(resolve, 100));

    const imageData = canvas.toDataURL('image/png');
    chart.destroy();

    return {
      image: imageData,
      width: 500,
      margin: [0, 5, 0, 10] as [number, number, number, number],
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
    const maxEntries = Math.max(
      1,
      ...data.map((d) => d.wet + d.poop + d.mixed)
    );

    const wetData = data.map(d => d.wet);
    const poopData = data.map(d => d.poop);
    const mixedData = data.map(d => d.mixed);

    const chartConfig: ChartConfiguration = {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: this.t('wet'),
            data: wetData,
            backgroundColor: 'rgba(59, 130, 246, 0.6)',
            borderColor: 'rgb(59, 130, 246)',
            borderWidth: 1,
            stack: 'stack0'
          },
          {
            label: this.t('poop'),
            data: poopData,
            backgroundColor: 'rgba(245, 158, 11, 0.6)',
            borderColor: 'rgb(245, 158, 11)',
            borderWidth: 1,
            stack: 'stack0'
          },
          {
            label: this.t('mixed'),
            data: mixedData,
            backgroundColor: 'rgba(107, 114, 128, 0.6)',
            borderColor: 'rgb(107, 114, 128)',
            borderWidth: 1,
            stack: 'stack0'
          }
        ]
      },
      options: {
        responsive: false,
        animation: false,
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
              stepSize: 1,
              precision: 0
            },
            min: 0,
            max: maxEntries,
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

  private async buildDiaperSingleChartJS(
    data: DiaperDailyData[],
    kind: 'wet' | 'poop' | 'mixed'
  ): Promise<any | null> {
    const labels = data.map(d => {
      const date = new Date(d.date);
      return date.toLocaleDateString(this.translate.currentLang === 'ro' ? 'ro-RO' : 'it-IT', {
        month: 'short',
        day: 'numeric'
      });
    });

    const values = data.map(d => d[kind]);
    const hasData = values.some((value) => value > 0);
    if (!hasData) return null;

    const maxEntries = Math.max(1, ...values);
    const colors: Record<'wet' | 'poop' | 'mixed', { background: string; border: string }> = {
      wet: { background: 'rgba(59, 130, 246, 0.6)', border: 'rgb(59, 130, 246)' },
      poop: { background: 'rgba(245, 158, 11, 0.6)', border: 'rgb(245, 158, 11)' },
      mixed: { background: 'rgba(107, 114, 128, 0.6)', border: 'rgb(107, 114, 128)' },
    };

    const chartConfig: ChartConfiguration = {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: this.formatDiaperKind(kind),
            data: values,
            backgroundColor: colors[kind].background,
            borderColor: colors[kind].border,
            borderWidth: 1,
          },
        ],
      },
      options: {
        responsive: false,
        animation: false,
        plugins: {
          legend: {
            position: 'top',
            labels: {
              font: { size: 10 }
            }
          },
          title: {
            display: true,
            text: `${this.t('diaperChangesChart')} - ${this.formatDiaperKind(kind)}`,
            font: { size: 14, weight: 'bold' }
          }
        },
        scales: {
          x: {
            ticks: { font: { size: 9 } },
            title: {
              display: true,
              text: this.t('date'),
              font: { size: 10 }
            }
          },
          y: {
            beginAtZero: true,
            ticks: {
              font: { size: 9 },
              stepSize: 1,
              precision: 0
            },
            min: 0,
            max: maxEntries,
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
    if (options.diaperFilters.includeChart && entries.length > 0) {
      const chartData = computeDiaperSeriesByDay(entries, options.dateFrom, options.dateTo);
      if (options.diaperFilters.chartMode === 'stacked') {
        const chart = await this.buildDiaperChartJS(chartData);
        content.push(chart);
      } else {
        const kinds: Array<'wet' | 'poop' | 'mixed'> = ['wet', 'poop', 'mixed'];
        for (const kind of kinds) {
          const chart = await this.buildDiaperSingleChartJS(chartData, kind);
          if (chart) content.push(chart);
        }
      }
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

    const filteredEntries = entries;

    if (filteredEntries.length > 0) {
      const chartData = computeSleepSeriesByDay(filteredEntries, options.dateFrom, options.dateTo);
      if (options.sleepFilters.includeChart) {
        const chart = await this.buildSleepChartJS(chartData);
        content.push(chart);
      }
    }

    if (filteredEntries.length === 0) {
      content.push({ text: this.t('noSleepEntries'), italics: true, margin: [0, 5, 0, 10] as [number, number, number, number] });
      return content;
    }

    const tableBody: any[][] = [
      [
        { text: this.t('date'), style: 'tableHeader' },
        { text: this.t('timeRange'), style: 'tableHeader' },
        { text: this.t('sleepQuality'), style: 'tableHeader' },
        { text: this.t('hours'), style: 'tableHeader' },
      ],
    ];

    const sorted = [...filteredEntries].sort(
      (a, b) => new Date(a.start).getTime() - new Date(b.start).getTime()
    );

    let currentDate = '';
    let dailyMinutes = 0;

    const flushTotalRow = () => {
      if (!currentDate) return;
      const hours = dailyMinutes / 60;
      tableBody.push([
        { text: currentDate, bold: true, colSpan: 3 },
        {},
        {},
        { text: hours.toFixed(1), bold: true },
      ]);
      dailyMinutes = 0;
    };

    sorted.forEach((entry) => {
      const startDate = new Date(entry.start);
      const endDate = new Date(entry.end);
      const dateLabel = formatDate(startDate);

      if (currentDate && currentDate !== dateLabel) {
        flushTotalRow();
      }

      currentDate = dateLabel;
      const durationMinutes = calculateDurationMinutes(entry.start, entry.end);
      dailyMinutes += durationMinutes;

      const interval = `${this.formatTime(startDate)} - ${this.formatTime(endDate)}`;
      tableBody.push([
        dateLabel,
        interval,
        this.formatSleepQuality(entry.quality),
        (durationMinutes / 60).toFixed(1),
      ]);
    });

    flushTotalRow();

    const table: any = {
      table: {
        headerRows: 1,
        widths: ['20%', '25%', '30%', '25%'],
        body: tableBody,
      },
      layout: {
        hLineWidth: (i: number, node: any) => {
          const rowAbove = node?.table?.body?.[i - 1];
          const isTotalRowAbove = rowAbove && rowAbove[0]?.colSpan === 3 && rowAbove[0]?.bold === true;
          if (isTotalRowAbove) return 1.5;
          const rowAt = node?.table?.body?.[i];
          const isTotalRowAt = rowAt && rowAt[0]?.colSpan === 3 && rowAt[0]?.bold === true;
          if (isTotalRowAt) return 1.5;
          return 0.5;
        },
        hLineColor: (i: number, node: any) => {
          const rowAbove = node?.table?.body?.[i - 1];
          const isTotalRowAbove = rowAbove && rowAbove[0]?.colSpan === 3 && rowAbove[0]?.bold === true;
          if (isTotalRowAbove) return '#94a3b8';
          const rowAt = node?.table?.body?.[i];
          const isTotalRowAt = rowAt && rowAt[0]?.colSpan === 3 && rowAt[0]?.bold === true;
          if (isTotalRowAt) return '#94a3b8';
          return '#e5e7eb';
        },
        fillColor: (rowIndex: number, node: any) => {
          if (rowIndex === 0) return '#3b82f6';
          const row = node?.table?.body?.[rowIndex];
          const isTotalRow =
            row &&
            row[0]?.bold === true &&
            row[0]?.colSpan === 3 &&
            row[3]?.bold === true;
          if (isTotalRow) return '#e2e8f0';
          return rowIndex % 2 === 0 ? '#f3f4f6' : null;
        },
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
      wet: this.t('wet'),
      poop: this.t('poop'),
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

  private filterSleepByQuality(entries: SleepEntry[], qualities: SleepQuality[]): SleepEntry[] {
    if (!qualities || qualities.length === 0) return [];
    return entries.filter((entry) => !entry.quality || qualities.includes(entry.quality));
  }

  private formatTime(date: Date): string {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  }

  private formatSleepQuality(quality?: SleepQuality): string {
    if (!quality) return this.translate.instant('sleeping.unknownQuality');
    const map: Record<SleepQuality, string> = {
      excellent: this.translate.instant('sleeping.qualityExcellent'),
      good: this.translate.instant('sleeping.qualityGood'),
      fair: this.translate.instant('sleeping.qualityFair'),
      poor: this.translate.instant('sleeping.qualityPoor'),
      'very-poor': this.translate.instant('sleeping.qualityVeryPoor'),
    };
    return map[quality] || this.translate.instant('sleeping.unknownQuality');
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
