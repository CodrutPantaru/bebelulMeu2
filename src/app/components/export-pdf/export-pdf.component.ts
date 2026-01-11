import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ExportService, ExportData } from '../../services/export.service';
import { StorageService } from '../../services/storage.service';
import { Header } from '../header/header';
import { PageFooterComponent } from '../page-footer/page-footer.component';

@Component({
  selector: 'app-export-pdf',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, Header, PageFooterComponent],
  templateUrl: './export-pdf.component.html',
  styleUrls: ['./export-pdf.component.css']
})
export class ExportPdfComponent implements OnInit {
  protected exportService = inject(ExportService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private storage = inject(StorageService);
  private sanitizer = inject(DomSanitizer);

  selectedChildId = signal<string | null>(null);
  startDate = signal<string>(this.getDefaultStartDate());
  endDate = signal<string>(this.getDefaultEndDate());
  
  exportData = signal<ExportData | null>(null);
  includeWeight = signal(true);
  includeSleep = signal(true);
  includeFeeding = signal(true);
  includeVaccines = signal(true);
  includeTreatments = signal(true);

  pdfIconSvg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
      <path d="M6 7V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v3" />
      <rect x="5" y="7" width="14" height="10" rx="1" />
      <path d="M9 13h6" />
      <path d="M12 10v6" />
      <path d="M8 17h8" />
    </svg>
  `;
  pdfIconSvgSafe: SafeHtml | null = null;

  isLoading = signal(false);
  error = signal<string | null>(null);
  generatedAt = new Date();

  ngOnInit(): void {
    this.pdfIconSvgSafe = this.sanitizer.bypassSecurityTrustHtml(this.pdfIconSvg);

    // Get child from query params or storage
    const childId = this.route.snapshot.queryParamMap.get('childId');
    const activeChild = this.storage.getActiveChild();
    const storedChildren = this.storage.children();

    if (childId) {
      this.selectedChildId.set(childId);
    } else if (activeChild) {
      this.selectedChildId.set(activeChild.id);
    } else if (storedChildren.length) {
      // Fallback: choose first saved child if no active one is set
      this.selectedChildId.set(storedChildren[0].id);
    }

    // Auto-generate if child is set; otherwise surface a clear error
    if (this.selectedChildId()) {
      setTimeout(() => this.generateExport(), 300);
    } else {
      this.error.set('Selectează sau adaugă un copil pentru a genera raportul.');
    }
  }

  generateExport(): void {
    if (!this.selectedChildId()) {
      this.error.set('Selectează copilul din ecranul principal.');
      return;
    }

    this.isLoading.set(true);
    this.error.set(null);

    try {
      const start = new Date(this.startDate());
      const end = new Date(this.endDate());
      end.setHours(23, 59, 59, 999);

      this.exportData.set(
        this.exportService.getExportData(this.selectedChildId()!, start, end)
      );
    } catch (err: any) {
      this.error.set(err.message || 'Eroare la generarea exportului');
    } finally {
      this.isLoading.set(false);
    }
  }

  printToPdf(): void {
    setTimeout(() => {
      window.print();
    }, 100);
  }

  goBack(): void {
    this.router.navigate(['/settings']);
  }

  private getDefaultStartDate(): string {
    const date = new Date();
    date.setMonth(date.getMonth() - 3); // 3 months ago
    return date.toISOString().split('T')[0];
  }

  private getDefaultEndDate(): string {
    return new Date().toISOString().split('T')[0];
  }

  // Helper methods for template
  trackById(index: number, item: any): string {
    return item.id || index;
  }

  calculateSleepHours(s: any): string {
    if (typeof s.duration === 'number') {
      return (s.duration / 60).toFixed(1);
    }

    const dateStr = s.date || new Date().toISOString().split('T')[0];
    const start = new Date(`${dateStr}T${s.startTime}`);
    const end = new Date(`${dateStr}T${s.endTime}`);
    const hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
    return hours.toFixed(1);
  }

  getQualityLabel(quality: string): string {
    const labels: Record<string, string> = {
      'poor': 'Slab',
      'fair': 'OK',
      'good': 'Bun',
      'excellent': 'Excelent'
    };
    return labels[quality] || quality;
  }

  getFeedingIcon(type: string): string {
    const icons: Record<string, string> = {
      'breastmilk': '🤱',
      'formula': '🍼',
      'solid': '🥄'
    };
    return icons[type] || '🍽️';
  }

  getAgeInMonths(birthDate: string | Date): number {
    const bd = typeof birthDate === 'string' ? new Date(birthDate) : birthDate;
    const now = new Date();
    const months = (now.getFullYear() - bd.getFullYear()) * 12 + (now.getMonth() - bd.getMonth());
    return Math.max(0, months);
  }

  getTodayDate(): string {
    return this.exportService.formatDate(new Date());
  }

  getTreatmentDoses(treatmentId: string, allDoses: any[]): any[] {
    return allDoses
      .filter(d => d.treatmentId === treatmentId)
      .sort((a, b) => new Date(b.takenAt).getTime() - new Date(a.takenAt).getTime());
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      'active': 'Activ',
      'completed': 'Finalizat',
      'paused': 'Pauzat',
      'cancelled': 'Anulat'
    };
    return labels[status] || status;
  }

  getStatusClass(status: string): string {
    const classes: Record<string, string> = {
      'active': 'pill-green',
      'completed': 'pill-blue',
      'paused': 'pill-amber',
      'cancelled': 'pill-red'
    };
    return classes[status] || 'pill-gray';
  }

  formatTreatmentDate(dateString: string): string {
    return this.exportService.formatDate(new Date(dateString));
  }

  formatDoseDateTime(dateString: string): { date: string, time: string } {
    const date = new Date(dateString);
    return {
      date: this.exportService.formatDate(date),
      time: this.exportService.formatTime(date)
    };
  }

  getBrandLabel(brand: string): string {
    const brands: Record<string, string> = {
      'pampers': 'Pampers',
      'pampers-premium': 'Pampers Premium',
      'huggies': 'Huggies',
      'libero': 'Libero',
      'other': 'Alt brand'
    };
    return brands[brand] || brand;
  }

  getSizeLabel(size: string): string {
    const sizes: Record<string, string> = {
      'newborn': 'Newborn',
      'small': 'Small',
      'medium': 'Medium',
      'large': 'Large',
      'xlarge': 'XLarge'
    };
    return sizes[size] || size;
  }
}
