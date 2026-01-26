import { Component, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';
import { Child } from '../../../models/child.model';

export interface ChildCardActions {
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onToggleSleep: () => void;
}

@Component({
  selector: 'app-child-card',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  template: `
    <div
      (click)="onSelect.emit()"
      [class]="getCardClasses()"
      class="relative overflow-hidden transition-all duration-300 rounded-2xl p-6 cursor-pointer group">
      
      <!-- Background gradient -->
      <div [class]="getBackgroundGradient()" class="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity"></div>
      
      <!-- Content -->
      <div class="relative z-10">
        <!-- Header with avatar and actions -->
        <div class="flex items-start justify-between mb-4">
          <!-- Avatar -->
          <div [class]="getAvatarClasses()" class="w-16 h-16 rounded-full flex items-center justify-center text-2xl font-black transition-all">
            {{ getInitial() }}
          </div>
          
          <!-- Actions -->
          <div class="flex gap-2">
            @if (showSleepToggle()) {
              <button
                (click)="handleToggleSleep($event)"
                [class]="getSleepButtonClasses()"
                class="w-10 h-10 rounded-full flex items-center justify-center transition-all">
                <span class="text-lg">{{ isSleeping() ? '😴' : '🌙' }}</span>
              </button>
            }
            @if (isSelected()) {
              <button
                (click)="handleEdit($event)"
                class="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-800 flex items-center justify-center transition-all">
                <span class="text-lg">✏️</span>
              </button>
              <button
                (click)="handleDelete($event)"
                class="w-10 h-10 rounded-full bg-red-100 dark:bg-red-900 text-red-600 dark:text-red-300 hover:bg-red-200 dark:hover:bg-red-800 flex items-center justify-center transition-all">
                <span class="text-lg">🗑️</span>
              </button>
            }
          </div>
        </div>
        
        <!-- Name and age -->
        <h3 [class]="getNameClasses()" class="text-xl font-black mb-1 transition-colors">
          {{ child().name }}
        </h3>
        <p [class]="getAgeClasses()" class="text-sm mb-4 transition-colors">
          {{ age() }}
        </p>
        
        <!-- Stats grid -->
        @if (stats() && stats().length > 0) {
          <div class="grid grid-cols-2 gap-3">
            @for (stat of stats(); track stat.label) {
              <div class="bg-white/50 dark:bg-slate-800/50 rounded-lg p-3">
                <p class="text-xs text-slate-600 dark:text-slate-400 mb-1">{{ stat.label }}</p>
                <p class="text-sm font-bold text-slate-800 dark:text-slate-200">{{ stat.value }}</p>
              </div>
            }
          </div>
        }
        
        <!-- Sleeping indicator -->
        @if (isSleeping()) {
          <div class="mt-4 bg-indigo-100 dark:bg-indigo-900/50 border-2 border-indigo-300 dark:border-indigo-700 rounded-lg p-3 flex items-center gap-2">
            <span class="text-lg">😴</span>
            <div class="flex-1">
              <p class="text-xs font-bold text-indigo-800 dark:text-indigo-300">{{ 'landing.sleeping' | translate }}</p>
              @if (sleepDuration()) {
                <p class="text-xs text-indigo-600 dark:text-indigo-400">{{ sleepDuration() }}</p>
              }
            </div>
          </div>
        }
      </div>
      
      <!-- Selection indicator -->
      @if (isSelected()) {
        <div class="absolute top-4 right-4 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center shadow-lg">
          <span class="text-white text-sm">✓</span>
        </div>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class ChildCardComponent {
  child = input.required<Child>();
  isSelected = input<boolean>(false);
  isSleeping = input<boolean>(false);
  sleepDuration = input<string>();
  age = input.required<string>();
  stats = input<Array<{ label: string; value: string }>>([]);
  showSleepToggle = input<boolean>(true);
  
  onSelect = output<void>();
  onEdit = output<Event>();
  onDelete = output<Event>();
  onToggleSleep = output<Event>();

  getInitial = computed(() => {
    const name = this.child().name;
    return name ? name.charAt(0).toUpperCase() : '?';
  });

  getCardClasses(): string {
    const base = 'border-2 shadow-lg hover:shadow-xl';
    if (this.isSelected()) {
      return `${base} bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border-green-400 dark:border-green-600`;
    }
    return `${base} bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600`;
  }

  getBackgroundGradient(): string {
    if (this.child().sex === 'male') {
      return 'bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20';
    }
    return 'bg-gradient-to-br from-pink-50 to-purple-50 dark:from-pink-900/20 dark:to-purple-900/20';
  }

  getAvatarClasses(): string {
    const base = 'group-hover:scale-110';
    if (this.child().sex === 'male') {
      return `${base} bg-gradient-to-br from-blue-400 to-cyan-500 text-white`;
    }
    return `${base} bg-gradient-to-br from-pink-400 to-purple-500 text-white`;
  }

  getNameClasses(): string {
    return this.isSelected()
      ? 'text-slate-900 dark:text-white'
      : 'text-slate-800 dark:text-slate-200 group-hover:text-slate-900 dark:group-hover:text-white';
  }

  getAgeClasses(): string {
    return this.isSelected()
      ? 'text-slate-700 dark:text-slate-300'
      : 'text-slate-600 dark:text-slate-400';
  }

  getSleepButtonClasses(): string {
    return this.isSleeping()
      ? 'bg-indigo-500 text-white shadow-lg'
      : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 hover:bg-indigo-100 dark:hover:bg-indigo-900';
  }

  handleEdit(event: Event): void {
    event.stopPropagation();
    this.onEdit.emit(event);
  }

  handleDelete(event: Event): void {
    event.stopPropagation();
    this.onDelete.emit(event);
  }

  handleToggleSleep(event: Event): void {
    event.stopPropagation();
    this.onToggleSleep.emit(event);
  }
}
