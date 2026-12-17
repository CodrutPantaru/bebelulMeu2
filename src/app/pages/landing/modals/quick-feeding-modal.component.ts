import { CommonModule } from '@angular/common';
import { Component, Input, Output, EventEmitter, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ModalLayoutComponent } from '../../../components/shared/modal-layout/modal-layout.component';
import { FormulaService } from '../../../services/formula.service';
import { TimerNotificationService } from '../../../services/timer-notification.service';
import { ToastService } from '../../../services/toast.service';
import { SelectOnFocusDirective } from '../../../directives/select-on-focus.directive';

export type QuickFeedingEvent = {
  childId: string;
  volumeMl: number;
  notes: string;
  consumeFromStock: boolean;
} & (
  | { type: 'formula'; preparedPortions: number; preparedVolumeMl: number }
  | { type: 'breastmilk' | 'pumped' }
);

/**
 * QuickFeedingModalComponent
 * 
 * Handles quick feeding tracking with:
 * - Feeding type selection (breastmilk, pumped, formula)
 * - Breastfeeding timer (left/right/both)
 * - Pumped milk volume input
 * - Formula portions selection
 * - Formula batch selection
 * - Stock consumption toggle
 * 
 * Emits: close, feed events
 */
@Component({
  selector: 'app-quick-feeding-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ModalLayoutComponent, SelectOnFocusDirective, TranslatePipe, RouterLink],
  template: `
    @if (isOpen) {
    <app-modal-layout 
      [title]="'landing.quickFeeding' | translate" 
      [icon]="'🍼'" 
      [theme]="'emerald'"
      [maxWidth]="'max-w-xl'"
      [contentPaddingTop]="'pt-4'"
      [darkModeOverride]="isDarkMode"
      [closeLabel]="'common.cancel' | translate" 
      [saveLabel]="'landing.feed' | translate"
      [showSaveButton]="feedingForm().type !== 'breastmilk' && !isBreastfeedingActive()"
      [isSaveDisabled]="!canSaveFeeding() || isBreastfeedingActive()" 
      [isCloseDisabled]="isBreastfeedingActive()"
      (close)="onClose()"
      (save)="onFeed()">
      
      <div content class="space-y-3 sm:space-y-4">
        <p class="text-slate-600 dark:text-slate-400 text-sm">{{ 'landing.selectTypeAndQuantity' | translate }}</p>

        <!-- Type Selection -->
        <div [class.opacity-50]="isBreastfeedingActive()" [class.pointer-events-none]="isBreastfeedingActive()">
          <label class="text-slate-600 dark:text-slate-400 text-xs font-black uppercase tracking-widest block mb-2">{{ 'landing.feedingType' | translate }}</label>
          <div class="grid grid-cols-3 gap-2">
            <button type="button" [disabled]="isBreastfeedingActive()" (click)="updateFeedingType('breastmilk')"
              [ngClass]="feedingForm().type === 'breastmilk' 
                      ? 'px-2 py-3 rounded-lg font-bold text-xs bg-emerald-500 text-white border-2 border-emerald-600 transition-all disabled:opacity-70'
                      : isDarkMode ? 'px-2 py-3 rounded-lg font-bold text-xs bg-slate-700 border-2 border-slate-600 disabled:opacity-70' : 'px-2 py-3 rounded-lg font-bold text-xs bg-slate-100 border-2 border-slate-300 disabled:opacity-70'">
              <div class="flex flex-col items-center gap-1">
                <span class="text-lg">🤱</span>
                <span>{{ 'landing.breastmilk' | translate }}</span>
              </div>
            </button>
            <button type="button" [disabled]="isBreastfeedingActive()" (click)="updateFeedingType('pumped')"
              [ngClass]="feedingForm().type === 'pumped' 
                      ? 'px-2 py-3 rounded-lg font-bold text-xs bg-emerald-500 text-white border-2 border-emerald-600 transition-all disabled:opacity-70'
                      : isDarkMode ? 'px-2 py-3 rounded-lg font-bold text-xs bg-slate-700 border-2 border-slate-600 disabled:opacity-70' : 'px-2 py-3 rounded-lg font-bold text-xs bg-slate-100 border-2 border-slate-300 disabled:opacity-70'">
              <div class="flex flex-col items-center gap-1">
                <span class="text-lg">🍼</span>
                <span>{{ 'landing.pumped' | translate }}</span>
              </div>
            </button>
            <button type="button" [disabled]="isBreastfeedingActive()" (click)="updateFeedingType('formula')"
              [ngClass]="feedingForm().type === 'formula' 
                      ? 'px-2 py-3 rounded-lg font-bold text-xs bg-emerald-500 text-white border-2 border-emerald-600 transition-all disabled:opacity-70'
                      : isDarkMode ? 'px-2 py-3 rounded-lg font-bold text-xs bg-slate-700 border-2 border-slate-600 disabled:opacity-70' : 'px-2 py-3 rounded-lg font-bold text-xs bg-slate-100 border-2 border-slate-300 disabled:opacity-70'">
              <div class="flex flex-col items-center gap-1">
                <span class="text-lg">🍼</span>
                <span>{{ 'landing.formula' | translate }}</span>
              </div>
            </button>
          </div>
        </div>

        <!-- Breastfeeding Timer (only for direct breastmilk) -->
        @if (feedingForm().type === 'breastmilk') {
        <div class="bg-gradient-to-br from-white via-blue-50 to-indigo-100/70 dark:from-slate-900 dark:via-blue-950/70 dark:to-indigo-950/70 border-2 border-blue-300 dark:border-blue-500 rounded-xl p-3 sm:p-4 mt-3">

          @if (!isBreastfeedingActive()) {
          <!-- Inactive State - Compact -->
          <div class="space-y-2.5 text-center">
            <p class="text-sm font-bold text-blue-900 dark:text-blue-200">{{ 'landing.breastfeedingTimer' | translate }}</p>

            <!-- Breast Side Selector -->
            <div class="flex gap-2 justify-center">
              <button (click)="breastSide.set('left')"
                [ngClass]="breastSide() === 'left' ? 'px-4 py-2 bg-pink-500 text-white rounded-lg font-bold text-sm' : isDarkMode ? 'px-4 py-2 bg-slate-700 border-2 border-slate-600 rounded-lg font-bold text-sm text-slate-100' : 'px-4 py-2 bg-white border-2 border-slate-400 rounded-lg font-bold text-sm text-slate-900'">
                {{ 'landing.leftBreast' | translate }}
              </button>
              <button (click)="breastSide.set('right')"
                [ngClass]="breastSide() === 'right' ? 'px-4 py-2 bg-pink-500 text-white rounded-lg font-bold text-sm' : isDarkMode ? 'px-4 py-2 bg-slate-700 border-2 border-slate-600 rounded-lg font-bold text-sm text-slate-100' : 'px-4 py-2 bg-white border-2 border-slate-400 rounded-lg font-bold text-sm text-slate-900'">
                {{ 'landing.rightBreast' | translate }}
              </button>
            </div>

            <button (click)="startBreastfeedingTimer()"
              class="w-full px-4 py-3 text-white rounded-lg font-bold text-sm transition-all active:scale-95 bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-600">
              {{ 'landing.startBreastfeeding' | translate }}
            </button>
          </div>
          } @else {
          <!-- Active State - Compact Timer -->
          <div [ngClass]="isDarkMode ? 'space-y-2.5 text-slate-100' : 'space-y-2.5 text-slate-900'">
            <!-- Timer Display -->
            <div class="text-center">
              <div class="text-5xl font-black tabular-nums text-blue-900 dark:text-blue-100">
                {{ formatBreastfeedingTime() }}
              </div>
              <p class="text-xs mt-1 text-slate-900 dark:text-slate-200">
                {{ 'landing.currentBreast' | translate }} <span class="font-bold text-pink-700 dark:text-pink-300">{{ breastSide() === 'left' ? ('landing.leftBreast' | translate) : ('landing.rightBreast' | translate) }}</span>
              </p>
            </div>

            <!-- Quick Duration Summary -->
            <div [ngClass]="isDarkMode ? 'bg-slate-800 border border-slate-600 rounded-lg p-3 text-xs space-y-1 text-center' : 'bg-slate-50 border-2 border-slate-400 rounded-lg p-3 text-xs space-y-1 text-center'">
              <div [ngClass]="isDarkMode ? 'text-slate-100' : 'text-slate-950'" class="flex justify-between items-center text-sm font-bold">
                <span [ngClass]="isDarkMode ? 'text-slate-100' : 'text-slate-950'">{{ 'landing.leftBreast' | translate }}</span>
                <span [ngClass]="isDarkMode ? 'text-blue-200' : 'text-blue-900'" class="font-mono">{{ formatTime(leftBreastDuration()) }}</span>
              </div>
              <div [ngClass]="isDarkMode ? 'text-slate-100' : 'text-slate-950'" class="flex justify-between items-center text-sm font-bold">
                <span [ngClass]="isDarkMode ? 'text-slate-100' : 'text-slate-950'">{{ 'landing.rightBreast' | translate }}</span>
                <span [ngClass]="isDarkMode ? 'text-blue-200' : 'text-blue-900'" class="font-mono">{{ formatTime(rightBreastDuration()) }}</span>
              </div>
            </div>

            <!-- Action Buttons -->
            <div class="grid grid-cols-2 gap-2">
              <button (click)="switchBreastSide(breastSide() === 'left' ? 'right' : 'left')"
                class="px-3 py-2 text-white rounded-lg font-bold text-sm transition-all active:scale-95 bg-purple-600 hover:bg-purple-700">
                {{ 'landing.switch' | translate }}
              </button>

              <button (click)="stopBreastfeedingTimer()"
                class="px-3 py-2 text-white rounded-lg font-bold text-sm transition-all active:scale-95 bg-red-600 hover:bg-red-700">
                ⏹️ {{ 'landing.stop' | translate }}
              </button>
            </div>
          </div>
          }
        </div>
        }

        <!-- Pumped milk volume input -->
        @if (feedingForm().type === 'pumped') {
        <div>
          <label class="text-slate-600 dark:text-slate-400 text-xs font-black uppercase tracking-widest block mb-2">{{ 'landing.pumpedMilkVolume' | translate }}</label>
          <input type="number" [ngModel]="feedingForm().pumpedVolume" (ngModelChange)="updatePumpedVolume($event)"
            min="10" max="300" step="10" [placeholder]="'landing.exPumpedVolume' | translate" appSelectOnFocus
            [ngClass]="isDarkMode ? 'w-full px-4 py-3 rounded-xl border-2 focus:outline-none font-bold text-lg bg-slate-700 border-slate-600' : 'w-full px-4 py-3 rounded-xl border-2 focus:outline-none font-bold text-lg bg-white border-slate-200'" />
        </div>
        }

        <!-- Portions Selection (for formula type) -->
        @if (feedingForm().type === 'formula') {
        <div class="space-y-2.5">
          <div>
            <label class="text-slate-600 dark:text-slate-400 text-xs font-black uppercase tracking-widest block mb-2">{{ 'landing.spoonsFeedingFormula' | translate }}</label>
            <div class="flex items-center gap-3">
              <button (click)="updateFeedingPortions(feedingForm().portions - 1)"
                [ngClass]="isDarkMode ? 'w-10 h-10 rounded-lg font-bold text-lg bg-slate-700' : 'w-10 h-10 rounded-lg font-bold text-lg bg-slate-100'">
                −
              </button>
              <div class="flex-1 text-center">
                <span class="text-3xl font-black text-emerald-600 dark:text-emerald-400">{{ feedingForm().portions }}</span>
                <span class="text-lg font-bold ml-1">🥄</span>
                <p class="text-xs mt-1 text-slate-600 dark:text-slate-400">
                  {{ 'feeding.form.portionHint' | translate:{ ml: preparedVolumeMl(), grams: feedingForm().portions * 5 } }}
                </p>
              </div>
              <button (click)="updateFeedingPortions(feedingForm().portions + 1)"
                [ngClass]="isDarkMode ? 'w-10 h-10 rounded-lg font-bold text-lg bg-slate-700' : 'w-10 h-10 rounded-lg font-bold text-lg bg-slate-100'">
                +
              </button>
            </div>
          </div>

          <!-- Consumed Volume (for formula type) -->
          <div>
            <label class="text-slate-600 dark:text-slate-400 text-xs font-black uppercase tracking-widest block mb-2">{{ 'landing.actualQuantity' | translate }}</label>
            <div class="flex items-center gap-3">
              <input type="number" [ngModel]="feedingForm().consumedMl" (ngModelChange)="updateQuickFeedingConsumed($event)"
                min="0" [max]="preparedVolumeMl()" [attr.aria-invalid]="!canSaveFeeding()" placeholder="{{ preparedVolumeMl() }}" appSelectOnFocus
                [ngClass]="isDarkMode ? 'w-full px-4 py-3 rounded-xl border-2 focus:outline-none font-bold text-lg bg-slate-700 border-slate-600' : 'w-full px-4 py-3 rounded-xl border-2 focus:outline-none font-bold text-lg bg-white border-slate-200'" />
              <span class="text-slate-600 dark:text-slate-400 font-bold">ml</span>
            </div>
            <p class="text-xs mt-1 text-slate-600 dark:text-slate-400">
              {{ 'feeding.history.prepared' | translate }}: {{ preparedVolumeMl() }} ml
            </p>
            @if (!canSaveFeeding()) {
              <p role="alert" class="text-sm font-bold text-red-700 dark:text-red-300">
                {{ 'feeding.history.consumed' | translate }}: 0–{{ preparedVolumeMl() }} ml
              </p>
            }
          </div>

          <!-- Lot Selection -->
          <div [ngClass]="isDarkMode ? 'bg-blue-900/20 border-blue-600/50' : 'bg-blue-50 border-blue-200'" class="border-2 rounded-xl p-3 sm:p-4 space-y-2.5">
            <label [ngClass]="isDarkMode ? 'text-blue-400' : 'text-blue-700'" class="text-xs font-black uppercase tracking-widest block">📦 {{ 'landing.formulaBatch' | translate }}</label>

            @if (availableFormulas().length > 0) {
            <div class="space-y-2 relative max-h-64 md:max-h-72 overflow-y-auto pr-1">
              <!-- Selected formula first -->
              @for (formula of availableFormulas(); track formula.id) {
              @if (hasActiveFormula() && activeFormulaId() === formula.id) {
              <!-- Selected formula with toggle -->
              <div class="w-full rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 border-2 border-blue-700 p-4 space-y-3 shadow-lg animate-[slideUp_0.5s_ease-out]" style="animation: slideUp 0.5s ease-out;">
                <button type="button" (click)="assignFormulaAndContinue(formula.id)" class="w-full text-left">
                  <div class="flex items-start gap-3">
                    <span class="text-xl">✓</span>
                    <div class="flex-1">
                      <div class="text-white font-bold text-sm">
                        {{ getFormulaLabel(formula) }}
                      </div>
                      <div class="text-blue-100 text-xs mt-1">
                        {{ 'landing.availablePortions' | translate:{ count: getFormulaPortions(formula) } }}
                      </div>
                    </div>
                  </div>
                </button>

                <!-- Toggle pentru consum din stoc -->
                <div class="flex items-center gap-3 p-3 bg-white/10 backdrop-blur-sm rounded-lg border border-white/20">
                  <button type="button" (click)="consumeFromStock.set(!consumeFromStock())" [class]="consumeFromStock() 
                              ? 'w-12 h-6 bg-white rounded-full relative transition-all flex-shrink-0'
                              : 'w-12 h-6 bg-blue-300 rounded-full relative transition-all flex-shrink-0'">
                    <span [class]="consumeFromStock() 
                                ? 'absolute top-0.5 right-0.5 w-5 h-5 bg-blue-600 rounded-full transition-all shadow-sm'
                                : 'absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-all shadow-sm'">
                    </span>
                  </button>
                  <div class="flex-1">
                    <p class="text-xs font-bold text-white">{{ 'landing.decreaseStockLabel' | translate }}</p>
                    <p class="text-[10px] text-blue-100">{{ consumeFromStock() ? ('landing.stockWillDecrease' | translate) : ('landing.wontAffect' | translate) }}</p>
                  </div>
                </div>
              </div>
              }
              }

              <!-- Unselected formulas -->
              @for (formula of availableFormulas(); track formula.id) {
              @if (!(hasActiveFormula() && activeFormulaId() === formula.id)) {
              <!-- Unselected formula -->
              <button type="button" (click)="assignFormulaAndContinue(formula.id)"
                [ngClass]="isDarkMode ? 'bg-slate-700 border-slate-600 hover:border-blue-500 hover:bg-slate-700/80' : 'bg-white border-slate-200 hover:border-blue-400 hover:bg-blue-50'"
                class="w-full px-4 py-3 text-left rounded-xl border-2 transition-all duration-200 animate-[slideDown_0.5s_ease-out]"
                style="animation: slideDown 0.5s ease-out;">
                <div class="flex items-start gap-3">
                  <span [ngClass]="isDarkMode ? 'text-slate-500' : 'text-slate-400'" class="text-lg">○</span>
                  <div class="flex-1">
                    <div [ngClass]="isDarkMode ? 'text-blue-400' : 'text-blue-700'" class="font-bold text-sm">
                      {{ getFormulaLabel(formula) }}
                    </div>
                    <div [ngClass]="isDarkMode ? 'text-blue-400/70' : 'text-blue-600'" class="text-xs mt-1">
                      {{ 'landing.stockShort' | translate }} {{ getFormulaPortions(formula) }} {{ 'landing.portions' | translate }}
                    </div>
                  </div>
                </div>
              </button>
              }
              }
            </div>
            } @else {
            <p [ngClass]="isDarkMode ? 'text-blue-400' : 'text-blue-600'" class="text-xs">{{ 'formula.noBatches' | translate }} {{ 'landing.canAddFeedingAnyway' | translate }}</p>
            }
          </div>
        </div>
        }

        <!-- Link to Settings (only for breastmilk) -->
        @if (feedingForm().type === 'breastmilk' && !isBreastfeedingActive()) {
        <div [ngClass]="isDarkMode ? 'text-slate-400' : 'text-slate-600'" class="flex items-center justify-center gap-2 text-xs">
          <span>⚙️</span>
          <a routerLink="/config" [ngClass]="isDarkMode ? 'hover:text-slate-300' : 'hover:text-slate-800'" class="font-bold">{{ 'landing.configureBreastflow' | translate }}</a>
        </div>
        }
      </div>
    </app-modal-layout>
    }
  `,
  styles: []
})
export class QuickFeedingModalComponent {
  private formulaService = inject(FormulaService);
  private timerNotification = inject(TimerNotificationService);
  private toast = inject(ToastService);
  private translate = inject(TranslateService);

