import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { QuickFeedingModalComponent } from '../modals/quick-feeding-modal.component';

@Component({
  selector: 'app-landing-quick-feeding-action',
  standalone: true,
  imports: [CommonModule, TranslatePipe, QuickFeedingModalComponent],
  template: `
    <button (click)="openRequested.emit($event)"
      class="w-full bg-gradient-to-br from-blue-50 to-indigo-100/50 hover:from-blue-100 hover:to-indigo-100 rounded-xl p-2 border-2 border-blue-200/50 hover:border-blue-300 shadow-sm hover:shadow-md flex flex-col h-16 sm:h-18 transition-all active:scale-95 justify-center items-center relative">
      @if (isOverdue) {
        <div class="absolute -top-2 -right-2 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-white text-xs font-bold animate-pulse">!</div>
      }
      <div class="flex flex-col items-center gap-1 text-center">
        <svg class="w-4 h-4 text-indigo-700 shrink-0" viewBox="0 0 64 64" fill="currentColor">
          <path d="M50.74,9l-2.41,2.41c-2.8-1.59-5.95-1.71-8.13-.22l-.07-.07a3,3,0,0,0-4.24,0,3,3,0,0,0-.76,1.32,3,3,0,0,0-2.78.8L9,36.6a3,3,0,0,0,0,4.24L23.16,55h0a3,3,0,0,0,4.24,0L50.74,31.65A3,3,0,0,0,51.21,28a2.86,2.86,0,0,0,.94-.64,3,3,0,0,0,.54-3.47c1.6-2.18,1.5-5.4-.12-8.26L55,13.26A3,3,0,0,0,50.74,9Zm-1.42,5.66c2.39,2.39,3.18,5.6,2,7.67l-9.7-9.7C43.72,11.5,46.93,12.29,49.32,14.68Zm-12-2.13a1,1,0,0,1,1.42,0l12,12a1,1,0,0,1,0,1.41,1,1,0,0,1-1.42,0l-12-12a1,1,0,0,1,0-1.42ZM26,53.57a1,1,0,0,1-1.41,0h0L10.43,39.42a1,1,0,0,1,0-1.41l17-17L43,36.6,41.55,38l-5.66-5.66a1,1,0,0,0-1.41,1.42l5.65,5.65L37.3,42.25l-3.53-3.53a1,1,0,0,0-1.42,0,1,1,0,0,0,0,1.41l3.54,3.54L33.06,46.5,27.4,40.84A1,1,0,0,0,26,42.25l5.66,5.66-2.83,2.83L25.28,47.2a1,1,0,0,0-1.41,0,1,1,0,0,0,0,1.42l3.53,3.53ZM49.32,30.23l-5,4.95L28.82,19.63l5-4.95a1,1,0,0,1,1.41,0l.71.7,12,12,1.41,1.42A1,1,0,0,1,49.32,30.23Zm4.25-18.38L51.45,14,50,12.55l2.12-2.12a1,1,0,0,1,1.42,1.42Z"/>
        </svg>
        <span class="text-[9px] font-black text-indigo-800 uppercase tracking-wider leading-tight">{{ 'landing.feedAction' | translate }}</span>
      </div>
      <div class="text-center">
        @if (timeSinceLast) {
          @if (timeSinceLast === 'now') {
            <p class="text-xs font-bold text-indigo-900">{{ 'common.justNow' | translate }}</p>
          } @else {
            <p class="text-xs font-bold text-indigo-900 font-mono">{{ timeSinceLast }}</p>
          }
        } @else {
          <p class="text-[10px] font-bold text-indigo-600/60">📍</p>
        }
      </div>
    </button>

    <app-quick-feeding-modal
      [isOpen]="isModalOpen"
      [childId]="modalChildId"
      [isDarkMode]="isDarkMode"
      (close)="closeRequested.emit()"
      (feed)="feedSubmitted.emit($event)">
    </app-quick-feeding-modal>
  `
})
export class LandingQuickFeedingActionComponent {
  @Input() isDarkMode = false;
  @Input() isOverdue = false;
  @Input() timeSinceLast: string | null = null;
  @Input() isModalOpen = false;
  @Input() modalChildId: string | null = null;

  @Output() openRequested = new EventEmitter<Event>();
  @Output() closeRequested = new EventEmitter<void>();
  @Output() feedSubmitted = new EventEmitter<{ childId: string; type: 'breastmilk' | 'pumped' | 'formula'; volumeMl: number; notes: string; consumeFromStock: boolean }>();
}
