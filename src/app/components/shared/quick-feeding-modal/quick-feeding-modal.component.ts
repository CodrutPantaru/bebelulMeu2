import { Component, input, output, signal, computed, inject, DOCUMENT } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { ModalLayoutComponent } from '../modal-layout/modal-layout.component';
import { BreastfeedingTimerComponent } from '../breastfeeding-timer/breastfeeding-timer.component';
import { SelectOnFocusDirective } from '../../../directives/select-on-focus.directive';

export interface QuickFeedingForm {
  type: 'breastmilk' | 'pumped' | 'formula';
  portions: number;
  pumpedVolume: number;
  consumedMl: number | null;
}

@Component({
  selector: 'app-quick-feeding-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe, ModalLayoutComponent, BreastfeedingTimerComponent, SelectOnFocusDirective],
  template: `
    <app-modal-layout
      *ngIf="isOpen()"
      [title]="'landing.quickFeeding' | translate"
      [icon]="'🍼'"
      [theme]="'emerald'"
      [closeLabel]="'common.cancel' | translate"
      [saveLabel]="'landing.feed' | translate"
      [showSaveButton]="showSaveButton()"
      [isSaveDisabled]="!canSave()"
      [isCloseDisabled]="isBreastfeedingActive()"
      (close)="handleClose()"
      (save)="handleSave()">

      <div content class="space-y-4">
        <p [ngClass]="isDarkMode() ? 'text-slate-400' : 'text-slate-600'" class="text-sm">{{ 'landing.selectTypeAndQuantity' | translate }}</p>

        <!-- Type Selection -->
        <div [class.opacity-50]="isBreastfeedingActive()" [class.pointer-events-none]="isBreastfeedingActive()">
          <label [ngClass]="isDarkMode() ? 'text-slate-300' : 'text-slate-500'" class="text-xs font-black uppercase tracking-widest block mb-2">{{ 'landing.feedingType' | translate }}</label>
          <div class="grid grid-cols-3 gap-2">
            <button type="button" [disabled]="isBreastfeedingActive()" (click)="updateType('breastmilk')"
              [class]="feedingForm().type === 'breastmilk' 
                      ? 'px-1.5 sm:px-2 py-2 sm:py-3 rounded-lg font-bold text-xs sm:text-sm bg-emerald-500 text-white border-2 border-emerald-600 transition-all disabled:text-white disabled:opacity-70 disabled:cursor-not-allowed disabled:bg-emerald-400 disabled:border-emerald-500 flex flex-col items-center gap-0.5 sm:gap-1'
                      : (isDarkMode() ? 'px-1.5 sm:px-2 py-2 sm:py-3 rounded-lg font-bold text-xs sm:text-sm bg-slate-700 text-slate-300 border-2 border-slate-600 hover:border-emerald-400 transition-all disabled:text-slate-400 disabled:opacity-70 disabled:cursor-not-allowed disabled:border-slate-600 disabled:bg-slate-700 flex flex-col items-center gap-0.5 sm:gap-1' : 'px-1.5 sm:px-2 py-2 sm:py-3 rounded-lg font-bold text-xs sm:text-sm bg-white text-slate-700 border-2 border-slate-200 hover:border-emerald-300 transition-all disabled:text-slate-600 disabled:opacity-70 disabled:cursor-not-allowed disabled:border-slate-300 disabled:bg-slate-100 flex flex-col items-center gap-0.5 sm:gap-1')">
              <span class="text-lg sm:text-xl">🤱</span>
              <span>{{ 'landing.breastmilk' | translate }}</span>
            </button>
            <button type="button" [disabled]="isBreastfeedingActive()" (click)="updateType('pumped')"
              [class]="feedingForm().type === 'pumped' 
                      ? 'px-1.5 sm:px-2 py-2 sm:py-3 rounded-lg font-bold text-xs sm:text-sm bg-emerald-500 text-white border-2 border-emerald-600 transition-all disabled:text-white disabled:opacity-70 disabled:cursor-not-allowed disabled:bg-emerald-400 disabled:border-emerald-500 flex flex-col items-center gap-0.5 sm:gap-1'
                      : (isDarkMode() ? 'px-1.5 sm:px-2 py-2 sm:py-3 rounded-lg font-bold text-xs sm:text-sm bg-slate-700 text-slate-300 border-2 border-slate-600 hover:border-emerald-400 transition-all disabled:text-slate-400 disabled:opacity-70 disabled:cursor-not-allowed disabled:border-slate-600 disabled:bg-slate-700 flex flex-col items-center gap-0.5 sm:gap-1' : 'px-1.5 sm:px-2 py-2 sm:py-3 rounded-lg font-bold text-xs sm:text-sm bg-white text-slate-700 border-2 border-slate-200 hover:border-emerald-300 transition-all disabled:text-slate-600 disabled:opacity-70 disabled:cursor-not-allowed disabled:border-slate-300 disabled:bg-slate-100 flex flex-col items-center gap-0.5 sm:gap-1')">
              <span class="text-lg sm:text-xl">🍼</span>
              <span>{{ 'landing.pumped' | translate }}</span>
            </button>
            <button type="button" [disabled]="isBreastfeedingActive()" (click)="updateType('formula')"
              [class]="feedingForm().type === 'formula' 
                      ? 'px-1.5 sm:px-2 py-2 sm:py-3 rounded-lg font-bold text-xs sm:text-sm bg-emerald-500 text-white border-2 border-emerald-600 transition-all disabled:text-white disabled:opacity-70 disabled:cursor-not-allowed disabled:bg-emerald-400 disabled:border-emerald-500 flex flex-col items-center gap-0.5 sm:gap-1'
                      : (isDarkMode() ? 'px-1.5 sm:px-2 py-2 sm:py-3 rounded-lg font-bold text-xs sm:text-sm bg-slate-700 text-slate-300 border-2 border-slate-600 hover:border-emerald-400 transition-all disabled:text-slate-400 disabled:opacity-70 disabled:cursor-not-allowed disabled:border-slate-600 disabled:bg-slate-700 flex flex-col items-center gap-0.5 sm:gap-1' : 'px-1.5 sm:px-2 py-2 sm:py-3 rounded-lg font-bold text-xs sm:text-sm bg-white text-slate-700 border-2 border-slate-200 hover:border-emerald-300 transition-all disabled:text-slate-600 disabled:opacity-70 disabled:cursor-not-allowed disabled:border-slate-300 disabled:bg-slate-100 flex flex-col items-center gap-0.5 sm:gap-1')">
              <span class="text-lg sm:text-xl">🍼</span>
              <span>{{ 'landing.formula' | translate }}</span>
            </button>
          </div>
          
          <!-- Set as Default Button -->
          <div class="mt-3 flex justify-end">
            <button type="button" 
              (click)="setDefaultType.emit(feedingForm().type)" 
              [ngClass]="isDarkMode() ? 'text-emerald-400 hover:text-emerald-300 hover:bg-slate-600/50' : 'text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50'"
              class="px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5">
              <span>⭐</span>
              <span>{{ 'landing.setAsDefault' | translate }}</span>
            </button>
          </div>
        </div>

        <!-- Breastfeeding Timer (only for direct breastmilk) -->
        @if (feedingForm().type === 'breastmilk') {
        <div [ngClass]="isDarkMode() ? 'bg-gradient-to-br from-blue-900/30 to-indigo-900/30 border-blue-600/50' : 'bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200'" class="border-2 rounded-xl p-4 mt-4">

          <app-breastfeeding-timer
            [isActive]="isBreastfeedingActive()"
            [currentDuration]="currentDuration()"
            [leftBreastDuration]="leftBreastDuration()"
            [rightBreastDuration]="rightBreastDuration()"
            [breastmilkVolume]="breastmilkVolume()"
            (start)="startBreastfeeding.emit()"
            (stop)="stopBreastfeeding.emit()"
            (switchSide)="switchSide.emit()">
          </app-breastfeeding-timer>
        </div>
        }

        <!-- Pumped milk volume input -->
        @if (feedingForm().type === 'pumped') {
        <div>
          <label [ngClass]="isDarkMode() ? 'text-slate-300' : 'text-slate-500'" class="text-xs font-black uppercase tracking-widest block mb-2">{{ 'landing.pumpedMilkVolume' | translate }}</label>
          <input type="number" [ngModel]="feedingForm().pumpedVolume" (ngModelChange)="updatePumpedVolume($event)"
            min="10" max="300" step="10" [placeholder]="'landing.exPumpedVolume' | translate" appSelectOnFocus
            [ngClass]="isDarkMode() ? 'bg-slate-700 border-slate-600 text-slate-100 focus:border-emerald-500 focus:ring-emerald-500/30' : 'bg-white border-slate-200 text-slate-900 focus:border-emerald-500 focus:ring-emerald-200'"
            class="w-full px-4 py-3 rounded-xl border-2 focus:outline-none font-bold text-lg" />
          <p [ngClass]="isDarkMode() ? 'text-slate-400' : 'text-slate-500'" class="text-[11px] font-semibold mt-1">{{ 'landing.anyValueAccepted' | translate }}</p>
        </div>
        }

        <!-- Portions Selection (for formula type) -->
        @if (feedingForm().type === 'formula') {
        <div>
          <label [ngClass]="isDarkMode() ? 'text-slate-300' : 'text-slate-500'" class="text-xs font-black uppercase tracking-widest block mb-2">{{ 'landing.spoonsFeedingFormula' | translate }}</label>
          <div class="flex items-center gap-3">
            <button (click)="updatePortions(feedingForm().portions - 1)"
              [ngClass]="isDarkMode() ? 'bg-slate-700 hover:bg-slate-600 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'"
              class="w-10 h-10 rounded-lg font-bold text-lg">
              −
            </button>
            <div class="flex-1 text-center">
              <span [ngClass]="isDarkMode() ? 'text-emerald-400' : 'text-emerald-600'" class="text-3xl font-black">{{ feedingForm().portions }}</span>
              <span [ngClass]="isDarkMode() ? 'text-slate-500' : 'text-slate-400'" class="text-lg font-bold ml-1">🥄</span>
              <p [ngClass]="isDarkMode() ? 'text-slate-400' : 'text-slate-500'" class="text-xs mt-1">
                ~{{ feedingForm().portions * 30 }} ml ({{ feedingForm().portions * 5 }}g praf)
              </p>
            </div>
            <button (click)="updatePortions(feedingForm().portions + 1)"
              [ngClass]="isDarkMode() ? 'bg-slate-700 hover:bg-slate-600 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'"
              class="w-10 h-10 rounded-lg font-bold text-lg">
              +
            </button>
          </div>

          <div class="mt-4">
            <label [ngClass]="isDarkMode() ? 'text-slate-300' : 'text-slate-500'" class="text-xs font-black uppercase tracking-widest block mb-2">{{ 'landing.actualQuantity' | translate }}</label>
             <input type="number"
               min="0"
               step="5"
               [ngModel]="feedingForm().consumedMl ?? (feedingForm().portions * 30)"
               (ngModelChange)="updateConsumed($event)"
               [placeholder]="'landing.exQuantity' | translate"
               appSelectOnFocus
               [ngClass]="isDarkMode() ? 'bg-slate-700 border-slate-600 text-slate-100 focus:border-emerald-500 focus:ring-emerald-500/30' : 'bg-white border-slate-200 text-slate-900 focus:border-emerald-500 focus:ring-emerald-200'"
               class="w-full px-4 py-3 rounded-xl border-2 focus:outline-none font-bold text-lg" />
            <p [ngClass]="isDarkMode() ? 'text-slate-400' : 'text-slate-500'" class="text-[11px] font-semibold mt-1">{{ 'landing.ifPreparedMore' | translate }}</p>
          </div>
        </div>
        }

        <!-- Formula Lot Selection -->
        @if (feedingForm().type === 'formula') {
        <div class="space-y-3">
          <!-- Lot Selection -->
          <div [ngClass]="isDarkMode() ? 'bg-blue-900/20 border-blue-600/50' : 'bg-blue-50 border-blue-200'" class="border-2 rounded-xl p-4 space-y-3">
            <label [ngClass]="isDarkMode() ? 'text-blue-400' : 'text-blue-700'" class="text-xs font-black uppercase tracking-widest block">📦 {{ 'landing.formulaBatch' | translate }}</label>

            @if (availableFormulas().length > 0) {
            <div class="space-y-2 relative">
              <!-- Selected formula first -->
              @for (formula of availableFormulas(); track formula.id) {
              @if (formula.id === activeFormulaId()) {
              <!-- Selected formula with toggle -->
              <div
                class="w-full rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 border-2 border-blue-700 p-4 space-y-3 shadow-lg animate-[slideUp_0.5s_ease-out]"
                style="animation: slideUp 0.5s ease-out;">
                <button type="button" (click)="assignFormula.emit(formula.id)" class="w-full text-left">
                  <div class="flex items-start gap-3">
                    <span class="text-xl">✓</span>
                    <div class="flex-1">
                      <div class="text-white font-bold text-sm">
                        {{ getLabel(formula) }}
                      </div>
                      <div class="text-blue-100 text-xs mt-1">
                        {{ 'landing.availablePortions' | translate:{ count: getPortions(formula) } }}
                      </div>
                    </div>
                  </div>
                </button>

                <!-- Toggle pentru consum din stoc -->
                <div class="flex items-center gap-3 p-3 bg-white/10 backdrop-blur-sm rounded-lg border border-white/20">
                  <button type="button" (click)="toggleConsumeFromStock()" [class]="consumeFromStock() 
                              ? 'w-12 h-6 bg-white rounded-full relative transition-all flex-shrink-0'
                              : 'w-12 h-6 bg-blue-300 rounded-full relative transition-all flex-shrink-0'">
                    <span [class]="consumeFromStock() 
                                ? 'absolute top-0.5 right-0.5 w-5 h-5 bg-blue-600 rounded-full transition-all shadow-sm'
                                : 'absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-all shadow-sm'">
                    </span>
                  </button>
                  <div class="flex-1">
                    <p class="text-xs font-bold text-white">{{ 'landing.decreaseStockLabel' | translate }}</p>
                    <p class="text-[10px] text-blue-100">{{ consumeFromStock() ? ('landing.stockWillDecrease' | translate) : ('landing.wontAffect' | translate)
                      }}</p>
                  </div>
                </div>
              </div>
              }
              }

              <!-- Unselected formulas -->
              @for (formula of availableFormulas(); track formula.id) {
              @if (formula.id !== activeFormulaId()) {
              <!-- Unselected formula -->
              <button type="button" (click)="assignFormula.emit(formula.id)"
                [ngClass]="isDarkMode() ? 'bg-slate-700 border-slate-600 hover:border-blue-500 hover:bg-slate-700/80' : 'bg-white border-slate-200 hover:border-blue-400 hover:bg-blue-50'"
                class="w-full px-4 py-3 text-left rounded-xl border-2 transition-all duration-200 animate-[slideDown_0.5s_ease-out]"
                style="animation: slideDown 0.5s ease-out;">
                <div class="flex items-start gap-3">
                  <span [ngClass]="isDarkMode() ? 'text-slate-500' : 'text-slate-400'" class="text-lg">○</span>
                  <div class="flex-1">
                    <div [ngClass]="isDarkMode() ? 'text-blue-400' : 'text-blue-700'" class="font-bold text-sm">
                      {{ getLabel(formula) }}
                    </div>
                    <div [ngClass]="isDarkMode() ? 'text-blue-400/70' : 'text-blue-600'" class="text-xs mt-1">
                      {{ 'landing.stockShort' | translate }} {{ getPortions(formula) }} {{ 'landing.portions' | translate }}
                    </div>
                  </div>
                </div>
              </button>
              }
              }
            </div>
            } @else {
            <p [ngClass]="isDarkMode() ? 'text-blue-400' : 'text-blue-600'" class="text-xs">{{ 'formula.noBatches' | translate }} {{ 'landing.canAddFeedingAnyway' | translate }}</p>
            }
          </div>
        </div>
        }

      </div>
    </app-modal-layout>
  `
})
export class QuickFeedingModalComponent {
  private document = inject(DOCUMENT);

