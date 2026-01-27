import { CommonModule } from '@angular/common';
import { Component, Input, Output, EventEmitter, inject, signal, computed } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ModalLayoutComponent } from '../../../components/shared/modal-layout/modal-layout.component';
import { DiaperService } from '../../../services/diaper.service';
import { Diaper } from '../../../models/diaper.model';
import { ToastService } from '../../../services/toast.service';

/**
 * DiaperAssignmentModalComponent
 * 
 * Allows user to assign a diaper batch to a child before quick usage
 * 
 * Emits: close, assign events
 */
@Component({
  selector: 'app-diaper-assignment-modal',
  standalone: true,
  imports: [CommonModule, ModalLayoutComponent, TranslatePipe],
  template: `
    @if (isOpen) {
    <app-modal-layout 
      [title]="'landing.assignDiaperBatch' | translate" 
      [icon]="'📦'"
      [theme]="'green'" 
      [closeLabel]="'common.cancel' | translate" 
      [saveLabel]="''" 
      [isSaveDisabled]="true"
      (close)="onClose()">
      
      <div content class="space-y-4">
        <p class="text-slate-600 dark:text-slate-400 text-sm">{{ 'landing.selectBatch' | translate }}</p>

        @if (availableDiapers().length > 0) {
        <div class="space-y-2">
          @for (diaper of availableDiapers(); track diaper.id) {
          <button (click)="onAssignDiaper(diaper.id)"
            class="w-full bg-white hover:bg-green-50 dark:bg-slate-700 dark:hover:bg-slate-600 border-2 border-slate-200 dark:border-slate-600 hover:border-green-400 dark:hover:border-green-400 rounded-xl p-4 transition-all text-left group">
            <div class="flex items-center justify-between gap-3">
              <div class="flex-1">
                <p class="text-sm font-bold text-slate-800 dark:text-slate-100 group-hover:text-green-700 dark:group-hover:text-green-400">{{ getDiaperLabel(diaper) }}</p>
                <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">{{ 'landing.stockShort' | translate }} {{ diaper.stockCount }} {{ 'landing.diapersCount' | translate }} • ~{{ diaper.avgDailyUsage }}/zi</p>
              </div>
              <div class="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900 group-hover:bg-green-200 dark:group-hover:bg-green-800 flex items-center justify-center">
                <span class="text-lg">✓</span>
              </div>
            </div>
          </button>
          }
        </div>
        } @else {
        <div class="bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-xl p-6 text-center">
          <p class="text-slate-600 dark:text-slate-400 text-sm mb-3">{{ 'diapers.noBatches' | translate }}</p>
          <button (click)="navigateToDiapers()"
            class="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg font-bold text-sm transition-all">
            {{ 'landing.addNewBatch' | translate }}
          </button>
        </div>
        }
      </div>
    </app-modal-layout>
    }
  `,
  styles: []
})
export class DiaperAssignmentModalComponent {
  private diaperService = inject(DiaperService);
  private translate = inject(TranslateService);
  private toast = inject(ToastService);

  @Input() isOpen = false;
  @Input() childId: string | null = null;
  @Input() isDarkMode = false;
  
  @Output() close = new EventEmitter<void>();
  @Output() assign = new EventEmitter<string>(); // diaperId

  availableDiapers = computed(() => {
    if (!this.childId) return [];
    return this.diaperService.allDiapers().filter(d => 
      d.stockCount > 0 && (!d.usedBy || !d.usedBy.includes(this.childId!))
    );
  });

  onClose() {
    this.close.emit();
  }

  onAssignDiaper(diaperId: string) {
    if (!this.childId) return;
    
    this.diaperService.addChildToDiaper(diaperId, this.childId);
    this.toast.success(this.translate.instant('toasts.success.diaperBatchAssigned'));
    this.assign.emit(diaperId);
    this.onClose();
  }

  navigateToDiapers() {
    // This would typically call router.navigate(['/diapers'])
    // Parent component should handle navigation
    this.close.emit();
  }

  getDiaperLabel(diaper: Diaper): string {
    const brandLabels: Record<string, string> = {
      'pampers': 'Pampers',
      'pampers-premium': 'Pampers Premium',
      'huggies': 'Huggies',
      'pampersjumbo': 'Pampers Jumbo',
      'chilotel': 'Chilotel',
      'other': this.translate.instant('landing.otherBrand')
    };
    
    const brand = brandLabels[diaper.brand] || diaper.brand;
    const size = diaper.size ? ` ${diaper.size}` : '';
    return `${brand}${size}`;
  }
}
