import { Component, input, output, inject, DOCUMENT } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';
import { Child } from '../../../models/child.model';

export interface DiversificationStatus {
  readiness: 'started' | 'ready' | 'too-young';
  message?: string;
}

@Component({
  selector: 'app-child-info-card',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  template: `
    <div
      class="rounded-2xl p-3 sm:p-4 border-2 shadow-md transition-all"
      [ngClass]="getCardClasses()">
      <div class="flex items-start justify-between gap-2 sm:gap-3">
        <div class="flex-1 min-w-0 space-y-1.5 sm:space-y-2">
          <!-- Name and Age -->
          <div class="flex items-center gap-1.5 sm:gap-2">
            <h3 [ngClass]="getNameClasses()" class="text-sm sm:text-base md:text-lg font-black truncate">
              {{ child().name }}
            </h3>
            <div [ngClass]="getAgeBadgeClasses()" class="flex items-center gap-0.5 px-2 py-1 rounded-full shrink-0 border">
              <span class="text-xs sm:text-sm">🎂</span>
              <span [ngClass]="getAgeTextClasses()" class="text-xs sm:text-sm font-bold">
                {{ age() }}
              </span>
            </div>
          </div>
          
          <!-- Diversification Status -->
          <div class="flex items-start gap-1 sm:gap-1.5">
            <span [ngClass]="getLabelClasses()" class="text-[10px] sm:text-xs font-bold shrink-0">🍎</span>
            <div class="flex flex-col sm:flex-row sm:items-center sm:gap-1">
              <span [ngClass]="getLabelClasses()" class="text-[10px] sm:text-xs font-bold">
                {{ 'landing.diversificationLabel' | translate }}:
              </span>
              @switch (diversificationStatus().readiness) {
                @case ('started') {
                  <span [ngClass]="getDiversificationStartedClasses()" class="text-[10px] sm:text-xs font-semibold">
                    ✅ {{ 'landing.diversificationStarted' | translate }}
                  </span>
                }
                @case ('ready') {
                  <span [ngClass]="getDiversificationReadyClasses()" class="text-[10px] sm:text-xs font-semibold">
                    {{ (child().sex === 'male' ? 'common.ready_male' : 'common.ready_female') | translate }}
                  </span>
                }
                @default {
                  <span [ngClass]="getDiversificationTooYoungClasses()" class="text-[10px] sm:text-xs font-semibold">
                    {{ (child().sex === 'male' ? 'common.tooYoung_male' : 'common.tooYoung_female') | translate }}
                  </span>
                }
              }
            </div>
          </div>
          
          <!-- Weight & Height -->
          <div class="grid grid-cols-2 gap-2">
            <div class="flex items-center gap-1">
              <img src="/assets/svgIcons/weight.svg" alt="Weight" 
                class="w-3.5 h-3.5 weight-icon" 
                [ngClass]="isDarkMode ? 'weight-icon-dark' : ''" />
              <span [ngClass]="getValueClasses()" class="text-[10px] sm:text-xs font-semibold">
                {{ weight() }}
              </span>
            </div>
            
            <div class="flex items-center gap-1">
              <span [ngClass]="getLabelClasses()" class="text-[10px] sm:text-xs font-bold">📏</span>
              <span [ngClass]="getValueClasses()" class="text-[10px] sm:text-xs font-semibold">
                {{ height() }}
              </span>
            </div>
          </div>
        </div>
        
        <!-- Edit Button -->
        <button
          type="button"
          (click)="onEdit.emit()"
          [class]="getEditButtonClasses()"
          [title]="'landing.editProfile' | translate">
          ✏️
        </button>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class ChildInfoCardComponent {
  private document = inject(DOCUMENT);
  
  child = input.required<Child>();
  age = input.required<string>();
  diversificationStatus = input.required<DiversificationStatus>();
  weight = input.required<string>();
  height = input.required<string>();
  animate = input<boolean>(false);
  
  onEdit = output<void>();
  
  get isDarkMode(): boolean {
    return this.document.documentElement.classList.contains('dark');
  }
  
  getCardClasses(): string {
    if (this.isDarkMode) {
      return 'bg-gradient-to-br from-slate-950 via-slate-900 to-slate-900 border-slate-700 shadow-black/30 text-slate-100';
    }
    
    const isMale = this.child().sex === 'male';
    return isMale
      ? 'bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200 text-slate-900'
      : 'bg-gradient-to-br from-pink-50 to-pink-100 border-pink-200 text-slate-900';
  }
  
  getNameClasses(): string {
    return this.isDarkMode ? 'text-slate-100' : 'text-slate-900';
  }
  
  getAgeBadgeClasses(): string {
    return this.isDarkMode
      ? 'bg-amber-900/40 border-amber-700 text-amber-200'
      : 'bg-gradient-to-br from-amber-100 to-orange-100 border-amber-200 text-amber-900';
  }
  
  getAgeTextClasses(): string {
    return this.isDarkMode ? 'text-amber-200' : 'text-amber-900';
  }
  
  getLabelClasses(): string {
    return this.isDarkMode ? 'text-slate-300' : 'text-slate-600';
  }
  
  getValueClasses(): string {
    return this.isDarkMode ? 'text-slate-200' : 'text-slate-700';
  }
  
  getDiversificationStartedClasses(): string {
    return this.isDarkMode ? 'text-emerald-300' : 'text-green-700';
  }
  
  getDiversificationReadyClasses(): string {
    return this.isDarkMode ? 'text-emerald-300' : 'text-green-600';
  }
  
  getDiversificationTooYoungClasses(): string {
    return this.isDarkMode ? 'text-slate-400' : 'text-slate-500';
  }
  
  getEditButtonClasses(): string {
    const baseClasses = 'w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-all shadow-md hover:shadow-lg font-black text-base sm:text-lg shrink-0';
    const isMale = this.child().sex === 'male';
    
    if (isMale) {
      return `${baseClasses} ${
        this.isDarkMode
          ? 'bg-gradient-to-br from-blue-700 to-blue-600 text-white hover:from-blue-600 hover:to-blue-500'
          : 'bg-gradient-to-br from-blue-500 to-blue-600 text-white hover:from-blue-600 hover:to-blue-700'
      }`;
    } else {
      return `${baseClasses} ${
        this.isDarkMode
          ? 'bg-gradient-to-br from-pink-700 to-pink-600 text-white hover:from-pink-600 hover:to-pink-500'
          : 'bg-gradient-to-br from-pink-500 to-pink-600 text-white hover:from-pink-600 hover:to-pink-700'
      }`;
    }
  }
}
