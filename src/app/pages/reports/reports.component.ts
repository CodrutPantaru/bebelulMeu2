import { Component, OnInit, inject, signal, computed, Renderer2 } from '@angular/core';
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
  ReportOptions,
  ReportSummary,
  FeedingType,
} from '../../models/report-types';
import { Measurement } from '../../models/measurement.model';
import { computeSummary, filterByDateRange } from '../../utils/report-utils';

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

  // Feeding filters
  feedingTypeNatural = signal(true);
  feedingTypeBottle = signal(true);
  feedingTypeFormula = signal(true);
  feedingIncludeChart = signal(true);

  // Sleep filters
  sleepIncludeChart = signal(true);

  // Child name
  childName = signal<string>('');

  // Data
  allFeedingEntries = signal<FeedingEntry[]>([]);
  allDiaperEntries = signal<DiaperEntry[]>([]);
  allSleepEntries = signal<SleepEntry[]>([]);
  allTreatmentEntries = signal<TreatmentEntry[]>([]);
  allVaccineEntries = signal<VaccineEntry[]>([]);
  allMeasurementEntries = signal<Measurement[]>([]);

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
    return filterByDateRange(
      this.allSleepEntries(),
      (e) => e.start,
      new Date(this.dateFrom()),
      new Date(this.dateTo())
    );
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

  // Computed summary
  summary = computed<ReportSummary>(() => {
    return computeSummary(
      this.filteredFeedingEntries(),
      this.filteredDiaperEntries(),
      this.filteredSleepEntries(),
      this.filteredTreatmentEntries(),
      this.filteredVaccineEntries(),
      this.filteredMeasurementEntries(),
      new Date(this.dateFrom()),
      new Date(this.dateTo())
    );
  });

  // UI state
  isGenerating = signal(false);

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
  }

  ngOnInit() {
    this.loadData();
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
    this.childName.set(this.reportDataService.getChildName());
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
        this.filteredMeasurementEntries()
      );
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
      },
      feedingFilters: {
        types: selectedTypes,
        includeChart: this.feedingIncludeChart(),
      },
      sleepFilters: {
        includeChart: this.sleepIncludeChart(),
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
      this.includeMeasurements()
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
   * Validate form before PDF generation
   */
  canGeneratePdf(): boolean {
    if (!this.dateFrom() || !this.dateTo()) return false;
    if (new Date(this.dateFrom()) > new Date(this.dateTo())) return false;
    if (!this.hasSelectedSections()) return false;
    if (this.includeFeeding() && !this.hasSelectedFeedingTypes()) return false;
    return true;
  }

  /**
   * Check if date range is invalid (from > to)
   */
  isDateRangeInvalid(): boolean {
    if (!this.dateFrom() || !this.dateTo()) return false;
    return new Date(this.dateFrom()) > new Date(this.dateTo());
  }
}
