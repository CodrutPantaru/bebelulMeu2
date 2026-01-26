import { Component, input, output, signal, computed, inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { ModalLayoutComponent } from '../modal-layout/modal-layout.component';

export interface QuickFeedingData {
  type: 'breastmilk' | 'pumped' | 'formula';
  portions: number;
  pumpedVolume: number;
  consumedMl: number | null;
  consumeFromStock: boolean;
}

@Component({
  selector: 'app-quick-feeding-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe, ModalLayoutComponent],
  template: `
    <app-modal-layout
      *ngIf="isOpen()"
      [title]="'landing.quickFeeding' | translate"
      [icon]="'🍼'"
      [theme]="'blue'"
      [closeLabel]="'common.cancel' | translate"
      [saveLabel]="'common.save' | translate"
      [isSaveDisabled]="!isValid()"
      (close)="onClose.emit()"
      (save)="handleSave()">
      <div content class="space-y-4">
        
        <!-- Feeding type selection -->
        <div [ngClass]="isDarkMode() ? 'bg-slate-700 border-slate-600' : 'bg-white border-blue-200'" 
             class="border-2 rounded-xl p-4 space-y-2">
          <label [ngClass]="isDarkMode() ? 'text-slate-300' : 'text-blue-700'" 
                 class="text-xs font-black uppercase tracking-widest block">
            {{ 'landing.feedingType' | translate }}
          </label>
          <div class="grid grid-cols-3 gap-2">
            <button
              type="button"
              (click)="feedingType.set('breastmilk')"
              [class]="getTypeButtonClass('breastmilk')">
              <div class="flex flex-col items-center gap-1">
                <span class="text-2xl">🤱</span>
                <span class="text-xs">{{ 'landing.breastmilk' | translate }}</span>
              </div>
            </button>
            <button
              type="button"
              (click)="feedingType.set('pumped')"
              [class]="getTypeButtonClass('pumped')">
              <div class="flex flex-col items-center gap-1">
                <span class="text-2xl">🍶</span>
                <span class="text-xs">{{ 'landing.pumped' | translate }}</span>
              </div>
            </button>
            <button
              type="button"
              (click)="feedingType.set('formula')"
              [class]="getTypeButtonClass('formula')">
              <div class="flex flex-col items-center gap-1">
                <span class="text-2xl">🍼</span>
                <span class="text-xs">{{ 'landing.formula' | translate }}</span>
              </div>
            </button>
          </div>
        </div>

        <!-- Pumped volume (only for pumped) -->
        @if (feedingType() === 'pumped') {
          <div [ngClass]="isDarkMode() ? 'bg-slate-700 border-slate-600' : 'bg-white border-blue-200'" 
               class="border-2 rounded-xl p-4 space-y-2">
            <label [ngClass]="isDarkMode() ? 'text-slate-300' : 'text-blue-700'" 
                   class="text-xs font-black uppercase tracking-widest block">
              {{ 'landing.pumpedVolume' | translate }} (ml)
            </label>
            <input
              type="number"
              [value]="pumpedVolume()"
              (input)="onPumpedVolumeInput($event)"
              min="0"
              max="500"
              [ngClass]="isDarkMode() ? 'bg-slate-600 border-slate-500 text-slate-100' : 'bg-white border-slate-200 text-slate-700'"
              class="w-full px-4 py-3 rounded-lg border-2 focus:ring-2 focus:border-blue-400 outline-none text-lg font-bold text-center"
              placeholder="90" />
            
            <!-- Quick values -->
            <div class="grid grid-cols-4 gap-2">
              @for (vol of [60, 90, 120, 150]; track vol) {
                <button
                  type="button"
                  (click)="pumpedVolume.set(vol)"
                  [class]="pumpedVolume() === vol ? 'bg-blue-500 text-white' : (isDarkMode() ? 'bg-slate-600 text-slate-300' : 'bg-slate-100 text-slate-700')"
                  class="px-2 py-2 rounded-lg text-sm font-bold hover:scale-105 transition-all">
                  {{vol}}ml
                </button>
              }
            </div>
          </div>
        }

        <!-- Formula portions (only for formula) -->
        @if (feedingType() === 'formula') {
          <div [ngClass]="isDarkMode() ? 'bg-slate-700 border-slate-600' : 'bg-white border-blue-200'" 
               class="border-2 rounded-xl p-4 space-y-2">
            <label [ngClass]="isDarkMode() ? 'text-slate-300' : 'text-blue-700'" 
                   class="text-xs font-black uppercase tracking-widest block">
              {{ 'landing.portions' | translate }}
            </label>
            <div class="flex items-center gap-4">
              <button
                type="button"
                (click)="decrementPortions()"
                [disabled]="portions() <= 1"
                [ngClass]="isDarkMode() ? 'bg-slate-600 hover:bg-slate-500 disabled:bg-slate-700' : 'bg-slate-200 hover:bg-slate-300 disabled:bg-slate-100'"
                class="w-12 h-12 rounded-lg font-bold text-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all">
                −
              </button>
              <div class="flex-1 text-center">
                <input
                  type="number"
                  [value]="portions()"
                  (input)="onPortionsInput($event)"
                  min="1"
                  max="10"
                  [ngClass]="isDarkMode() ? 'bg-slate-600 border-slate-500 text-slate-100' : 'bg-white border-slate-200 text-slate-700'"
                  class="w-full px-4 py-3 rounded-lg border-2 focus:ring-2 focus:border-blue-400 outline-none text-2xl font-black text-center" />
              </div>
              <button
                type="button"
                (click)="incrementPortions()"
                [disabled]="portions() >= 10"
                [ngClass]="isDarkMode() ? 'bg-slate-600 hover:bg-slate-500 disabled:bg-slate-700' : 'bg-slate-200 hover:bg-slate-300 disabled:bg-slate-100'"
                class="w-12 h-12 rounded-lg font-bold text-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all">
                +
              </button>
            </div>
          </div>
        }

        <!-- Consumed volume (for pumped and formula) -->
        @if (feedingType() !== 'breastmilk') {
          <div [ngClass]="isDarkMode() ? 'bg-slate-700 border-slate-600' : 'bg-white border-blue-200'" 
               class="border-2 rounded-xl p-4 space-y-2">
            <label [ngClass]="isDarkMode() ? 'text-slate-300' : 'text-blue-700'" 
                   class="text-xs font-black uppercase tracking-widest block">
              {{ 'landing.consumedMl' | translate }} (ml)
            </label>
            <input
              type="number"
              [value]="consumedMl() ?? ''"
              (input)="onConsumedInput($event)"
              min="0"
              [max]="feedingType() === 'pumped' ? pumpedVolume() : 500"
              [ngClass]="isDarkMode() ? 'bg-slate-600 border-slate-500 text-slate-100' : 'bg-white border-slate-200 text-slate-700'"
              class="w-full px-4 py-3 rounded-lg border-2 focus:ring-2 focus:border-blue-400 outline-none text-lg font-bold text-center"
              [placeholder]="feedingType() === 'pumped' ? pumpedVolume().toString() : '120'" />
            <p class="text-xs text-slate-500 dark:text-slate-400 text-center">
              {{ 'landing.optionalField' | translate }}
            </p>
          </div>
        }

        <!-- Consume from stock toggle (only for formula) -->
        @if (feedingType() === 'formula') {
          <div [ngClass]="isDarkMode() ? 'bg-slate-700 border-slate-600' : 'bg-blue-50 border-blue-200'" 
               class="border-2 rounded-xl p-4">
            <div class="flex items-center gap-3">
              <button
                type="button"
                (click)="consumeFromStock.set(!consumeFromStock())"
                [class]="getToggleClass()">
                <span [class]="getToggleIndicatorClass()"></span>
              </button>
              <div class="flex-1">
                <p class="text-xs font-bold" [ngClass]="isDarkMode() ? 'text-slate-200' : 'text-blue-700'">
                  {{ 'landing.decreaseFromStock' | translate }}
                </p>
                <p class="text-[10px]" [ngClass]="isDarkMode() ? 'text-slate-400' : 'text-blue-600'">
                  {{ consumeFromStock() ? ('landing.willDecrease' | translate) : ('landing.wontAffect' | translate) }}
                </p>
              </div>
            </div>
          </div>
        }

      </div>
    </app-modal-layout>
  `
})
export class QuickFeedingModalComponent {
  isOpen = input.required<boolean>();
  initialData = input<Partial<QuickFeedingData>>();
  
  onClose = output<void>();
  onSave = output<QuickFeedingData>();

  private platformId = inject(PLATFORM_ID);

  feedingType = signal<'breastmilk' | 'pumped' | 'formula'>('breastmilk');
  portions = signal(1);
  pumpedVolume = signal(90);
  consumedMl = signal<number | null>(null);
  consumeFromStock = signal(true);

  isDarkMode = computed(() => {
    if (isPlatformBrowser(this.platformId)) {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  isValid = computed(() => {
    const type = this.feedingType();
    
    if (type === 'breastmilk') return true;
    
    if (type === 'pumped') {
      return this.pumpedVolume() > 0;
    }
    
    if (type === 'formula') {
      return this.portions() > 0;
    }
    
    return false;
  });

  ngOnInit() {
    const initial = this.initialData();
    if (initial) {
      if (initial.type) this.feedingType.set(initial.type);
      if (initial.portions) this.portions.set(initial.portions);
      if (initial.pumpedVolume) this.pumpedVolume.set(initial.pumpedVolume);
      if (initial.consumedMl !== undefined) this.consumedMl.set(initial.consumedMl);
      if (initial.consumeFromStock !== undefined) this.consumeFromStock.set(initial.consumeFromStock);
    }
  }

  onPumpedVolumeInput(event: Event) {
    const value = parseInt((event.target as HTMLInputElement).value, 10);
    if (!isNaN(value) && value >= 0) {
      this.pumpedVolume.set(value);
    }
  }

  onPortionsInput(event: Event) {
    const value = parseInt((event.target as HTMLInputElement).value, 10);
    if (!isNaN(value) && value >= 1 && value <= 10) {
      this.portions.set(value);
    }
  }

  onConsumedInput(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    if (value === '') {
      this.consumedMl.set(null);
    } else {
      const num = parseInt(value, 10);
      if (!isNaN(num) && num >= 0) {
        this.consumedMl.set(num);
      }
    }
  }

  incrementPortions() {
    if (this.portions() < 10) {
      this.portions.update(p => p + 1);
    }
  }

  decrementPortions() {
    if (this.portions() > 1) {
      this.portions.update(p => p - 1);
    }
  }

  handleSave() {
    this.onSave.emit({
      type: this.feedingType(),
      portions: this.portions(),
      pumpedVolume: this.pumpedVolume(),
      consumedMl: this.consumedMl(),
      consumeFromStock: this.consumeFromStock()
    });
  }

  getTypeButtonClass(type: 'breastmilk' | 'pumped' | 'formula'): string {
    const isSelected = this.feedingType() === type;
    const dark = this.isDarkMode();
    
    const baseClasses = 'px-3 py-3 rounded-lg font-bold text-xs border-2 transition-all';
    
    if (isSelected) {
      return `${baseClasses} bg-blue-500 text-white border-blue-600`;
    }
    
    if (dark) {
      return `${baseClasses} bg-slate-700 text-slate-300 border-slate-600 hover:border-blue-400`;
    }
    
    return `${baseClasses} bg-white text-slate-700 border-slate-200 hover:border-blue-300`;
  }

  getToggleClass(): string {
    return this.consumeFromStock()
      ? 'w-12 h-6 bg-white dark:bg-slate-400 rounded-full relative transition-all flex-shrink-0'
      : 'w-12 h-6 bg-blue-300 dark:bg-slate-600 rounded-full relative transition-all flex-shrink-0';
  }

  getToggleIndicatorClass(): string {
    return this.consumeFromStock()
      ? 'absolute top-0.5 right-0.5 w-5 h-5 bg-blue-600 rounded-full transition-all shadow-sm'
      : 'absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-all shadow-sm';
  }
}
