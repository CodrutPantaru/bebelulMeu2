import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';
import { ModalLayoutComponent } from '../modal-layout/modal-layout.component';

export interface DiaperBatch {
  id: string;
  brand: string;
  size: string;
  stockCount: number;
  avgDailyUsage: number;
}

@Component({
  selector: 'app-diaper-assign-modal',
  standalone: true,
  imports: [CommonModule, TranslatePipe, ModalLayoutComponent],
  template: `
    <app-modal-layout
      *ngIf="isOpen()"
      [title]="'landing.assignDiaperBatch' | translate"
      [icon]="'📦'"
      [theme]="'green'"
      [closeLabel]="'common.cancel' | translate"
      [saveLabel]="''"
      [isSaveDisabled]="true"
      (close)="onClose.emit()">
      <div content class="space-y-4">
        <p class="text-slate-600 text-sm dark:text-slate-300">{{ 'landing.selectBatch' | translate }}</p>

        @if (availableDiapers().length > 0) {
          <div class="space-y-2">
            @for (diaper of availableDiapers(); track diaper.id) {
              <button
                (click)="onSelect.emit(diaper.id)"
                class="w-full bg-white hover:bg-green-50 dark:bg-slate-700 dark:hover:bg-slate-600 border-2 border-slate-200 dark:border-slate-600 hover:border-green-400 dark:hover:border-green-500 rounded-xl p-4 transition-all text-left group">
                <div class="flex items-center justify-between gap-3">
                  <div class="flex-1">
                    <p class="text-sm font-bold text-slate-800 dark:text-slate-200 group-hover:text-green-700 dark:group-hover:text-green-400">
                      {{ getDiaperLabel(diaper) }}
                    </p>
                    <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {{ 'landing.stockShort' | translate }} {{ diaper.stockCount }} {{ 'landing.diapersCount' | translate }} • ~{{ diaper.avgDailyUsage }}/zi
                    </p>
                  </div>
                  <div class="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900 group-hover:bg-green-200 dark:group-hover:bg-green-800 flex items-center justify-center">
                    <span class="text-lg">✓</span>
                  </div>
                </div>
              </button>
            }
          </div>
        } @else {
          <div class="bg-slate-50 dark:bg-slate-700 border-2 border-slate-200 dark:border-slate-600 rounded-xl p-6 text-center">
            <p class="text-slate-600 dark:text-slate-300 text-sm mb-3">{{ 'diapers.noBatches' | translate }}</p>
            <button
              (click)="onAddNew.emit()"
              class="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg font-bold text-sm transition-all">
              {{ 'landing.addNewBatch' | translate }}
            </button>
          </div>
        }
      </div>
    </app-modal-layout>
  `
})
export class DiaperAssignModalComponent {
  isOpen = input.required<boolean>();
  availableDiapers = input<DiaperBatch[]>([]);
  
  onClose = output<void>();
  onSelect = output<string>();
  onAddNew = output<void>();

  getDiaperLabel(diaper: DiaperBatch): string {
    const size = diaper.size ? `${diaper.size}` : '';
    const brand = diaper.brand || 'Generic';
    return `${brand} ${size}`.trim();
  }
}