  @Input() isOpen = false;
  @Input() childId: string | null = null;
  @Input() isDarkMode = false;
  
  @Output() close = new EventEmitter<void>();
  @Output() feed = new EventEmitter<QuickFeedingEvent>();

  // State signals
  feedingForm = signal({ 
    type: 'breastmilk' as 'breastmilk' | 'pumped' | 'formula', 
    portions: 1, 
    pumpedVolume: 90, 
    consumedMl: null as number | null 
  });
  breastSide = signal<'left' | 'right'>('left');
  leftBreastDuration = signal(0);
  rightBreastDuration = signal(0);
  breastfeedingStartTime = signal<number | null>(null);
  breastfeedingElapsed = signal(0);
  breastfeedingTimer: any = null;
  consumeFromStock = signal(true);

  isBreastfeedingActive = computed(() => this.breastfeedingStartTime() !== null);

  availableFormulas = computed(() => {
    if (!this.childId) return [];
    const all = this.formulaService.allFormula();
    return all.filter(f => {
      const totalPortions = f.numberOfPackages && f.packageGrams && f.doseMl
        ? Math.floor((f.numberOfPackages * f.packageGrams) / f.doseMl)
        : 0;
      const remainingPortions = Math.max(0, totalPortions - (f.consumedPortions || 0));
      const hasStock = remainingPortions > 0;
      const isAssignedToThisChild = f.usedBy && f.usedBy.includes(this.childId!);
      return hasStock || isAssignedToThisChild;
    });
  });

