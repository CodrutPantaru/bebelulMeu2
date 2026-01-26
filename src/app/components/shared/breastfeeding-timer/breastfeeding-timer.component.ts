import { Component, inject, input, output, signal, computed, DOCUMENT } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { RouterModule } from "@angular/router";
import { TranslatePipe } from "@ngx-translate/core";

@Component({
  selector: 'app-breastfeeding-timer',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TranslatePipe],
  template: `
    <div>
      @if (!isActive()) {
      <!-- Inactive State - Compact -->
      <div class="space-y-3 text-center">
        <p [ngClass]="isDarkMode() ? 'text-blue-400' : 'text-blue-700'" class="text-sm font-bold">{{ 'landing.breastfeedingTimer' | translate }}</p>

        <!-- Breast Side Selector -->
        <div class="flex gap-2 justify-center">
          <button (click)="breastSide.set('left')"
            [class]="breastSide() === 'left' ? 'px-2 md:px-4 py-2 bg-pink-500 text-white rounded-lg font-bold text-xs md:text-sm' : (isDarkMode() ? 'px-2 md:px-4 py-2 bg-slate-700 text-slate-300 border-2 border-slate-600 rounded-lg font-bold text-xs md:text-sm' : 'px-2 md:px-4 py-2 bg-white text-gray-700 border-2 border-gray-200 rounded-lg font-bold text-xs md:text-sm')">
            {{ 'landing.leftBreast' | translate }}
          </button>
          <button (click)="breastSide.set('right')"
            [class]="breastSide() === 'right' ? 'px-2 md:px-4 py-2 bg-pink-500 text-white rounded-lg font-bold text-xs md:text-sm' : (isDarkMode() ? 'px-2 md:px-4 py-2 bg-slate-700 text-slate-300 border-2 border-slate-600 rounded-lg font-bold text-xs md:text-sm' : 'px-2 md:px-4 py-2 bg-white text-gray-700 border-2 border-gray-200 rounded-lg font-bold text-xs md:text-sm')">
            {{ 'landing.rightBreast' | translate }}
          </button>
        </div>

        <button (click)="handleStart()"
          [ngClass]="isDarkMode() ? 'bg-blue-700 hover:bg-blue-600' : 'bg-blue-500 hover:bg-blue-600'"
          class="w-full px-4 py-3 text-white rounded-lg font-bold text-sm transition-all active:scale-95">
          {{ 'landing.startBreastfeeding' | translate }}
        </button>

        <!-- Link to Settings -->
        <div [ngClass]="isDarkMode() ? 'text-slate-400' : 'text-slate-600'" class="flex items-center justify-center gap-2 text-xs">
          <span>⚙️</span>
          <a routerLink="/config" [ngClass]="isDarkMode() ? 'hover:text-slate-300' : 'hover:text-slate-800'" class="font-bold">{{ 'landing.configureBreastflow' | translate }}</a>
        </div>
      </div>
      } @else {
      <!-- Active State - Compact Timer -->
      <div class="space-y-3">
        <!-- Timer Display -->
        <div class="text-center">
          <div [ngClass]="isDarkMode() ? 'text-blue-400' : 'text-blue-600'" class="text-5xl font-black tabular-nums">
            {{ currentDuration() }}
          </div>
          <p [ngClass]="isDarkMode() ? 'text-slate-400' : 'text-slate-600'" class="text-xs mt-1">{{ 'landing.currentBreast' | translate }} <span class="font-bold text-pink-600">{{ breastSide() ===
              'left' ? ('landing.leftBreast' | translate) : ('landing.rightBreast' | translate) }}</span></p>
        </div>

        <!-- Quick Duration Summary -->
        <div [ngClass]="isDarkMode() ? 'bg-slate-700' : 'bg-white'" class="rounded-lg p-3 text-xs space-y-1 text-center">
          <div [ngClass]="isDarkMode() ? 'text-slate-300' : 'text-slate-700'" class="flex justify-between items-center text-sm font-bold">
            <span>{{ 'landing.leftBreast' | translate }}</span>
            <span class="font-mono">{{ Math.floor(leftBreastDuration() / 60) }}:{{ (leftBreastDuration() %
              60).toString().padStart(2, '0') }}</span>
          </div>
          <div [ngClass]="isDarkMode() ? 'text-slate-300' : 'text-slate-700'" class="flex justify-between items-center text-sm font-bold">
            <span>{{ 'landing.rightBreast' | translate }}</span>
            <span class="font-mono">{{ Math.floor(rightBreastDuration() / 60) }}:{{ (rightBreastDuration() %
              60).toString().padStart(2, '0') }}</span>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="grid grid-cols-2 gap-2">
          <button (click)="handleSwitch()"
            [ngClass]="isDarkMode() ? 'bg-purple-700 hover:bg-purple-600' : 'bg-purple-500 hover:bg-purple-600'"
            class="px-3 py-2 text-white rounded-lg font-bold text-sm transition-all active:scale-95">
            {{ 'landing.switch' | translate }}
          </button>

          <button (click)="handleStop()"
            [ngClass]="isDarkMode() ? 'bg-red-700 hover:bg-red-600' : 'bg-red-500 hover:bg-red-600'"
            class="px-3 py-2 text-white rounded-lg font-bold text-sm transition-all active:scale-95">
            ⏹️ {{ 'landing.stop' | translate }}
          </button>
        </div>
      </div>
      }

      <p [ngClass]="isDarkMode() ? 'text-slate-400' : 'text-slate-500'" class="text-xs italic text-center mt-2">{{ 'landing.orientativeVolume' | translate: { volume: breastmilkVolume() } }}</p>
    </div>
  `,
  styles: []
})
export class BreastfeedingTimerComponent {
  private document = inject(DOCUMENT);

  // Inputs
  isActive = input<boolean>(false);
  currentDuration = input<string>('00:00');
  leftBreastDuration = input<number>(0);
  rightBreastDuration = input<number>(0);
  breastmilkVolume = input<number>(0);

  // Outputs
  start = output<void>();
  stop = output<void>();
  switchSide = output<void>();

  // Internal state
  breastSide = signal<'left' | 'right'>('left');

  // Dark mode detection
  isDarkMode = computed(() => {
    const html = this.document.documentElement;
    return html && html.classList.contains('dark');
  });

  Math = Math; // Make Math available in template

  handleStart() {
    this.breastSide.set('left');
    this.start.emit();
  }

  handleStop() {
    this.stop.emit();
  }

  handleSwitch() {
    this.switchSide.emit();
  }
}
