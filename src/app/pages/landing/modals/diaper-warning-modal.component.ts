import { CommonModule } from '@angular/common';
import { Component, Input, Output, EventEmitter, inject, signal } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ModalLayoutComponent } from '../../../components/shared/modal-layout/modal-layout.component';
import { ToastService } from '../../../services/toast.service';

/**
 * DiaperWarningModalComponent
 * 
 * Alert when diapers are running out of stock
 * Offers option to buy new ones
 * 
 * Emits: close, buyNow events
 */
@Component({
  selector: 'app-diaper-warning-modal',
  standalone: true,
  imports: [CommonModule, ModalLayoutComponent, TranslatePipe],
  template: `
    @if (isOpen) {
    <app-modal-layout 
      [title]="'diapers.runningOut' | translate" 
      [icon]="'⚠️'" 
      [theme]="'orange'"
      [closeLabel]="'landing.laterButton' | translate" 
      [saveLabel]="'landing.buyNowButton' | translate" 
      [isSaveDisabled]="false" 
      (close)="onClose()"
      (save)="onBuyNow()">
      
      <div content class="space-y-4">
        <p class="text-slate-700 dark:text-slate-300 font-semibold text-center">{{ 'landing.noDiapersInStock' | translate }}</p>
        <p class="text-slate-600 dark:text-slate-400 text-sm text-center">{{ 'landing.wantToSeeOffers' | translate }}</p>
        <div class="bg-gradient-to-r from-orange-50 dark:from-orange-900/20 to-amber-50 dark:to-amber-900/20 border-2 border-orange-200 dark:border-orange-700 rounded-xl p-4 text-center">
          <p class="text-xs font-bold text-orange-700 dark:text-orange-300">{{ 'landing.searchDiapers' | translate }}</p>
        </div>
      </div>
    </app-modal-layout>
    }
  `,
  styles: []
})
export class DiaperWarningModalComponent {
  private translate = inject(TranslateService);
  private toast = inject(ToastService);

  @Input() isOpen = false;
  @Input() isDarkMode = false;
  
  @Output() close = new EventEmitter<void>();
  @Output() buyNow = new EventEmitter<void>();

  onClose() {
    this.close.emit();
  }

  onBuyNow() {
    this.buyNow.emit();
    this.onClose();
  }
}
