import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { Header } from '../header/header';
import { PageFooterComponent } from '../page-footer/page-footer.component';
import { MonthlyReportsService, MonthlySummary } from '../../services/monthly-reports.service';
import { StorageService } from '../../services/storage.service';
import { ToastService, ToastMessage } from '../../services/toast.service';
import { TranslateService, TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-monthly-reports',
  standalone: true,
  imports: [CommonModule, FormsModule, Header, PageFooterComponent, TranslateModule],
  templateUrl: './monthly-reports.component.html',
  styleUrls: ['./monthly-reports.component.css']
})
export class MonthlyReportsComponent implements OnInit {
  private monthlyReportsService = inject(MonthlyReportsService);
  private storage = inject(StorageService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private toastService = inject(ToastService);
  private translate = inject(TranslateService);

  currentMonth = signal<number>(new Date().getMonth() + 1);
  currentYear = signal<number>(new Date().getFullYear());
  selectedChildId = signal<string>('');
  
  isLoading = signal<boolean>(false);
  error = signal<string | null>(null);
  monthlySummary = signal<MonthlySummary | null>(null);

  children = computed(() => this.storage.children());

  private getSelectedChildBirthMonthYear(): { year: number; month: number } | null {
    const child = this.storage.getChild(this.selectedChildId()) || this.storage.getActiveChild();
    if (!child?.birthDate) return null;
    const d = new Date(child.birthDate);
    return { year: d.getFullYear(), month: d.getMonth() + 1 };
  }

  isAtBirthMonth(): boolean {
    const birth = this.getSelectedChildBirthMonthYear();
    if (!birth) return false;
    return this.currentYear() === birth.year && this.currentMonth() === birth.month;
  }
  
  monthName = computed(() => {
    const monthKeys = [
      'monthlyReports.months.january', 'monthlyReports.months.february', 'monthlyReports.months.march',
      'monthlyReports.months.april', 'monthlyReports.months.may', 'monthlyReports.months.june',
      'monthlyReports.months.july', 'monthlyReports.months.august', 'monthlyReports.months.september',
      'monthlyReports.months.october', 'monthlyReports.months.november', 'monthlyReports.months.december'
    ];
    return this.translate.instant(monthKeys[this.currentMonth() - 1]);
  });

  ngOnInit(): void {
    const children = this.storage.children();

    if (children.length === 0) {
      this.error.set(this.translate.instant('monthlyReports.errors.noChildren'));
      return;
    }

    // Get childId from route parameters first
    this.route.queryParams.subscribe(params => {
      let childId = params['childId'];
      
      if (!childId) {
        const activeChild = this.storage.getActiveChild();
        childId = activeChild?.id || children[0]?.id;
      }

      if (childId) {
        this.selectedChildId.set(childId);
        this.loadMonthlySummary();
      } else {
        this.error.set(this.translate.instant('monthlyReports.errors.selectChild'));
      }
    });
  }

  loadMonthlySummary(): void {
    const childId = this.selectedChildId();
    if (!childId) {
      this.error.set(this.translate.instant('monthlyReports.errors.selectChild'));
      return;
    }

    this.isLoading.set(true);
    this.error.set(null);

    try {
      const summary = this.monthlyReportsService.getMonthlySummary(
        childId,
        this.currentYear(),
        this.currentMonth()
      );
      this.monthlySummary.set(summary);
    } catch (err: any) {
      this.error.set(err.message || this.translate.instant('monthlyReports.errors.loadError'));
    } finally {
      this.isLoading.set(false);
    }
  }

  previousMonth(): void {
    let month = this.currentMonth() - 1;
    let year = this.currentYear();

    if (month < 1) {
      month = 12;
      year--;
    }

    const birth = this.getSelectedChildBirthMonthYear();
    if (birth) {
      const beforeBirth = year < birth.year || (year === birth.year && month < birth.month);
      if (beforeBirth) {
        this.toastService.show(this.translate.instant('monthlyReports.errors.noDataBeforeBirth'), 'info');
        return;
      }
    }

    this.currentMonth.set(month);
    this.currentYear.set(year);
    this.loadMonthlySummary();
  }

  nextMonth(): void {
    if (this.isCurrentMonth()) return;

    let month = this.currentMonth() + 1;
    let year = this.currentYear();

    if (month > 12) {
      month = 1;
      year++;
    }

    this.currentMonth.set(month);
    this.currentYear.set(year);
    this.loadMonthlySummary();
  }

  isCurrentMonth(): boolean {
    const today = new Date();
    return this.currentMonth() === today.getMonth() + 1 && this.currentYear() === today.getFullYear();
  }

  onChildChange(): void {
    this.loadMonthlySummary();
  }

  onGoHome(): void {
    this.router.navigate(['/']);
  }

  getTrendEmoji(trend: string | undefined): string {
    switch (trend) {
      case 'increasing':
        return '📈';
      case 'decreasing':
        return '📉';
      default:
        return '➡️';
    }
  }

  exportToPDF(): void {
    const summary = this.monthlySummary();
    if (!summary) return;

    try {
      // Create a simple PDF-like export
      const doc = this.generatePDFContent(summary);
      
      // Use the browser's print dialog
      const printWindow = window.open('', '', 'width=800,height=600');
      if (printWindow) {
        printWindow.document.write(doc);
        printWindow.document.close();
        printWindow.print();
      }

      this.toastService.show(this.translate.instant('monthlyReports.exportSuccess'), 'success');
    } catch (err) {
      this.toastService.show(this.translate.instant('monthlyReports.exportError'), 'error');
    }
  }

  shareReport(): void {
    const summary = this.monthlySummary();
    if (!summary) return;

    const text = `
Raport Lunar - ${summary.childName}
${summary.monthName} ${summary.year}

👶 Vârsta: ${summary.ageInMonths} luni

😴 Somn:
- Total: ${summary.sleep.totalHours}h
- Nopți: ${summary.sleep.totalNights}
- Avg/noapte: ${summary.sleep.avgHoursPerNight}h

🍼 Hrănire:
- Sesiuni: ${summary.feeding.totalSessions}
- Total: ${summary.feeding.totalVolume}ml
- Avg: ${summary.feeding.avgVolumePerSession}ml/sesiune

📏 Măsurători:
- Greutate: ${summary.measurements.latestWeight}kg (WHO P${summary.measurements.whoWeightPercentile})
- Înălțime: ${summary.measurements.latestHeight}cm (WHO P${summary.measurements.whoHeightPercentile})
`;

    if (navigator.share) {
      navigator.share({
        title: `Raport lunar - ${summary.childName}`,
        text: text
      }).catch(() => {
        // Fallback to copy to clipboard
        navigator.clipboard.writeText(text);
        this.toastService.show(this.translate.instant('monthlyReports.copiedToClipboard'), 'success');
      });
    } else {
      // Fallback to copy to clipboard
      navigator.clipboard.writeText(text);
      this.toastService.show(this.translate.instant('monthlyReports.copiedToClipboard'), 'success');
    }
  }

  private generatePDFContent(summary: MonthlySummary): string {
    const t = (key: string) => this.translate.instant(key);
    return `
<!DOCTYPE html>
<html>
<head>
  <title>${t('monthlyReports.pdf.monthlyReport')} - ${summary.childName}</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 20px; color: #333; }
    .header { text-align: center; margin-bottom: 30px; border-bottom: 3px solid #3b82f6; padding-bottom: 20px; }
    .header h1 { margin: 0; color: #1e293b; font-size: 28px; }
    .header p { margin: 5px 0; color: #64748b; }
    .section { margin: 30px 0; page-break-inside: avoid; }
    .section h2 { color: #3b82f6; border-left: 4px solid #3b82f6; padding-left: 15px; margin: 20px 0 15px 0; }
    .stats { display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; }
    .stat-box { border: 1px solid #e2e8f0; padding: 15px; border-radius: 8px; background: #f8fafc; }
    .stat-label { font-size: 12px; color: #64748b; font-weight: bold; text-transform: uppercase; }
    .stat-value { font-size: 24px; font-weight: bold; color: #1e293b; margin: 10px 0; }
    .stat-detail { font-size: 13px; color: #64748b; }
    table { width: 100%; border-collapse: collapse; margin: 15px 0; }
    th, td { text-align: left; padding: 12px; border-bottom: 1px solid #e2e8f0; }
    th { background: #f1f5f9; font-weight: bold; color: #1e293b; }
    .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0; text-align: center; color: #64748b; font-size: 12px; }
    @media print { body { margin: 0; padding: 0; } }
  </style>
</head>
<body>
  <div class="header">
    <h1>📊 ${t('monthlyReports.pdf.monthlyReport')}</h1>
    <p><strong>${summary.childName}</strong> - ${summary.monthName} ${summary.year}</p>
    <p>${t('monthlyReports.pdf.age')}: ${summary.ageInMonths} ${t('monthlyReports.pdf.months')}</p>
  </div>

  <div class="section">
    <h2>${t('monthlyReports.sleep.title')}</h2>
    <div class="stats">
      <div class="stat-box">
        <div class="stat-label">${t('monthlyReports.pdf.totalHours')}</div>
        <div class="stat-value">${summary.sleep.totalHours}h</div>
        <div class="stat-detail">${t('monthlyReports.pdf.trend')}: ${summary.sleep.trend}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">${t('monthlyReports.sleep.nights')}</div>
        <div class="stat-value">${summary.sleep.totalNights}</div>
        <div class="stat-detail">${t('monthlyReports.pdf.avgPerNight')}: ${summary.sleep.avgHoursPerNight}h/${t('monthlyReports.pdf.perNight')}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">${t('monthlyReports.pdf.naps')}</div>
        <div class="stat-value">${summary.sleep.totalNaps}</div>
        <div class="stat-detail">${t('monthlyReports.pdf.avgNapDuration')}: ${summary.sleep.avgNapDuration}h</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">${t('monthlyReports.pdf.nightRange')}</div>
        <div class="stat-value">${summary.sleep.shortestNight}h - ${summary.sleep.longestNight}h</div>
        <div class="stat-detail">${t('monthlyReports.pdf.shortest')} - ${t('monthlyReports.pdf.longest')}</div>
      </div>
    </div>
  </div>

  <div class="section">
    <h2>${t('monthlyReports.feeding.title')}</h2>
    <div class="stats">
      <div class="stat-box">
        <div class="stat-label">${t('monthlyReports.pdf.sessions')}</div>
        <div class="stat-value">${summary.feeding.totalSessions}</div>
        <div class="stat-detail">${t('monthlyReports.pdf.avgPerNight')}: ${summary.feeding.avgSessionsPerDay}/${t('monthlyReports.pdf.perDay')}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">${t('monthlyReports.pdf.totalVolume')}</div>
        <div class="stat-value">${summary.feeding.totalVolume}ml</div>
        <div class="stat-detail">${t('monthlyReports.pdf.avgPerNight')}: ${summary.feeding.avgVolumePerSession}ml/${t('monthlyReports.pdf.perSession')}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">${t('monthlyReports.feeding.breastfeeding')}</div>
        <div class="stat-value">${summary.feeding.breastfeedingSessions}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">${t('monthlyReports.feeding.formula')}</div>
        <div class="stat-value">${summary.feeding.formulaSessions}</div>
      </div>
    </div>
  </div>

  <div class="section">
    <h2>${t('monthlyReports.pdf.measurementsWho')}</h2>
    <table>
      <tr>
        <th>${t('monthlyReports.pdf.measurement')}</th>
        <th>${t('monthlyReports.pdf.value')}</th>
        <th>${t('monthlyReports.pdf.whoPercentile')}</th>
      </tr>
      <tr>
        <td>${t('monthlyReports.pdf.weight')}</td>
        <td>${summary.measurements.latestWeight ? summary.measurements.latestWeight + 'kg' : 'N/A'}</td>
        <td>P${summary.measurements.whoWeightPercentile || 'N/A'}</td>
      </tr>
      <tr>
        <td>${t('monthlyReports.pdf.height')}</td>
        <td>${summary.measurements.latestHeight ? summary.measurements.latestHeight + 'cm' : 'N/A'}</td>
        <td>P${summary.measurements.whoHeightPercentile || 'N/A'}</td>
      </tr>
      <tr>
        <td>${t('monthlyReports.pdf.headCircumference')}</td>
        <td>${summary.measurements.latestHeadCircumference ? summary.measurements.latestHeadCircumference + 'cm' : 'N/A'}</td>
        <td>P${summary.measurements.whoHeadCircumferencePercentile || 'N/A'}</td>
      </tr>
    </table>
  </div>

  <div class="section">
    <h2>${t('monthlyReports.diapers.title')}</h2>
    <div class="stats">
      <div class="stat-box">
        <div class="stat-label">${t('monthlyReports.pdf.total')}</div>
        <div class="stat-value">${summary.diapers.totalDiapers}</div>
        <div class="stat-detail">${t('monthlyReports.pdf.avgPerNight')}: ${summary.diapers.avgPerDay}/${t('monthlyReports.pdf.perDay')}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">${t('monthlyReports.pdf.wet')}</div>
        <div class="stat-value">${summary.diapers.wetDiapers}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">${t('monthlyReports.pdf.dirty')}</div>
        <div class="stat-value">${summary.diapers.poopDiapers}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">${t('monthlyReports.pdf.cost')}</div>
        <div class="stat-value">${summary.diapers.totalCost} RON</div>
      </div>
    </div>
  </div>

  <div class="footer">
    <p>${t('monthlyReports.pdf.generatedBy').replace('{{date}}', new Date().toLocaleDateString(this.translate.currentLang || 'ro-RO'))}</p>
  </div>
</body>
</html>
    `;
  }
}
