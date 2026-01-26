import { Component, input, output, inject, DOCUMENT } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

export type ActivityType = 'feeding' | 'diaper' | 'sleep' | 'medicine';

export interface ActivityButtonConfig {
  type: ActivityType;
  icon: string;
  label: string;
  lastTime?: string;
  isOverdue?: boolean;
  isActive?: boolean;
  isDisabled?: boolean;
  isPro?: boolean;
  customValue?: string;
}

@Component({
  selector: 'app-activity-button',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  template: `
    <button
      (click)="onClick.emit()"
      [disabled]="config().isDisabled"
      [class]="getButtonClasses()"
      class="w-full rounded-xl p-2 border-2 shadow-sm hover:shadow-md flex flex-col h-16 sm:h-18 transition-all active:scale-95 justify-center items-center relative">
      
      <!-- Overdue indicator -->
      @if (config().isOverdue) {
        <div class="absolute -top-2 -right-2 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-white text-xs font-bold animate-pulse">!</div>
      }
      
      <div class="flex flex-col items-center gap-1 text-center">
        <!-- Icon -->
        <div [innerHTML]="getSafeIcon()" class="w-4 h-4 shrink-0"></div>
        
        <!-- Label -->
        <span [class]="getLabelClasses()">
          {{ config().label | translate }}
        </span>
      </div>
      
      <!-- Time / Value -->
      <div class="text-center">
        @if (config().customValue) {
          <p [class]="getValueClasses()">{{ config().customValue }}</p>
        } @else if (config().lastTime) {
          @if (config().lastTime === 'now') {
            <p [class]="getValueClasses()">{{ 'common.justNow' | translate }}</p>
          } @else {
            <p [class]="getValueClasses() + ' font-mono'">{{ config().lastTime }}</p>
          }
        } @else if (config().isPro && config().isDisabled) {
          <p class="text-[10px] font-bold text-slate-500">🔒</p>
        } @else if (config().isDisabled) {
          <p class="text-[10px] font-bold text-slate-400/60"></p>
        } @else {
          <p class="text-[10px] font-bold opacity-60">📍</p>
        }
      </div>
    </button>
  `,
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class ActivityButtonComponent {
  private document = inject(DOCUMENT);
  private sanitizer = inject(DomSanitizer);
  
  config = input.required<ActivityButtonConfig>();
  onClick = output<void>();
  
  get isDarkMode(): boolean {
    return this.document.documentElement.classList.contains('dark');
  }
  
  getButtonClasses(): string {
    const config = this.config();
    const baseClasses = 'disabled:opacity-50 disabled:cursor-not-allowed';
    
    // Disabled/Pro locked state
    if (config.isDisabled) {
      return `${baseClasses} bg-gradient-to-br from-slate-100 to-slate-200 border-slate-300 hover:from-slate-200 hover:to-slate-300 hover:border-slate-400`;
    }
    
    // Active sleep tracking
    if (config.type === 'sleep' && config.isActive) {
      return `${baseClasses} bg-gradient-to-br from-amber-200 to-orange-200 border-amber-400 hover:from-amber-300 hover:to-orange-300 hover:border-orange-400`;
    }
    
    // Medicine - overdue
    if (config.type === 'medicine' && config.isOverdue) {
      return `${baseClasses} bg-gradient-to-br from-red-100 to-rose-100 border-red-400 hover:from-red-200 hover:to-rose-200 hover:border-rose-400`;
    }
    
    // Medicine - pending
    if (config.type === 'medicine' && config.lastTime) {
      return `${baseClasses} bg-gradient-to-br from-purple-100 to-pink-100 border-purple-300 hover:from-purple-200 hover:to-pink-200 hover:border-purple-400`;
    }
    
    // Type-specific colors
    switch (config.type) {
      case 'feeding':
        return `${baseClasses} bg-gradient-to-br from-blue-50 to-indigo-100/50 hover:from-blue-100 hover:to-indigo-100 border-blue-200/50 hover:border-blue-300`;
      case 'diaper':
        return `${baseClasses} bg-gradient-to-br from-green-50 to-emerald-100/50 hover:from-green-100 hover:to-emerald-100 border-emerald-200/50 hover:border-emerald-300`;
      case 'sleep':
        return `${baseClasses} bg-gradient-to-br from-yellow-50 to-amber-100/50 border-yellow-200/50 hover:from-yellow-100 hover:to-amber-100 hover:border-yellow-300`;
      case 'medicine':
        return `${baseClasses} bg-gradient-to-br from-slate-100 to-slate-200 border-slate-300 hover:from-slate-200 hover:to-slate-300 hover:border-slate-400`;
      default:
        return baseClasses;
    }
  }
  
  getLabelClasses(): string {
    const config = this.config();
    const baseClasses = 'text-[9px] font-black uppercase tracking-wider leading-tight';
    
    if (config.isDisabled) {
      return `${baseClasses} text-slate-600`;
    }
    
    if (config.type === 'sleep' && config.isActive) {
      return `${baseClasses} text-orange-900`;
    }
    
    switch (config.type) {
      case 'feeding':
        return `${baseClasses} text-indigo-800`;
      case 'diaper':
        return `${baseClasses} text-emerald-800`;
      case 'sleep':
        return `${baseClasses} text-yellow-800`;
      case 'medicine':
        return config.lastTime || config.isOverdue
          ? `${baseClasses} text-purple-900`
          : `${baseClasses} text-slate-600`;
      default:
        return baseClasses;
    }
  }
  
  getValueClasses(): string {
    const config = this.config();
    const baseClasses = 'text-xs font-bold';
    
    if (config.type === 'sleep' && config.isActive) {
      return `${baseClasses} text-orange-900`;
    }
    
    switch (config.type) {
      case 'feeding':
        return `${baseClasses} text-indigo-900`;
      case 'diaper':
        return `${baseClasses} text-emerald-900`;
      case 'sleep':
        return `${baseClasses} text-yellow-900`;
      case 'medicine':
        return `${baseClasses} text-purple-900`;
      default:
        return baseClasses;
    }
  }
  
  getSafeIcon(): SafeHtml {
    const config = this.config();
    let colorClass = '';
    
    if (config.isDisabled) {
      colorClass = 'text-slate-500';
    } else if (config.type === 'sleep' && config.isActive) {
      colorClass = 'text-orange-700 animate-pulse';
    } else {
      switch (config.type) {
        case 'feeding':
          colorClass = 'text-indigo-700';
          break;
        case 'diaper':
          colorClass = 'text-emerald-700';
          break;
        case 'sleep':
          colorClass = 'text-yellow-700';
          break;
        case 'medicine':
          colorClass = config.lastTime || config.isOverdue ? 'text-purple-700' : 'text-slate-500';
          break;
      }
    }
    
    const svgWithClass = config.icon.replace('<svg', `<svg class="${colorClass}"`);
    return this.sanitizer.bypassSecurityTrustHtml(svgWithClass);
  }
}