  hasActiveFormula = computed(() => {
    if (!this.childId) return false;
    const activeFormula = this.formulaService.getActiveFormulaByChild(this.childId);
    return !!activeFormula?.();
  });

  activeFormulaId = computed(() => {
    if (!this.childId) return null;
    const activeFormula = this.formulaService.getActiveFormulaByChild(this.childId);
    return activeFormula?.()?.id ?? null;
  });

  preparedVolumeMl = computed(() => this.feedingForm().portions * 30);

  canSaveFeeding = computed(() => {
    const form = this.feedingForm();
    if (form.type === 'breastmilk') return this.leftBreastDuration() > 0 || this.rightBreastDuration() > 0;
    if (form.type === 'pumped') return form.pumpedVolume > 0;
    if (form.type === 'formula') {
      const { portions, consumedMl } = form;
      return Number.isInteger(portions) && portions > 0 && (
        consumedMl === null ||
        (Number.isFinite(consumedMl) && consumedMl >= 0 && consumedMl <= this.preparedVolumeMl())
      );
    }
    return false;
  });

  onClose() {
    if (this.isBreastfeedingActive()) {
      this.toast.warning(this.translate.instant('toasts.warning.stopTimerFirst'));
      return;
    }
    
    this.resetForm();
    this.close.emit();
  }

