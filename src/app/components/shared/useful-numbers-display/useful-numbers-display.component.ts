import { Component, inject, input, output, signal, computed, DOCUMENT } from "@angular/core";
import { CommonModule } from "@angular/common";
import { TranslatePipe } from "@ngx-translate/core";
import { UsefulNumber } from "../../../models/useful-number.model";

@Component({
  selector: 'app-useful-numbers-display',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  template: `
    <div 
      [ngClass]="isDarkMode() ? 'bg-black/60' : 'bg-black/50'"
      class="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-[10000] p-4 overflow-y-auto">
      <div 
        [ngClass]="isDarkMode() ? 'bg-slate-900 shadow-black/60' : 'bg-white shadow-2xl'"
        class="rounded-3xl w-full max-w-md p-7 space-y-5 animate-in zoom-in duration-200 my-auto"
        (click)="$event.stopPropagation()">
        <div class="flex items-start gap-3 justify-between">
          <div class="flex items-start gap-3 flex-1">
            <div
              [ngClass]="isDarkMode() ? 'bg-blue-900/40 text-blue-400' : 'bg-blue-100 text-blue-600'"
              class="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0">
              📞
            </div>
            <div>
              <p [ngClass]="isDarkMode() ? 'text-blue-400' : 'text-blue-500'" class="text-xs font-black uppercase tracking-[0.14em]">{{ 'landing.emergencyNumbers' | translate }}</p>
              <h3 [ngClass]="isDarkMode() ? 'text-slate-100' : 'text-slate-900'" class="text-xl font-black">{{ 'landing.usefulNumbers' | translate }}</h3>
            </div>
          </div>
          <button type="button" (click)="handleEdit()" class="text-2xl hover:scale-110 transition"
            [title]="'common.edit' | translate">
            ✏️
          </button>
        </div>

        <div class="space-y-2 max-h-96 overflow-y-auto">
          @for (num of numbers(); track num.id) {
          <a [href]="'tel:' + num.number.replace(/-/g, '')"
            [ngClass]="isDarkMode() ? 'hover:shadow-lg' : 'hover:shadow-lg'"
            class="block p-4 rounded-2xl bg-gradient-to-br border border-opacity-60 transition"
            [class]="getColorClasses(num.colorClass) + (isDarkMode() ? ' dark-number-card' : '')">
            <p class="text-xs font-bold uppercase tracking-wide mb-1"
              [ngClass]="'text-' + getColorText(num.colorClass)">
              {{ num.title }}
              @if (num.isCustom) {
              <span [ngClass]="isDarkMode() ? 'bg-slate-900/60 text-slate-100' : 'bg-slate-200 text-slate-700'" class="text-[10px] font-black px-1.5 py-0.5 rounded ml-1">CUSTOM</span>
              }
            </p>
            <p class="text-lg font-black"
              [ngClass]="'text-' + getColorValue(num.colorClass)">
              {{ num.number }}
            </p>
          </a>
          }
        </div>

        <button (click)="handleClose()"
          [ngClass]="isDarkMode() ? 'bg-slate-800 hover:bg-slate-700 text-slate-200' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'"
          class="w-full py-3 rounded-xl font-black active:scale-95 transition">
          {{ 'common.close' | translate }}
        </button>
      </div>
    </div>
  `,
  styles: []
})
export class UsefulNumbersDisplayComponent {
  private document = inject(DOCUMENT);

  numbers = input<UsefulNumber[]>([]);
  close = output<void>();
  edit = output<void>();

  isDarkMode = computed(() => {
    const html = this.document.documentElement;
    return html && html.classList.contains('dark');
  });

  getColorClasses(colorClass: string): string {
    const colors: { [key: string]: string } = {
      red: 'from-red-100 to-red-200 dark:from-red-900/30 dark:to-red-800/30',
      purple: 'from-purple-100 to-purple-200 dark:from-purple-900/30 dark:to-purple-800/30',
      blue: 'from-blue-100 to-blue-200 dark:from-blue-900/30 dark:to-blue-800/30',
      amber: 'from-amber-100 to-amber-200 dark:from-amber-900/30 dark:to-amber-800/30',
      green: 'from-green-100 to-green-200 dark:from-green-900/30 dark:to-green-800/30',
      pink: 'from-pink-100 to-pink-200 dark:from-pink-900/30 dark:to-pink-800/30'
    };
    return colors[colorClass] || colors["blue"];
  }

  getColorText(colorClass: string): string {
    if (this.isDarkMode()) {
      const darkColors: { [key: string]: string } = {
        red: 'red-300',
        purple: 'purple-300',
        blue: 'blue-300',
        amber: 'amber-300',
        green: 'green-300',
        pink: 'pink-300'
      };
      return darkColors[colorClass] || 'blue-300';
    } else {
      const lightColors: { [key: string]: string } = {
        red: 'red-600',
        purple: 'purple-600',
        blue: 'blue-600',
        amber: 'amber-600',
        green: 'green-600',
        pink: 'pink-600'
      };
      return lightColors[colorClass] || 'blue-600';
    }
  }

  getColorValue(colorClass: string): string {
    if (this.isDarkMode()) {
      const darkColors: { [key: string]: string } = {
        red: 'red-100',
        purple: 'purple-100',
        blue: 'blue-100',
        amber: 'amber-100',
        green: 'green-100',
        pink: 'pink-100'
      };
      return darkColors[colorClass] || 'blue-100';
    } else {
      const lightColors: { [key: string]: string } = {
        red: 'red-700',
        purple: 'purple-700',
        blue: 'blue-700',
        amber: 'amber-700',
        green: 'green-700',
        pink: 'pink-700'
      };
      return lightColors[colorClass] || 'blue-700';
    }
  }

  handleClose() {
    this.close.emit();
  }

  handleEdit() {
    this.edit.emit();
  }
}
