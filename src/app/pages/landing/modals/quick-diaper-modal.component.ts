import { CommonModule } from '@angular/common';
import { Component, Input, Output, EventEmitter, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ModalLayoutComponent } from '../../../components/shared/modal-layout/modal-layout.component';
import { DiaperService } from '../../../services/diaper.service';
import { Diaper } from '../../../models/diaper.model';
import { SelectOnFocusDirective } from '../../../directives/select-on-focus.directive';

/**
 * QuickDiaperModalComponent
 * 
 * Handles quick diaper tracking with:
 * - Type selection (wet/poop/dry)
 * - Notes input
 * - Diaper batch selection and assignment
 * - Stock consumption toggle
 * 
 * Emits: close, use events
 */
@Component({
  selector: 'app-quick-diaper-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ModalLayoutComponent, TranslatePipe],
  template: `
    @if (isOpen) {
    <app-modal-layout 
      [title]="'landing.usedDiaper' | translate" 
      [icon]="'🧷'" 
      [theme]="'green'"
      [closeLabel]="'common.cancel' | translate" 
      [saveLabel]="'landing.use' | translate" 
      [isSaveDisabled]="false" 
      (close)="onClose()"
      (save)="onUse()">
      
      <div content class="space-y-4">
        <!-- Diaper type selection -->
        <div [ngClass]="isDarkMode ? 'bg-slate-700 border-slate-600' : 'bg-white border-green-200'" class="border-2 rounded-xl p-4 space-y-2">
          <label [ngClass]="isDarkMode ? 'text-slate-300' : 'text-green-700'" class="text-xs font-black uppercase tracking-widest block">{{ 'landing.diaperType' | translate }}</label>
          <div class="grid grid-cols-3 gap-1 sm:gap-2">
            <button type="button" (click)="diaperType.set('wet')"
              [class]="diaperType() === 'wet' 
                ? 'px-1.5 sm:px-3 py-2 sm:py-3 rounded-lg font-bold text-xs sm:text-sm bg-blue-500 text-white border-2 border-blue-600 transition-all'
                : (isDarkMode ? 'px-1.5 sm:px-3 py-2 sm:py-3 rounded-lg font-bold text-xs sm:text-sm bg-slate-700 text-slate-300 border-2 border-slate-600 hover:border-blue-400 transition-all' : 'px-1.5 sm:px-3 py-2 sm:py-3 rounded-lg font-bold text-xs sm:text-sm bg-white text-slate-700 border-2 border-slate-200 hover:border-blue-300 transition-all')">
              <div class="flex items-center gap-1 sm:gap-2 justify-center">
                <span class="text-base sm:text-lg">💧</span>
                <span>{{ 'landing.wet' | translate }}</span>
              </div>
            </button>
            <button type="button" (click)="diaperType.set('poop')"
              [class]="diaperType() === 'poop' 
                ? 'px-1.5 sm:px-3 py-2 sm:py-3 rounded-lg font-bold text-xs sm:text-sm bg-amber-500 text-white border-2 border-amber-600 transition-all'
                : (isDarkMode ? 'px-1.5 sm:px-3 py-2 sm:py-3 rounded-lg font-bold text-xs sm:text-sm bg-slate-700 text-slate-300 border-2 border-slate-600 hover:border-amber-400 transition-all' : 'px-1.5 sm:px-3 py-2 sm:py-3 rounded-lg font-bold text-xs sm:text-sm bg-white text-slate-700 border-2 border-slate-200 hover:border-amber-300 transition-all')">
              <div class="flex items-center gap-1 sm:gap-2 justify-center">
                <span class="text-base sm:text-lg">💩</span>
                <span>{{ 'landing.poop' | translate }}</span>
              </div>
            </button>
            <button type="button" (click)="diaperType.set('dry')"
              [class]="diaperType() === 'dry' 
                ? 'px-1.5 sm:px-3 py-2 sm:py-3 rounded-lg font-bold text-xs sm:text-sm bg-gray-500 text-white border-2 border-gray-600 transition-all'
                : (isDarkMode ? 'px-1.5 sm:px-3 py-2 sm:py-3 rounded-lg font-bold text-xs sm:text-sm bg-slate-700 text-slate-300 border-2 border-slate-600 hover:border-gray-400 transition-all' : 'px-1.5 sm:px-3 py-2 sm:py-3 rounded-lg font-bold text-xs sm:text-sm bg-white text-slate-700 border-2 border-slate-200 hover:border-gray-300 transition-all')">
              <div class="flex items-center gap-1 sm:gap-2 justify-center">
                <span class="text-base sm:text-lg">✨</span>
                <span>{{ 'landing.dry' | translate }}</span>
              </div>
            </button>
          </div>
        </div>

        <!-- Notes -->
        <div [ngClass]="isDarkMode ? 'bg-slate-700 border-slate-600' : 'bg-white border-green-200'" class="border-2 rounded-xl p-4 space-y-2">
          <label [ngClass]="isDarkMode ? 'text-slate-300' : 'text-green-700'" class="text-xs font-black uppercase tracking-widest block">{{ 'landing.notesLabel' | translate }}</label>
          <input type="text" autofocus (focus)="$any($event.target).select()"
            [value]="diaperNote()" 
            (input)="onNoteInput($event)"
            [ngClass]="isDarkMode ? 'bg-slate-600 border-slate-500 text-slate-100 focus:border-green-500 focus:ring-green-500/30' : 'bg-white border-slate-200 text-slate-700 focus:border-green-400 focus:ring-green-200'"
            class="w-full px-3 py-2 rounded-lg border-2 focus:ring-2 outline-none text-sm"
            [placeholder]="'landing.normalPlaceholder' | translate" 
            appSelectOnFocus />
        </div>

        <!-- Diaper Batch Selection -->
        <div [ngClass]="isDarkMode ? 'bg-slate-700 border-slate-600' : 'bg-green-50 border-green-200'" class="border-2 rounded-xl p-4 space-y-3">
          <label [ngClass]="isDarkMode ? 'text-slate-300' : 'text-green-700'" class="text-xs font-black uppercase tracking-widest block">{{ 'landing.diaperBatchLabel' | translate }}</label>

          @if (availableDiapers().length > 0) {
          <div class="space-y-2 relative max-h-80 overflow-y-auto pr-1">
            <!-- Selected diaper first -->
            @for (diaper of availableDiapers(); track diaper.id) {
            @if (hasActiveDiaper() && activeDiaperId() === diaper.id) {
            <!-- Selected diaper with toggle -->
            <div class="w-full rounded-xl bg-gradient-to-br from-green-500 to-green-600 border-2 border-green-700 p-4 space-y-3 shadow-lg animate-[slideUp_0.5s_ease-out]" style="animation: slideUp 0.5s ease-out;">
              <button type="button" (click)="assignDiaperAndContinue(diaper.id)" class="w-full text-left">
                <div class="flex items-start gap-3">
                  <span class="text-xl">✓</span>
                  <div class="flex-1">
                    <div class="text-white font-bold text-sm">
                      {{ getDiaperLabel(diaper) }}
                    </div>
                    <div class="text-green-100 text-xs mt-1">
                      {{ 'landing.hasActiveDiaper' | translate:{ count: diaper.stockCount } }}
                    </div>
                  </div>
                </div>
              </button>

              <!-- Toggle for consume from stock -->
              <div class="flex items-center gap-3 p-3 bg-white/10 backdrop-blur-sm rounded-lg border border-white/20">
                <button type="button" (click)="consumeFromStock.set(!consumeFromStock())" [class]="consumeFromStock() 
                          ? 'w-12 h-6 bg-white rounded-full relative transition-all flex-shrink-0'
                          : 'w-12 h-6 bg-green-300 rounded-full relative transition-all flex-shrink-0'">
                  <span [class]="consumeFromStock() 
                            ? 'absolute top-0.5 right-0.5 w-5 h-5 bg-green-600 rounded-full transition-all shadow-sm'
                            : 'absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-all shadow-sm'">
                  </span>
                </button>
                <div class="flex-1">
                  <p class="text-xs font-bold text-white">{{ 'landing.decreaseFromStock' | translate }}</p>
                  <p class="text-[10px] text-green-100">{{ consumeFromStock() ? ('landing.willDecrease' | translate) : ('landing.wontAffect' | translate) }}</p>
                </div>
              </div>
            </div>
            }
            }

            <!-- Unselected diapers -->
            @for (diaper of availableDiapers(); track diaper.id) {
            @if (!(hasActiveDiaper() && activeDiaperId() === diaper.id)) {
            <!-- Unselected diaper -->
            <button type="button" (click)="assignDiaperAndContinue(diaper.id)"
              [ngClass]="isDarkMode ? 'bg-slate-600 border-slate-500 hover:border-green-500 hover:bg-slate-700' : 'bg-white border-slate-200 hover:border-green-400 hover:bg-green-50'"
              class="w-full px-4 py-3 text-left rounded-xl border-2 transition-all duration-200 animate-[slideDown_0.5s_ease-out]"
              style="animation: slideDown 0.5s ease-out;">
              <div class="flex items-start gap-3">
                <span [ngClass]="isDarkMode ? 'text-slate-500' : 'text-slate-400'" class="text-lg">○</span>
                <div class="flex-1">
                  <div [ngClass]="isDarkMode ? 'text-green-400' : 'text-green-700'" class="font-bold text-sm">
                    {{ getDiaperLabel(diaper) }}
                  </div>
                  <div [ngClass]="isDarkMode ? 'text-green-400/70' : 'text-green-600'" class="text-xs mt-1">
                    {{ 'landing.stockShort' | translate }} {{ diaper.stockCount }} {{ 'landing.diapersCount' | translate }}
                  </div>
                </div>
              </div>
            </button>
            }
            }
          </div>
          } @else {
          <div class="bg-slate-50 border-2 border-slate-200 rounded-xl p-4 text-center">
            <p class="text-sm text-slate-600">{{ 'landing.noDiaperBatches' | translate }}</p>
            <p class="text-xs text-slate-500 mt-1">{{ 'landing.createNewInSection' | translate }}</p>
          </div>
          }
        </div>
      </div>
    </app-modal-layout>
    }
  `,
  styles: []
})
export class QuickDiaperModalComponent {
  private diaperService = inject(DiaperService);
  private translate = inject(TranslateService);

