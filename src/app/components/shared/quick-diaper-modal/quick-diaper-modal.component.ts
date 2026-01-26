import { Component, input, output, signal, computed, inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';
import { ModalLayoutComponent } from '../modal-layout/modal-layout.component';

export interface QuickDiaperData {
  type: 'wet' | 'poop' | 'dry';
  note: string;
  consumeFromStock: boolean;
}

@Component({
  selector: 'app-quick-diaper-modal',
  standalone: true,
  imports: [CommonModule, TranslatePipe, ModalLayoutComponent],
  template: `
    <app-modal-layout
      *ngIf="isOpen()"
      [title]="'landing.usedDiaper' | translate"
      [icon]="'🧷'"
      [theme]="'green'"
      [closeLabel]="'common.cancel' | translate"
      [saveLabel]="'landing.use' | translate"
      [isSaveDisabled]="false"
      (close)="onClose.emit()"
      (save)="handleSave()">
      <div content class="space-y-4">
        <!-- Diaper type selection -->
        <div [ngClass]="isDarkMode() ? 'bg-slate-700 border-slate-600' : 'bg-white border-green-200'" class="border-2 rounded-xl p-4 space-y-2">
          <label [ngClass]="isDarkMode() ? 'text-slate-300' : 'text-green-700'" class="text-xs font-black uppercase tracking-widest block">
            {{ 'landing.diaperType' | translate }}
          </label>
          <div class="grid grid-cols-3 gap-1 sm:gap-2">
            <button
              type="button"
              (click)="diaperType.set('wet')"
              [class]="getTypeButtonClass('wet')">
              <div class="flex items-center gap-1 sm:gap-2 justify-center">
                <span class="text-base sm:text-lg">💧</span>
                <span>{{ 'landing.wet' | translate }}</span>
              </div>
            </button>
            <button
              type="button"
              (click)="diaperType.set('poop')"
              [class]="getTypeButtonClass('poop')">
              <div class="flex items-center gap-1 sm:gap-2 justify-center">
                <span class="text-base sm:text-lg">💩</span>
                <span>{{ 'landing.poop' | translate }}</span>
              </div>
            </button>
            <button
              type="button"
              (click)="diaperType.set('dry')"
              [class]="getTypeButtonClass('dry')">
              <div class="flex items-center gap-1 sm:gap-2 justify-center">
                <span class="text-base sm:text-lg">✨</span>
                <span>{{ 'landing.dry' | translate }}</span>
              </div>
            </button>
          </div>
        </div>

        <!-- Notes -->
        <div [ngClass]="isDarkMode() ? 'bg-slate-700 border-slate-600' : 'bg-white border-green-200'" class="border-2 rounded-xl p-4 space-y-2">
          <label [ngClass]="isDarkMode() ? 'text-slate-300' : 'text-green-700'" class="text-xs font-black uppercase tracking-widest block">
            {{ 'landing.notesLabel' | translate }}
          </label>
          <input
            type="text"
            autofocus
            [value]="note()"
            (input)="onNoteInput($event)"
            [ngClass]="isDarkMode() ? 'bg-slate-600 border-slate-500 text-slate-100 focus:border-green-500 focus:ring-green-500/30' : 'bg-white border-slate-200 text-slate-700 focus:border-green-400 focus:ring-green-200'"
            class="w-full px-3 py-2 rounded-lg border-2 focus:ring-2 outline-none text-sm"
            [placeholder]="'landing.normalPlaceholder' | translate" />
        </div>

        <!-- Consume from stock toggle -->
        <div [ngClass]="isDarkMode() ? 'bg-slate-700 border-slate-600' : 'bg-green-50 border-green-200'" class="border-2 rounded-xl p-4">
          <div class="flex items-center gap-3">
            <button
              type="button"
              (click)="consumeFromStock.set(!consumeFromStock())"
              [class]="getToggleClass()">
              <span [class]="getToggleIndicatorClass()"></span>
            </button>
            <div class="flex-1">
              <p class="text-xs font-bold" [ngClass]="isDarkMode() ? 'text-slate-200' : 'text-green-700'">
                {{ 'landing.decreaseFromStock' | translate }}
              </p>
              <p class="text-[10px]" [ngClass]="isDarkMode() ? 'text-slate-400' : 'text-green-600'">
                {{ consumeFromStock() ? ('landing.willDecrease' | translate) : ('landing.wontAffect' | translate) }}
              </p>
            </div>
          </div>
        </div>
      </div>
    </app-modal-layout>
  `
})
export class QuickDiaperModalComponent {
  isOpen = input.required<boolean>();
  initialData = input<Partial<QuickDiaperData>>();
  
  onClose = output<void>();
  onSave = output<QuickDiaperData>();

  private platformId = inject(PLATFORM_ID);

  diaperType = signal<'wet' | 'poop' | 'dry'>('wet');
  note = signal('normal');
  consumeFromStock = signal(true);

  isDarkMode = computed(() => {
    if (isPlatformBrowser(this.platformId)) {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  ngOnInit() {
    const initial = this.initialData();
    if (initial) {
      if (initial.type) this.diaperType.set(initial.type);
      if (initial.note) this.note.set(initial.note);
      if (initial.consumeFromStock !== undefined) this.consumeFromStock.set(initial.consumeFromStock);
    }
  }

  onNoteInput(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    this.note.set(value);
  }

  handleSave() {
    this.onSave.emit({
      type: this.diaperType(),
      note: this.note(),
      consumeFromStock: this.consumeFromStock()
    });
  }

  getTypeButtonClass(type: 'wet' | 'poop' | 'dry'): string {
    const isSelected = this.diaperType() === type;
    const dark = this.isDarkMode();
    
    const baseClasses = 'px-1.5 sm:px-3 py-2 sm:py-3 rounded-lg font-bold text-xs sm:text-sm border-2 transition-all';
    
    if (isSelected) {
      const colors = {
        wet: 'bg-blue-500 text-white border-blue-600',
        poop: 'bg-amber-500 text-white border-amber-600',
        dry: 'bg-gray-500 text-white border-gray-600'
      };
      return `${baseClasses} ${colors[type]}`;
    }
    
    if (dark) {
      const hoverColors = {
        wet: 'hover:border-blue-400',
        poop: 'hover:border-amber-400',
        dry: 'hover:border-gray-400'
      };
      return `${baseClasses} bg-slate-700 text-slate-300 border-slate-600 ${hoverColors[type]}`;
    }
    
    const hoverColors = {
      wet: 'hover:border-blue-300',
      poop: 'hover:border-amber-300',
      dry: 'hover:border-gray-300'
    };
    return `${baseClasses} bg-white text-slate-700 border-slate-200 ${hoverColors[type]}`;
  }

  getToggleClass(): string {
    return this.consumeFromStock()
      ? 'w-12 h-6 bg-white dark:bg-slate-400 rounded-full relative transition-all flex-shrink-0'
      : 'w-12 h-6 bg-green-300 dark:bg-slate-600 rounded-full relative transition-all flex-shrink-0';
  }

  getToggleIndicatorClass(): string {
    return this.consumeFromStock()
      ? 'absolute top-0.5 right-0.5 w-5 h-5 bg-green-600 rounded-full transition-all shadow-sm'
      : 'absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-all shadow-sm';
  }
}
