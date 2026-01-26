import { Component, input, output, inject, DOCUMENT } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';
import { Child } from '../../../models/child.model';

@Component({
  selector: 'app-child-avatar',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  template: `
    <div 
      class="flex-shrink-0 flex flex-col items-center gap-1.5 relative"
      [class.child-avatar-swap]="animate()">
      <button 
        (click)="onSelect.emit()"
        class="w-full flex flex-col items-center relative"
        [class.gap-2]="isSelected()"
        [class.gap-1.5]="!isSelected()">
        
        <!-- Avatar Circle -->
        <div [class]="getAvatarClasses()">
          {{ getInitial() }}
        </div>
        
        <!-- Sleeping Z animation -->
        @if (isSleeping()) {
          <div class="absolute pointer-events-none"
            [class.-top-2]="isSelected()"
            [class.-right-1]="isSelected()"
            [class.-top-1.5]="!isSelected()"
            [class.-right-0.5]="!isSelected()">
            <span class="text-indigo-400 font-bold sleep-z"
              [class.text-lg]="isSelected()"
              [class.text-sm]="!isSelected()">z</span>
          </div>
        }
        
        <!-- Name -->
        <span [class]="getNameClasses()">
          {{ child().name }}
        </span>
      </button>
      
      <!-- Sleep Toggle Button -->
      <button 
        (click)="onToggleSleep.emit($event)"
        [class]="getSleepButtonClasses()"
        [title]="'landing.childIsSleeping' | translate">
        <img 
          [src]="isSleeping() ? '/assets/svgIcons/sleeping-baby-header.svg' : '/assets/svgIcons/awake-baby-header.svg'" 
          [class]="isSleeping() ? (isSelected() ? 'w-5 h-5' : 'w-4 h-4') + ' brightness-0 invert' : (isSelected() ? 'w-5 h-5' : 'w-4 h-4')"
          alt="Sleep status" />
      </button>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }
    
    .sleep-z {
      animation: floatZ 2s ease-in-out infinite;
    }
    
    @keyframes floatZ {
      0%, 100% { transform: translateY(0) scale(1); opacity: 1; }
      50% { transform: translateY(-8px) scale(1.2); opacity: 0.6; }
    }
  `]
})
export class ChildAvatarComponent {
  private document = inject(DOCUMENT);
  
  child = input.required<Child>();
  isSelected = input<boolean>(false);
  isSleeping = input<boolean>(false);
  animate = input<boolean>(false);
  
  onSelect = output<void>();
  onToggleSleep = output<Event>();
  
  get isDarkMode(): boolean {
    return this.document.documentElement.classList.contains('dark');
  }
  
  getInitial(): string {
    return (this.child().name || '?')[0]?.toUpperCase();
  }
  
  getAvatarClasses(): string {
    const baseClasses = 'rounded-full flex items-center justify-center font-black shadow-lg transition-all';
    const sizeClasses = this.isSelected() 
      ? 'w-20 h-20 md:w-24 md:h-24 text-2xl md:text-3xl' 
      : 'w-12 h-12 md:w-14 md:h-14 text-base md:text-lg';
    
    const isMale = this.child().sex === 'male';
    
    if (this.isSelected()) {
      if (isMale) {
        return `${baseClasses} ${sizeClasses} ${
          this.isDarkMode 
            ? 'bg-gradient-to-br from-blue-700 to-blue-600 text-white ring-4 ring-blue-700' 
            : 'bg-gradient-to-br from-blue-500 to-blue-600 text-white ring-4 ring-blue-300'
        }`;
      } else {
        return `${baseClasses} ${sizeClasses} ${
          this.isDarkMode 
            ? 'bg-gradient-to-br from-pink-700 to-pink-600 text-white ring-4 ring-pink-700' 
            : 'bg-gradient-to-br from-pink-500 to-pink-600 text-white ring-4 ring-pink-300'
        }`;
      }
    } else {
      if (isMale) {
        return `${baseClasses} ${sizeClasses} shadow-md ${
          this.isDarkMode 
            ? 'bg-gradient-to-br from-blue-800 to-blue-900 text-blue-100 ring-2 ring-blue-700 hover:from-blue-700 hover:to-blue-800' 
            : 'bg-gradient-to-br from-blue-200 to-blue-300 text-blue-900 hover:from-blue-300 hover:to-blue-400'
        }`;
      } else {
        return `${baseClasses} ${sizeClasses} shadow-md ${
          this.isDarkMode 
            ? 'bg-gradient-to-br from-pink-800 to-pink-900 text-pink-100 ring-2 ring-pink-700 hover:from-pink-700 hover:to-pink-800' 
            : 'bg-gradient-to-br from-pink-200 to-pink-300 text-pink-900 hover:from-pink-300 hover:to-pink-400'
        }`;
      }
    }
  }
  
  getNameClasses(): string {
    const baseClasses = 'font-black truncate';
    const sizeClasses = this.isSelected() 
      ? 'text-xs md:text-sm max-w-28 md:max-w-32' 
      : 'text-[10px] md:text-xs max-w-16 md:max-w-20';
    
    const colorClasses = this.isDarkMode 
      ? (this.isSelected() ? 'text-slate-200' : 'text-slate-300')
      : (this.isSelected() ? 'text-slate-800' : 'text-slate-700');
    
    return `${baseClasses} ${sizeClasses} ${colorClasses}`;
  }
  
  getSleepButtonClasses(): string {
    const baseClasses = 'absolute rounded-full flex items-center justify-center transition-all';
    const positionClasses = this.isSelected()
      ? '-bottom-1 -right-1 w-8 h-8'
      : '-bottom-0.5 -right-0.5 w-6 h-6';
    
    if (this.isSleeping()) {
      return `${baseClasses} ${positionClasses} bg-gradient-to-br from-indigo-600 to-purple-600 shadow-lg ${
        this.isSelected() 
          ? 'ring-2 ring-indigo-300' 
          : 'ring-1.5 ring-indigo-300 shadow-md'
      }`;
    } else {
      return `${baseClasses} ${positionClasses} bg-gradient-to-br from-amber-400 to-orange-400 hover:ring-amber-300 ${
        this.isSelected() 
          ? 'ring-2 ring-amber-200 shadow-md' 
          : 'ring-1.5 ring-amber-200 shadow-sm'
      }`;
    }
  }
}
