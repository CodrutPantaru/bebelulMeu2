import { Component, OnInit, inject, signal, computed, Renderer2, effect } from '@angular/core';
import { CommonModule, DOCUMENT } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Header } from '../../components/header/header';
import { PageFooterComponent } from '../../components/page-footer/page-footer.component';
import { ReportDataService } from '../../services/report-data.service';
import { ReportPdfService } from '../../services/report-pdf.service';
import { VaccineService } from '../../services/vaccine.service';
import { StorageService } from '../../services/storage.service';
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
  FeedingType,
  ChartMode,
  SleepQuality,
} from '../../models/report-types';
import { Measurement } from '../../models/measurement.model';
import { computeSummary, filterByDateRange } from '../../utils/report-utils';
import { AnalyticsService } from '../../services/analytics.service';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    TranslateModule,
    Header,
    PageFooterComponent,
  ],
  templateUrl: './reports.component.html',
  styleUrl: './reports.component.scss',
})
export class ReportsComponent implements OnInit {
  private reportDataService = inject(ReportDataService);
  private reportPdfService = inject(ReportPdfService);
  private vaccineService = inject(VaccineService);
  private storage = inject(StorageService);
  private renderer = inject(Renderer2);
  private translate = inject(TranslateService);
  private document = inject(DOCUMENT);
  private analytics = inject(AnalyticsService);
  isDarkMode = false;

  // Date range
  dateFrom = signal<string>(this.getDefaultFromDate());
  dateTo = signal<string>(this.getDefaultToDate());

  // Section toggles
  includeFeeding = signal(true);
  includeDiapers = signal(true);
  includeSleep = signal(true);
  includeTreatments = signal(true);
  includeVaccinations = signal(true);
  includeMeasurements = signal(true);
  includeTemperature = signal(true);
  includeDiversification = signal(true);
  includeDevelopment = signal(true);
  includeTeething = signal(true);
  includeStocks = signal(true);

  // Feeding filters
  feedingTypeNatural = signal(true);
  feedingTypeBottle = signal(true);
  feedingTypeFormula = signal(true);
  feedingIncludeChart = signal(true);
  feedingChartMode = signal<ChartMode>('stacked');

  // Diaper filters
  diaperIncludeChart = signal(true);
  diaperChartMode = signal<ChartMode>('stacked');

  // Sleep quality filters
  sleepQualityExcellent = signal(true);
  sleepQualityGood = signal(true);
  sleepQualityFair = signal(true);
  sleepQualityPoor = signal(true);
  sleepQualityVeryPoor = signal(true);

  // Child name
  childName = signal<string>('');

  // Data
  allFeedingEntries = signal<FeedingEntry[]>([]);
  allDiaperEntries = signal<DiaperEntry[]>([]);
  allSleepEntries = signal<SleepEntry[]>([]);
  allTreatmentEntries = signal<TreatmentEntry[]>([]);
  allVaccineEntries = signal<VaccineEntry[]>([]);
  allMeasurementEntries = signal<Measurement[]>([]);
  allTemperatureEntries = signal<TemperatureEntry[]>([]);
  allDiversificareEntries = signal<DiversificareEntry[]>([]);
  allDevelopmentEntries = signal<DevelopmentEntry[]>([]);
  allTeethingEntries = signal<TeethingEntry[]>([]);
  allDiaperStocks = signal<DiaperStockEntry[]>([]);
  allFormulaStocks = signal<FormulaStockEntry[]>([]);
  allMedicineStocks = signal<MedicineStockEntry[]>([]);

  // Computed filtered data
  filteredFeedingEntries = computed(() => {
    return filterByDateRange(
      this.allFeedingEntries(),
      (e) => e.datetime,
      new Date(this.dateFrom()),
      new Date(this.dateTo())
    );
  });

  filteredDiaperEntries = computed(() => {
    return filterByDateRange(
      this.allDiaperEntries(),
      (e) => e.datetime,
      new Date(this.dateFrom()),
      new Date(this.dateTo())
    );
  });

  filteredSleepEntries = computed(() => {
    const byDate = filterByDateRange(
      this.allSleepEntries(),
      (e) => e.start,
      new Date(this.dateFrom()),
      new Date(this.dateTo())
    );
    const qualities = this.getSelectedSleepQualities();
    if (qualities.length === 0) return [];
    return byDate.filter((entry) => !entry.quality || qualities.includes(entry.quality));
  });

  filteredTreatmentEntries = computed(() => {
    return filterByDateRange(
      this.allTreatmentEntries(),
      (e) => e.datetime,
      new Date(this.dateFrom()),
      new Date(this.dateTo())
    );
  });