  onFeed() {
    if (!this.childId || !this.canSaveFeeding() || this.isBreastfeedingActive()) return;

    const form = this.feedingForm();
    const common = { childId: this.childId, consumeFromStock: this.consumeFromStock() };

    if (form.type === 'formula') {
      const preparedVolumeMl = this.preparedVolumeMl();
      this.feed.emit({
        ...common,
        type: form.type,
        preparedPortions: form.portions,
        preparedVolumeMl,
        volumeMl: form.consumedMl ?? preparedVolumeMl,
        notes: '',
      });
    } else {
      let volumeMl = form.pumpedVolume;
      let notes = '';
      if (form.type === 'breastmilk') {
        const totalMinutes = Math.floor((this.leftBreastDuration() + this.rightBreastDuration()) / 60);
        const firstTenMinutes = Math.min(totalMinutes, 10);
        const additionalMinutes = Math.max(0, totalMinutes - 10);
        volumeMl = (firstTenMinutes * 22) + (additionalMinutes * 10);
        notes = this.formatBreastfeedingNotes();
      }
      this.feed.emit({ ...common, type: form.type, volumeMl, notes });
    }

    this.resetForm();
  }

  updateFeedingType(type: 'breastmilk' | 'pumped' | 'formula') {
    this.feedingForm.update(f => ({ ...f, type }));
  }