  @Input() isOpen = false;
  @Input() childId: string | null = null;
  @Input() isDarkMode = false;
  
  @Output() close = new EventEmitter<void>();
  @Output() use = new EventEmitter<{
    childId: string;
    type: 'wet' | 'poop' | 'dry';
    notes: string;
    diaperIds: string[];
    consumeFromStock: boolean;
  }>();

  // State signals
  diaperType = signal<'wet' | 'poop' | 'dry'>('wet');
  diaperNote = signal('normal');
  consumeFromStock = signal(true);

  availableDiapers = computed(() => {
    if (!this.childId) return [];
    const diapers = this.diaperService.allDiapers();
    return diapers.filter(d => 
      (d.stockCount > 0 || (d.usedBy && d.usedBy.includes(this.childId!))) &&
      (!d.usedBy || !d.usedBy.includes(this.childId!) || d.stockCount > 0)
    );
  });

  hasActiveDiaper = computed(() => {
    if (!this.childId) return false;
    const active = this.diaperService.getActiveDiaperByChild(this.childId);
    return !!active?.();
  });

  activeDiaperId = computed(() => {
    if (!this.childId) return null;
    const active = this.diaperService.getActiveDiaperByChild(this.childId);
    return active?.()?.id ?? null;
  });

  onClose() {
    this.resetForm();
    this.close.emit();
  }

  onUse() {
    if (!this.childId) return;
    
    const activeDiaper = this.diaperService.getActiveDiaperByChild(this.childId);
    const diaperIds = activeDiaper?.() ? [activeDiaper()!.id] : [];

    this.use.emit({
      childId: this.childId,
      type: this.diaperType(),
      notes: this.diaperNote(),
      diaperIds,
      consumeFromStock: this.consumeFromStock()
    });

    this.resetForm();
  }

  onNoteInput(event: Event) {
    const value = ((event.target as HTMLInputElement).value || '').trim();
    this.diaperNote.set(value || 'normal');
  }

  assignDiaperAndContinue(diaperId: string) {
    if (!this.childId) return;
    
    const diaper = this.diaperService.allDiapers().find(d => d.id === diaperId);
    if (diaper && (!diaper.usedBy || !diaper.usedBy.includes(this.childId))) {
      this.diaperService.addChildToDiaper(diaperId, this.childId);
    }
    
    this.consumeFromStock.set(true);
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

  private resetForm() {
    this.diaperType.set('wet');
    this.diaperNote.set('normal');
    this.consumeFromStock.set(true);
  }
}
