import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { DiaperAssignmentModalComponent } from '../modals/diaper-assignment-modal.component';
import { DiaperWarningModalComponent } from '../modals/diaper-warning-modal.component';
import { QuickDiaperModalComponent } from '../modals/quick-diaper-modal.component';

@Component({
  selector: 'app-landing-quick-diaper-action',
  standalone: true,
  imports: [CommonModule, TranslatePipe, QuickDiaperModalComponent, DiaperAssignmentModalComponent, DiaperWarningModalComponent],
  template: `
    <button (click)="openRequested.emit($event)"
      class="w-full bg-gradient-to-br from-green-50 to-emerald-100/50 hover:from-green-100 hover:to-emerald-100 rounded-xl p-2 border-2 border-emerald-200/50 hover:border-emerald-300 shadow-sm hover:shadow-md flex flex-col h-16 sm:h-18 transition-all active:scale-95 justify-center items-center relative">
      @if (isOverdue) {
        <div class="absolute -top-2 -right-2 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-white text-xs font-bold animate-pulse">!</div>
      }
      <div class="flex flex-col items-center gap-1 text-center">
        <svg class="w-4 h-4 text-emerald-700 shrink-0" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg" fill="currentColor">
          <g transform="translate(1 1)">
            <path d="M511,253.72c0-11.491-6.963-20.833-17.067-24.224v-9.909c0-23.893-18.773-42.667-42.667-42.667H58.733 c-23.893,0-42.667,18.773-42.667,42.667v9.909C5.963,232.887-1,242.229-1,253.72c0,11.535,7.018,20.906,17.185,24.263 c0.423,14.104,2.078,27.912,4.871,41.317c0.026,0.326,0.065,0.653,0.13,0.98c19.627,92.16,92.16,164.693,184.32,184.32 c0.156,0,0.277,0,0.387,0c15.862,3.348,32.287,5.12,49.107,5.12c16.82,0,33.245-1.772,49.107-5.12c0.109,0,0.231,0,0.386,0 c92.16-19.627,164.693-92.16,184.32-184.32c0.064-0.321,0.103-0.647,0.129-0.975c2.794-13.406,4.449-27.216,4.872-41.322 C503.982,274.626,511,265.255,511,253.72z"/>
          </g>
        </svg>
        <span class="text-[9px] font-black text-emerald-800 uppercase tracking-wider leading-tight">{{ 'landing.useDiaper' | translate }}</span>
      </div>
      <div class="text-center">
        @if (timeSinceLast) {
          @if (timeSinceLast === 'now') {
            <p class="text-xs font-bold text-emerald-900">{{ 'common.justNow' | translate }}</p>
          } @else {
            <p class="text-xs font-bold text-emerald-900 font-mono">{{ timeSinceLast }}</p>
          }
        } @else {
          <p class="text-[10px] font-bold text-emerald-600/60">📍</p>
        }
      </div>
    </button>

    <app-diaper-warning-modal
      [isOpen]="isWarningModalOpen"
      [isDarkMode]="isDarkMode"
      (close)="closeWarningRequested.emit()"
      (buyNow)="buyNowRequested.emit()">
    </app-diaper-warning-modal>

    <app-diaper-assignment-modal
      [isOpen]="isAssignModalOpen"
      [childId]="assignChildId"
      [isDarkMode]="isDarkMode"
      (close)="closeAssignRequested.emit()"
      (assign)="assignRequested.emit($event)">
    </app-diaper-assignment-modal>

    <app-quick-diaper-modal
      [isOpen]="isQuickModalOpen"
      [childId]="quickChildId"
      [isDarkMode]="isDarkMode"
      (close)="closeQuickRequested.emit()"
      (use)="useRequested.emit($event)">
    </app-quick-diaper-modal>
  `
})
export class LandingQuickDiaperActionComponent {
  @Input() isDarkMode = false;
  @Input() isOverdue = false;
  @Input() timeSinceLast: string | null = null;

  @Input() isQuickModalOpen = false;
  @Input() quickChildId: string | null = null;

  @Input() isAssignModalOpen = false;
  @Input() assignChildId: string | null = null;

  @Input() isWarningModalOpen = false;

  @Output() openRequested = new EventEmitter<Event>();
  @Output() closeQuickRequested = new EventEmitter<void>();
  @Output() useRequested = new EventEmitter<{ childId: string; type: 'wet' | 'poop' | 'dry'; notes: string; diaperIds: string[]; consumeFromStock: boolean }>();

  @Output() closeAssignRequested = new EventEmitter<void>();
  @Output() assignRequested = new EventEmitter<string>();

  @Output() closeWarningRequested = new EventEmitter<void>();
  @Output() buyNowRequested = new EventEmitter<void>();
}