  updatePumpedVolume(volume: number) {
    this.feedingForm.update(f => ({ ...f, pumpedVolume: volume }));
  }

  updateFeedingPortions(portions: number) {
    if (!Number.isInteger(portions) || portions < 1) return;
    this.feedingForm.update(f => ({ ...f, portions }));
  }

  updateQuickFeedingConsumed(consumedMl: number | null) {
    this.feedingForm.update(f => ({ ...f, consumedMl }));
  }

  startBreastfeedingTimer() {
    if (this.isBreastfeedingActive()) return;
    this.breastfeedingStartTime.set(Date.now());
    this.breastfeedingElapsed.set(0);

    const maxTime = 10800; // 3 hours
    this.timerNotification.registerTimer(
      'breastfeeding-timer',
      this.translate.instant('landing.breastfeedingTimer'),
      maxTime,
      maxTime,
      300
    );

    this.breastfeedingTimer = setInterval(() => {
      const start = this.breastfeedingStartTime();
      if (start) {
        const elapsed = Math.floor((Date.now() - start) / 1000);
        this.breastfeedingElapsed.set(elapsed);

        if (elapsed >= maxTime) {
          this.toast.warning(this.translate.instant('toasts.warning.timerAutoStopped'));
          this.stopBreastfeedingTimer();
        }
      }
    }, 1000);
  }

