import { Component, Input, Output, EventEmitter, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-modal-footer',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="flex gap-3 pt-4">
      <button (click)="onClose()"
              [disabled]="isLoading"
              class="flex-1 py-3 bg-slate-200 hover:bg-slate-300 disabled:bg-slate-100 text-slate-700 rounded-xl font-black transition-all active:scale-95">
        {{ closeLabel }}
      </button>
      <button (click)="onSave()"
              [disabled]="isLoading || isSaveDisabled"
              [ngClass]="saveButtonClass"
              class="flex-1 py-3 text-white rounded-xl font-black shadow-lg transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed">
        {{ isLoading ? '⏳ ' : '💾 ' }}{{ saveLabel }}
      </button>
    </div>
  `,
  styles: []
})
export class ModalFooterComponent {
  private translate = inject(TranslateService);
  
  @Input() saveLabel = this.translate.instant('common.save');
  @Input() closeLabel = this.translate.instant('common.close');
  @Input() isLoading = false;
  @Input() isSaveDisabled = false;
  @Input() theme: 'blue' | 'orange' | 'green' | 'purple' | 'amber' | 'emerald' = 'blue';

  @Output() save = new EventEmitter<void>();
  @Output() close = new EventEmitter<void>();

  get saveButtonClass(): string {
    const themes: { [key: string]: string } = {
      blue: 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800',
      orange: 'bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-700 hover:to-amber-600',
      green: 'bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700',
      purple: 'bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700',
      amber: 'bg-gradient-to-r from-amber-600 to-yellow-500 hover:from-amber-700 hover:to-yellow-600',
      emerald: 'bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700'
    };
    return themes[this.theme] || themes['blue'];
  }

  onSave(): void {
    this.save.emit();
  }

  onClose(): void {
    this.close.emit();
  }
}