  filteredVaccineEntries = computed(() => {
    // Get all vaccines from service
    const timeline = this.vaccineService.personalizedTimeline();
    const optionalVaccines = this.vaccineService.getOptionalVaccinesSignal();
    const allVaccines = [...timeline, ...optionalVaccines];
    
    // Get done vaccines from storage
    const doneEntries = this.allVaccineEntries();
    const doneIds = new Set(doneEntries.map(v => v.id));
    const doneMap = new Map(doneEntries.map(v => [v.id, v]));
    
    // Build complete list with status
    const completeList: VaccineEntry[] = allVaccines.map(v => {
      const done = doneMap.get(v.id);
      if (done) {
        return done; // Already done, return from storage
      } else {
        // Not done, create entry with scheduled status
        return {
          id: v.id,
          date: (v.dueDate instanceof Date ? v.dueDate : new Date(v.dueDate)).toISOString().split('T')[0],
          name: v.name,
          status: 'scheduled' as const,
          notes: v.diseases || ''
        };
      }
    });
    
    return completeList.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  });

  filteredMeasurementEntries = computed(() => {
    return filterByDateRange(
      this.allMeasurementEntries(),
      (e) => (e.date instanceof Date ? e.date.toISOString() : new Date(e.date).toISOString()),
      new Date(this.dateFrom()),
      new Date(this.dateTo())
    );
  });

  filteredTemperatureEntries = computed(() => {
    return filterByDateRange(
      this.allTemperatureEntries(),
      (e) => e.datetime,
      new Date(this.dateFrom()),
      new Date(this.dateTo())
    );
  });

  filteredDiversificareEntries = computed(() => {
    return filterByDateRange(
      this.allDiversificareEntries(),
      (e) => e.introducedAt,
      new Date(this.dateFrom()),
      new Date(this.dateTo())
    );
  });

  filteredDevelopmentEntries = computed(() => {
    return filterByDateRange(
      this.allDevelopmentEntries().filter(d => !!d.completedAt) as any,
      (e: any) => e.completedAt,
      new Date(this.dateFrom()),
      new Date(this.dateTo())
    );
  });

  filteredTeethingEntries = computed(() => {
    return filterByDateRange(
      this.allTeethingEntries().filter(t => !!t.emergedAt) as any,
      (e: any) => e.emergedAt,
      new Date(this.dateFrom()),
      new Date(this.dateTo())
    );
  });

  // Computed summary
  summary = computed<ReportSummary>(() => {
    return computeSummary(
      this.filteredFeedingEntries(),
      this.filteredDiaperEntries(),
      this.filteredSleepEntries(),
      this.filteredTreatmentEntries(),
      this.filteredVaccineEntries(),
      this.filteredMeasurementEntries(),
      this.filteredTemperatureEntries(),
      this.filteredDiversificareEntries(),
      this.filteredDevelopmentEntries(),
      this.filteredTeethingEntries(),
      this.allDiaperStocks(),
      this.allFormulaStocks(),
      this.allMedicineStocks(),
      new Date(this.dateFrom()),
      new Date(this.dateTo())
    );
  });

  // UI state
  isGenerating = signal(false);
  private prefsReady = signal(false);

  constructor() {
    // Read initial dark mode state from HTML element
    const htmlElement = this.document.documentElement;
    this.isDarkMode = htmlElement.classList.contains('dark');
    
    // Watch for dark mode changes from header
    const observer = new MutationObserver(() => {
      this.isDarkMode = htmlElement.classList.contains('dark');
    });
    
    observer.observe(htmlElement, {
      attributes: true,
      attributeFilter: ['class']
    });

    effect(() => {
      if (!this.prefsReady()) return;
      this.storage.saveReportPrefs({
        dateFrom: this.dateFrom(),
        dateTo: this.dateTo(),
        includeFeeding: this.includeFeeding(),
        includeDiapers: this.includeDiapers(),
        includeSleep: this.includeSleep(),
        includeTreatments: this.includeTreatments(),
        includeVaccinations: this.includeVaccinations(),
        includeMeasurements: this.includeMeasurements(),
        includeTemperature: this.includeTemperature(),
        includeDiversification: this.includeDiversification(),
        includeDevelopment: this.includeDevelopment(),
        includeTeething: this.includeTeething(),
        includeStocks: this.includeStocks(),
        feedingTypeNatural: this.feedingTypeNatural(),
        feedingTypeBottle: this.feedingTypeBottle(),
        feedingTypeFormula: this.feedingTypeFormula(),
        feedingIncludeChart: this.feedingIncludeChart(),
        feedingChartMode: this.feedingChartMode(),
        diaperIncludeChart: this.diaperIncludeChart(),
        diaperChartMode: this.diaperChartMode(),
        sleepQualityExcellent: this.sleepQualityExcellent(),
        sleepQualityGood: this.sleepQualityGood(),
        sleepQualityFair: this.sleepQualityFair(),
        sleepQualityPoor: this.sleepQualityPoor(),
        sleepQualityVeryPoor: this.sleepQualityVeryPoor(),
      });
    });
  }