  private addCurrentInterval() {
    const start = this.breastfeedingStartTime();
    if (start === null) return;
    // A background tab may not have received the last timer tick.
    const elapsed = Math.max(this.breastfeedingElapsed(), Math.floor((Date.now() - start) / 1000));
    const duration = this.breastSide() === 'left' ? this.leftBreastDuration : this.rightBreastDuration;
    duration.update(seconds => seconds + elapsed);
  }

  switchBreastSide(side: 'left' | 'right') {
    if (!this.isBreastfeedingActive() || this.breastSide() === side) return;
    this.addCurrentInterval();
    this.breastSide.set(side);
    this.breastfeedingStartTime.set(Date.now());
    this.breastfeedingElapsed.set(0);
  }

  stopBreastfeedingTimer() {
    if (!this.isBreastfeedingActive()) return;
    if (this.breastfeedingTimer) {
      clearInterval(this.breastfeedingTimer);
      this.breastfeedingTimer = null;
    }

    this.timerNotification.unregisterTimer('breastfeeding-timer');
    this.addCurrentInterval();

    this.breastfeedingStartTime.set(null);
    this.breastfeedingElapsed.set(0);
    this.breastSide.set('left');

    // Auto-save breastfeeding when the timer is stopped.
    if (this.feedingForm().type === 'breastmilk' && this.canSaveFeeding()) {
      this.onFeed();
    }
  }