  // Inputs: initial state and data dependencies
  isOpen = input.required<boolean>();
  initialForm = input<QuickFeedingForm>({ type: 'breastmilk', portions: 3, pumpedVolume: 90, consumedMl: null });
  availableFormulas = input<any[]>([]);
  activeFormulaId = input<string | null>(null);
  isBreastfeedingActive = input<boolean>(false);
  currentDuration = input<string>('00:00');
  leftBreastDuration = input<number>(0);
  rightBreastDuration = input<number>(0);
  breastmilkVolume = input<number>(0);
  formulaLabel = input<(formula: any) => string>();
  formulaPortions = input<(formula: any) => number>();

  // Local state
  feedingForm = signal<QuickFeedingForm>({ type: 'breastmilk', portions: 3, pumpedVolume: 90, consumedMl: null });
  consumeFromStock = signal(true);

  // Outputs
  close = output<void>();
  save = output<{ form: QuickFeedingForm; consumeFromStock: boolean }>();
  startBreastfeeding = output<void>();
  stopBreastfeeding = output<void>();
  switchSide = output<void>();
  assignFormula = output<string>();
  setDefaultType = output<'breastmilk' | 'pumped' | 'formula'>();

  // Computed
  isDarkMode = computed(() => {
    const html = this.document.documentElement;
    return html && html.classList.contains('dark');
  });

