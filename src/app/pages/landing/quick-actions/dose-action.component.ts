import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SafeHtml } from '@angular/platform-browser';
import { TranslatePipe } from '@ngx-translate/core';
import { ModalLayoutComponent } from '../../../components/shared/modal-layout/modal-layout.component';

interface DoseInfo {
  childId: string;
  childName: string;
  treatment: any;
  nextDoseTime: Date;
  medicineUnit?: string;
}

@Component({
  selector: 'app-landing-dose-action',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe, ModalLayoutComponent],
  template: `
    <button (click)="openRequested.emit($event)" [disabled]="!hasProAccess"
      class="w-full rounded-xl p-2 border-2 shadow-sm hover:shadow-md flex flex-col h-16 sm:h-18 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed justify-center items-center"
      [ngClass]="isUrgent
                ? 'bg-gradient-to-br from-red-100 to-rose-100 border-red-400 hover:from-red-200 hover:to-rose-200 hover:border-rose-400'
                : hasDoseInfo
                ? 'bg-gradient-to-br from-purple-100 to-pink-100 border-purple-300 hover:from-purple-200 hover:to-pink-200 hover:border-purple-400'
                : 'bg-gradient-to-br from-slate-100 to-slate-200 border-slate-300 hover:from-slate-200 hover:to-slate-300 hover:border-slate-400'">
      <div class="flex flex-col items-center gap-1 text-center">
        <svg class="w-4 h-4 shrink-0" [ngClass]="hasDoseInfo ? 'text-purple-700' : 'text-slate-500'" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" fill="currentColor">
          <path d="M29.939 22.98c-0.48-1.792-2.325-2.859-4.117-2.377-5.946 1.598-4.053 1.116-10.117 2.711-1.795 0.472-2.857 2.325-2.377 4.117s2.325 2.857 4.117 2.377c6.057-1.623 4.162-1.148 10.117-2.711 1.795-0.471 2.857-2.325 2.377-4.117z"/>
        </svg>
        @if (hasDoseInfo) {
          <span class="text-[9px] font-black text-purple-900 uppercase tracking-wider leading-tight">{{ 'landing.medicineAction' | translate }}</span>
        } @else if (!hasProAccess) {
          <span class="text-[9px] font-black text-slate-600 uppercase tracking-wider leading-tight">{{ 'common.pro' | translate }}</span>
        } @else {
          <span class="text-[9px] font-black text-slate-600 uppercase tracking-wider leading-tight">{{ 'landing.noActiveTreatment' | translate }}</span>
        }
      </div>
      <div class="text-center">
        @if (hasDoseInfo && timeUntilDose) {
          <p class="text-xs font-bold text-purple-900 font-mono">{{ timeUntilDose }}</p>
        } @else if (!hasProAccess) {
          <p class="text-[10px] font-bold text-slate-500">🔒</p>
        } @else {
          <p class="text-[10px] font-bold text-slate-400/60"></p>
        }
      </div>
    </button>

    @if (selectedDoseInfo) {
      <app-modal-layout [title]="'landing.administerDose' | translate" [icon]="'💊'" [theme]="'purple'"
        [closeLabel]="'common.cancel' | translate" [saveLabel]="'landing.administer' | translate"
        (close)="closeRequested.emit()" (save)="administerRequested.emit()">
        <div content class="space-y-4">
          <div class="bg-gradient-to-br from-purple-50 to-pink-50 border-2 border-purple-200 rounded-xl md:rounded-2xl p-4 md:p-6">
            <div class="flex items-center gap-3 mb-4 pb-4 border-b-2 border-purple-200">
              <div class="w-12 h-12 md:w-14 md:h-14 rounded-xl bg-purple-100 flex items-center justify-center flex-shrink-0 shadow-md"
                   [innerHTML]="unitIconSvg">
              </div>
              <div class="flex-1 min-w-0">
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <p class="text-base md:text-lg font-black text-purple-900 truncate">{{ selectedDoseInfo.treatment.medicineName }}</p>
                    <div class="flex items-center gap-2 mt-1">
                      <span class="text-xs md:text-sm">📏</span>
                      <p class="text-xs md:text-sm font-bold text-purple-600">{{ 'treatments.dose' | translate }}:</p>
                      <p class="text-sm md:text-base font-black text-purple-700">
                        {{ selectedDoseInfo.treatment.dosage }}
                        @if (selectedDoseInfo.medicineUnit) {
                          <span class="text-xs md:text-sm font-bold text-purple-600 ml-1">{{ selectedDoseInfo.medicineUnit }}</span>
                        }
                      </p>
                    </div>
                  </div>
                  @if (!consumeFromStock) {
                    <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-black whitespace-nowrap">
                      {{ 'landing.withoutStockConsumption' | translate }}
                    </span>
                  }
                </div>
              </div>
            </div>

            <div class="space-y-3">
              @if (selectedDoseInfo.treatment.condition) {
                <div class="flex items-start gap-2">
                  <span class="text-lg md:text-xl flex-shrink-0">🏥</span>
                  <div class="flex-1 min-w-0">
                    <p class="text-xs font-black text-purple-600 uppercase tracking-wider mb-1">{{ 'landing.condition' | translate }}</p>
                    <p class="text-sm md:text-base font-bold text-purple-900">{{ selectedDoseInfo.treatment.condition }}</p>
                  </div>
                </div>
              }

              @if (selectedDoseInfo.treatment.notes) {
                <div class="flex items-start gap-2 pt-3 border-t border-purple-200">
                  <span class="text-lg md:text-xl flex-shrink-0">📝</span>
                  <div class="flex-1 min-w-0">
                    <p class="text-xs font-black text-purple-600 uppercase tracking-wider mb-1">{{ 'landing.notesLabel' | translate }}</p>
                    <p class="text-sm md:text-base text-purple-800 leading-relaxed">{{ selectedDoseInfo.treatment.notes }}</p>
                  </div>
                </div>
              }
            </div>
          </div>

          <div class="flex items-center justify-between gap-3 bg-white border-2 border-purple-200 rounded-xl p-3 md:p-4">
            <div class="flex items-start gap-2">
              <input type="checkbox" class="mt-1 w-5 h-5 rounded border-2 border-purple-300 accent-purple-600"
                     [ngModel]="consumeFromStock"
                     (ngModelChange)="consumeFromStockChange.emit($event)" />
              <div>
                <p class="text-sm md:text-base font-black text-purple-900">{{ 'landing.consumeFromStock' | translate }}</p>
                <p class="text-xs md:text-sm text-purple-700">{{ 'landing.stockNote' | translate }}</p>
              </div>
            </div>
            <span class="text-lg md:text-xl">💊</span>
          </div>

          <div class="bg-green-50 border-2 border-green-200 rounded-xl p-3 md:p-4 flex items-start gap-2 md:gap-3">
            <span class="text-lg md:text-xl flex-shrink-0">✓</span>
            <div class="flex-1 min-w-0">
              <p class="text-xs md:text-sm font-bold text-green-800 leading-relaxed">{{ 'landing.doseWillBeRecorded' | translate }}
                @if (consumeFromStock) {
                  {{ 'landing.stockAutoUpdated' | translate }}
                } @else {
                  {{ 'landing.stockWontChange' | translate }}
                }
              </p>
            </div>
          </div>
        </div>
      </app-modal-layout>
    }
  `
})
export class LandingDoseActionComponent {
  @Input() hasProAccess = false;
  @Input() hasDoseInfo = false;
  @Input() isUrgent = false;
  @Input() timeUntilDose: string | null = null;

  @Input() selectedDoseInfo: DoseInfo | null = null;
  @Input() consumeFromStock = true;
  @Input() unitIconSvg: SafeHtml | string = '';

  @Output() openRequested = new EventEmitter<Event>();
  @Output() closeRequested = new EventEmitter<void>();
  @Output() administerRequested = new EventEmitter<void>();
  @Output() consumeFromStockChange = new EventEmitter<boolean>();
}