  formatBreastfeedingTime(): string {
    const elapsed = this.breastfeedingElapsed();
    const mins = Math.floor(elapsed / 60);
    const secs = elapsed % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  private formatBreastfeedingNotes(): string {
    const leftMins = Math.floor(this.leftBreastDuration() / 60);
    const leftSecs = this.leftBreastDuration() % 60;
    const rightMins = Math.floor(this.rightBreastDuration() / 60);
    const rightSecs = this.rightBreastDuration() % 60;

    let info = '';
    if (leftMins > 0 || leftSecs > 0) {
      info += `${this.translate.instant('landing.leftBreast')}: ${leftMins}:${leftSecs.toString().padStart(2, '0')}`;
    }
    if (rightMins > 0 || rightSecs > 0) {
      if (info) info += ' | ';
      info += `${this.translate.instant('landing.rightBreast')}: ${rightMins}:${rightSecs.toString().padStart(2, '0')}`;
    }

    return info;
  }

  assignFormulaAndContinue(formulaId: string) {
    if (!this.childId) return;
    this.formulaService.addChildToFormula(formulaId, this.childId);
    this.toast.success(this.translate.instant('toasts.success.formulaBatchAssigned'));
  }

  getFormulaLabel(formula: any): string {
    const brand = formula.brand || this.translate.instant('landing.unknownBrand');
    const stage = formula.stage ? ` ${this.translate.instant('landing.step')} ${formula.stage}` : '';
    return `${brand}${stage}`;
  }

  getFormulaPortions(formula: any): number {
    if (!formula.numberOfPackages || !formula.packageGrams || !formula.doseMl) return 0;
    const totalPortions = Math.floor((formula.numberOfPackages * formula.packageGrams) / formula.doseMl);
    return Math.max(0, totalPortions - (formula.consumedPortions || 0));
  }

  private resetForm() {
    this.feedingForm.set({ type: 'breastmilk', portions: 1, pumpedVolume: 90, consumedMl: null });
    this.breastSide.set('left');
    this.leftBreastDuration.set(0);
    this.rightBreastDuration.set(0);
    this.breastfeedingStartTime.set(null);
    this.breastfeedingElapsed.set(0);
    this.consumeFromStock.set(true);
  }
}