  canSave = computed(() => {
    const form = this.feedingForm();
    const breastfeedingActive = this.isBreastfeedingActive();
    
    // For direct breastfeeding, cannot save while active
    if (form.type === 'breastmilk' && breastfeedingActive) return false;
    if (form.type === 'breastmilk') return true;
    
    // For pumped, always valid
    if (form.type === 'pumped') return true;
    
    // For formula, validate portions and consumed
    if (form.type === 'formula') {
      const portions = form.portions || 0;
      const preparedVolume = portions > 0 ? portions * 30 : 0;
      const consumed = form.consumedMl ?? preparedVolume;
      return portions > 0 && preparedVolume > 0 && consumed > 0 && consumed <= preparedVolume + 1e-6;
    }
    
    return false;
  });

  showSaveButton = computed(() => {
    const form = this.feedingForm();
    return form.type !== 'breastmilk' && !this.isBreastfeedingActive() && this.canSave();
  });

  ngOnInit() {
    // Sync initial form
    const initial = this.initialForm();
    if (initial) {
      this.feedingForm.set(initial);
    }
  }

  ngOnChanges() {
    // Sync when initial form changes
    const initial = this.initialForm();
    if (initial) {
      this.feedingForm.set(initial);
    }
  }

  // Type changes
  updateType(type: 'breastmilk' | 'pumped' | 'formula') {
    this.feedingForm.update(form => {
      const next = { ...form, type };
      if (type === 'formula') {
        const prepared = (next.portions || 0) * 30;
        if (next.consumedMl === null || next.consumedMl === undefined) {
          next.consumedMl = prepared || null;
        }
      }
      return next;
    });
  }