  ngOnInit() {
    this.loadData();
    this.loadReportPrefs();
  }

  /**
   * Load all data from storage
   */
  private loadData() {
    this.allFeedingEntries.set(this.reportDataService.getFeedingEntries());
    this.allDiaperEntries.set(this.reportDataService.getDiaperEntries());
    this.allSleepEntries.set(this.reportDataService.getSleepEntries());
    this.allTreatmentEntries.set(this.reportDataService.getTreatmentEntries());
    this.allVaccineEntries.set(this.reportDataService.getVaccineEntries());
    this.allMeasurementEntries.set(this.reportDataService.getMeasurementEntries());
    this.allTemperatureEntries.set(this.reportDataService.getTemperatureEntries());
    this.allDiversificareEntries.set(this.reportDataService.getDiversificareEntries());
    this.allDevelopmentEntries.set(this.reportDataService.getDevelopmentEntries());
    this.allTeethingEntries.set(this.reportDataService.getTeethingEntries());
    this.allDiaperStocks.set(this.reportDataService.getDiaperStocks());
    this.allFormulaStocks.set(this.reportDataService.getFormulaStocks());
    this.allMedicineStocks.set(this.reportDataService.getMedicineStocks());
    this.childName.set(this.reportDataService.getChildName());
  }

  private loadReportPrefs() {
    const prefs = this.storage.getReportPrefs();
    if (!prefs) {
      this.prefsReady.set(true);
      return;
    }

    const applyBool = (value: any, setter: (v: boolean) => void) => {
      if (typeof value === 'boolean') setter(value);
    };
    const applyString = (value: any, setter: (v: string) => void) => {
      if (typeof value === 'string' && value.length > 0) setter(value);
    };

    applyString(prefs.dateFrom, (v) => this.dateFrom.set(v));
    applyString(prefs.dateTo, (v) => this.dateTo.set(v));

    applyBool(prefs.includeFeeding, (v) => this.includeFeeding.set(v));
    applyBool(prefs.includeDiapers, (v) => this.includeDiapers.set(v));
    applyBool(prefs.includeSleep, (v) => this.includeSleep.set(v));
    applyBool(prefs.includeTreatments, (v) => this.includeTreatments.set(v));
    applyBool(prefs.includeVaccinations, (v) => this.includeVaccinations.set(v));
    applyBool(prefs.includeMeasurements, (v) => this.includeMeasurements.set(v));
    applyBool(prefs.includeTemperature, (v) => this.includeTemperature.set(v));
    applyBool(prefs.includeDiversification, (v) => this.includeDiversification.set(v));
    applyBool(prefs.includeDevelopment, (v) => this.includeDevelopment.set(v));
    applyBool(prefs.includeTeething, (v) => this.includeTeething.set(v));
    applyBool(prefs.includeStocks, (v) => this.includeStocks.set(v));

    applyBool(prefs.feedingTypeNatural, (v) => this.feedingTypeNatural.set(v));
    applyBool(prefs.feedingTypeBottle, (v) => this.feedingTypeBottle.set(v));
    applyBool(prefs.feedingTypeFormula, (v) => this.feedingTypeFormula.set(v));
    applyBool(prefs.feedingIncludeChart, (v) => this.feedingIncludeChart.set(v));
    if (prefs.feedingChartMode === 'stacked' || prefs.feedingChartMode === 'separate') {
      this.feedingChartMode.set(prefs.feedingChartMode);
    }

    applyBool(prefs.diaperIncludeChart, (v) => this.diaperIncludeChart.set(v));
    if (prefs.diaperChartMode === 'stacked' || prefs.diaperChartMode === 'separate') {
      this.diaperChartMode.set(prefs.diaperChartMode);
    }

    applyBool(prefs.sleepQualityExcellent, (v) => this.sleepQualityExcellent.set(v));
    applyBool(prefs.sleepQualityGood, (v) => this.sleepQualityGood.set(v));
    applyBool(prefs.sleepQualityFair, (v) => this.sleepQualityFair.set(v));
    applyBool(prefs.sleepQualityPoor, (v) => this.sleepQualityPoor.set(v));
    applyBool(prefs.sleepQualityVeryPoor, (v) => this.sleepQualityVeryPoor.set(v));

    this.prefsReady.set(true);
  }

  /**
   * Get default "from" date (30 days ago)
   */
  private getDefaultFromDate(): string {
    const date = new Date();
    date.setDate(date.getDate() - 30);
    return this.formatDateForInput(date);
  }

  /**
   * Get default "to" date (today)
   */
  private getDefaultToDate(): string {
    return this.formatDateForInput(new Date());
  }

