import { Component, Input, Output, EventEmitter, TemplateRef, inject, DOCUMENT } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';

export interface HistoryListConfig {
  title: string;
  emptyIcon: string;
  emptyMessage: string;
  emptySubtitle: string;
}

/**
 * Componentă refolosibilă pentru liste de istoric
 * Acceptă o listă de items și un template personalizat pentru conținutul fiecărui item
 * 
 * Exemplu de utilizare:
 * <app-history-list
 *   [items]="sleepEntries()"
 *   [config]="{ title: 'Istoric recent', emptyIcon: '😴', emptyMessage: 'Nicio înregistrare', emptySubtitle: 'Apasă + pentru a adăuga' }"
 *   [itemTemplate]="sleepItemTemplate"
 *   (edit)="editSleep($event)"
 *   (delete)="confirmDelete($event)">
 * </app-history-list>
 * 
 * <ng-template #sleepItemTemplate let-item="item">
 *   <div>
 *     <p class="font-black">{{ item.startTime }} - {{ item.endTime }}</p>
 *     <p>{{ item.duration / 60 }} ore</p>
 *   </div>
 * </ng-template>
 */
@Component({
  selector: 'app-history-list',
  standalone: true,
  imports: [CommonModule, TranslateModule],
  template: `
    <section>
      <h3 [ngClass]="isDarkMode ? 'text-slate-100' : 'text-slate-800'" class="text-lg font-black px-2 mb-4">{{ config.title | translate }}</h3>
      
      @if (items.length > 0) {
        <div class="space-y-3">
          @for (item of items; track item.id) {
            <div [ngClass]="isDarkMode ? 'bg-slate-800 border-slate-700 hover:border-slate-600' : 'bg-white border-slate-100'" class="rounded-2xl p-5 shadow-lg border hover:shadow-xl transition-all group">
              <div class="flex justify-between items-start gap-4">
                <div class="flex-1">
                  <ng-container *ngTemplateOutlet="itemTemplate; context: { item }"></ng-container>
                </div>
                <div class="flex gap-2">
                  <button (click)="onEdit(item)" [ngClass]="isDarkMode ? 'bg-blue-900/40 text-blue-400 hover:bg-blue-900/60' : 'bg-blue-50 text-blue-600 hover:bg-blue-100'" class="p-2 rounded-lg transition-all" [title]="'common.edit' | translate">
                    ✏️
                  </button>
                  <button (click)="onDelete(item.id)" [ngClass]="isDarkMode ? 'bg-red-900/40 text-red-400 hover:bg-red-900/60' : 'bg-red-50 text-red-600 hover:bg-red-100'" class="p-2 rounded-lg transition-all" [title]="'common.delete' | translate">
                    🗑️
                  </button>
                </div>
              </div>
            </div>
          }
        </div>
      } @else {
        <div [ngClass]="isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white'" class="flex flex-col items-center justify-center py-16 text-center rounded-2xl p-8 border">
          <div [ngClass]="isDarkMode ? 'bg-gradient-to-br from-slate-700 to-slate-800' : 'bg-gradient-to-br from-slate-100 to-slate-200'" class="w-24 h-24 rounded-2xl flex items-center justify-center mb-4 shadow-lg">
            <span class="text-4xl">{{ config.emptyIcon }}</span>
          </div>
          <p [ngClass]="isDarkMode ? 'text-slate-200' : 'text-slate-600'" class="font-bold text-lg">{{ config.emptyMessage | translate }}</p>
          <p [ngClass]="isDarkMode ? 'text-slate-400' : 'text-slate-400'" class="text-sm mt-2">{{ config.emptySubtitle | translate }}</p>
        </div>
      }
    </section>
  `,
  styles: []
})
export class HistoryListComponent {
  private document = inject(DOCUMENT);

  get isDarkMode(): boolean {
    return this.document.documentElement.classList.contains('dark');
  }

  @Input() items: any[] = [];
  @Input() config!: HistoryListConfig;
  @Input() itemTemplate!: TemplateRef<any>;
  
  @Output() edit = new EventEmitter<any>();
  @Output() delete = new EventEmitter<string>();

  onEdit(item: any) {
    this.edit.emit(item);
  }

  onDelete(itemId: string) {
    this.delete.emit(itemId);
  }
}