  // Pumped volume
  updatePumpedVolume(volume: number) {
    const v = Number(volume);
    if (isNaN(v)) return;
    const clamped = Math.max(10, v);
    this.feedingForm.update(form => ({ ...form, pumpedVolume: clamped }));
  }

  // Formula portions
  updatePortions(portions: number) {
    this.feedingForm.update(form => {
      const prevPrepared = (form.portions || 0) * 30;
      const newPortions = Math.max(1, Math.min(10, portions));
      const newPrepared = newPortions * 30;
      const wasDefault = form.consumedMl === null || form.consumedMl === undefined || Math.abs((form.consumedMl || 0) - prevPrepared) < 0.5;
      return {
        ...form,
        portions: newPortions,
        consumedMl: wasDefault ? newPrepared : form.consumedMl
      };
    });
  }

  // Consumed volume
  updateConsumed(volume: number) {
    const v = Number(volume);
    if (isNaN(v)) return;
    this.feedingForm.update(form => {
      const prepared = (form.portions || 0) * 30;
      const clamped = Math.max(0, Math.min(v, prepared || v));
      return { ...form, consumedMl: clamped };
    });
  }

  // Handlers
  handleSave() {
    if (!this.canSave()) return;
    this.save.emit({
      form: this.feedingForm(),
      consumeFromStock: this.consumeFromStock()
    });
  }

  handleClose() {
    this.close.emit();
  }

  getLabel(formula: any): string {
    const fn = this.formulaLabel();
    return fn ? fn(formula) ?? '' : (formula?.name ?? '');
  }

  getPortions(formula: any): number {
    const fn = this.formulaPortions();
    const val = fn ? fn(formula) : undefined;
    return val ?? 0;
  }

  toggleConsumeFromStock(): void {
    this.consumeFromStock.update(v => !v);
  }
}