  /**
   * Format date for HTML date input (YYYY-MM-DD)
   */
  private formatDateForInput(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  /**
   * Generate and download PDF report
   */
  async generatePdf() {
    if (this.isGenerating()) return;

    this.isGenerating.set(true);

    try {
      const options = this.buildReportOptions();
      const summary = this.summary();

      // Get filtered entries for selected types
      const feedingEntries = this.filteredFeedingEntries().filter((e) =>
        options.feedingFilters.types.includes(e.type)
      );

      await this.reportPdfService.downloadPdf(
        this.childName(),
        options,
        summary,
        feedingEntries,
        this.filteredDiaperEntries(),
        this.filteredSleepEntries(),
        this.filteredTreatmentEntries(),
        this.filteredVaccineEntries(),
        this.filteredMeasurementEntries(),
        this.filteredTemperatureEntries(),
        this.filteredDiversificareEntries(),
        this.filteredDevelopmentEntries(),
        this.filteredTeethingEntries(),
        this.allDiaperStocks(),
        this.allFormulaStocks(),
        this.allMedicineStocks()
      );
      this.analytics.trackCoreAction('report_exported', 'reports');
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert(this.translate.instant('reports.pdfError'));
    } finally {
      this.isGenerating.set(false);
    }
  }

  /**
   * Build report options from current form state
   */
  private buildReportOptions(): ReportOptions {
    const selectedTypes: FeedingType[] = [];
    if (this.feedingTypeNatural()) selectedTypes.push('natural');
    if (this.feedingTypeBottle()) selectedTypes.push('bottle_breastmilk');
    if (this.feedingTypeFormula()) selectedTypes.push('formula');

    return {
      dateFrom: new Date(this.dateFrom()),
      dateTo: new Date(this.dateTo()),
      includeSections: {
        feeding: this.includeFeeding(),
        diapers: this.includeDiapers(),
        sleep: this.includeSleep(),
        treatments: this.includeTreatments(),
        vaccinations: this.includeVaccinations(),
        measurements: this.includeMeasurements(),
        temperature: this.includeTemperature(),
        diversification: this.includeDiversification(),
        development: this.includeDevelopment(),
        teething: this.includeTeething(),
        stocks: this.includeStocks(),
      },
      feedingFilters: {
        types: selectedTypes,
        includeChart: this.feedingIncludeChart(),
        chartMode: this.feedingChartMode(),
      },
      diaperFilters: {
        includeChart: this.diaperIncludeChart(),
        chartMode: this.diaperChartMode(),
      },
      sleepFilters: {
        includeChart: true,
        qualities: this.getSelectedSleepQualities(),
      },
    };
  }

  /**
   * Check if at least one section is selected
   */
  hasSelectedSections(): boolean {
    return (
      this.includeFeeding() ||
      this.includeDiapers() ||
      this.includeSleep() ||
      this.includeTreatments() ||
      this.includeVaccinations() ||
      this.includeMeasurements() ||
      this.includeTemperature() ||
      this.includeDiversification() ||
      this.includeDevelopment() ||
      this.includeTeething() ||
      this.includeStocks()
    );
  }

  /**
   * Check if at least one feeding type is selected
   */
  hasSelectedFeedingTypes(): boolean {
    return (
      this.feedingTypeNatural() || this.feedingTypeBottle() || this.feedingTypeFormula()
    );
  }

  /**
   * Check if at least one sleep quality is selected
   */
  hasSelectedSleepQualities(): boolean {
    return (
      this.sleepQualityExcellent() ||
      this.sleepQualityGood() ||
      this.sleepQualityFair() ||
      this.sleepQualityPoor() ||
      this.sleepQualityVeryPoor()
    );
  }

  /**
   * Validate form before PDF generation
   */
  canGeneratePdf(): boolean {
    if (!this.dateFrom() || !this.dateTo()) return false;
    if (new Date(this.dateFrom()) > new Date(this.dateTo())) return false;
    if (!this.hasSelectedSections()) return false;
    if (this.includeFeeding() && !this.hasSelectedFeedingTypes()) return false;
    if (this.includeSleep() && !this.hasSelectedSleepQualities()) return false;
    return true;
  }

  /**
   * Check if date range is invalid (from > to)
   */
  isDateRangeInvalid(): boolean {
    if (!this.dateFrom() || !this.dateTo()) return false;
    return new Date(this.dateFrom()) > new Date(this.dateTo());
  }

  private getSelectedSleepQualities(): SleepQuality[] {
    const qualities: SleepQuality[] = [];
    if (this.sleepQualityExcellent()) qualities.push('excellent');
    if (this.sleepQualityGood()) qualities.push('good');
    if (this.sleepQualityFair()) qualities.push('fair');
    if (this.sleepQualityPoor()) qualities.push('poor');
    if (this.sleepQualityVeryPoor()) qualities.push('very-poor');
    return qualities;
  }
}
