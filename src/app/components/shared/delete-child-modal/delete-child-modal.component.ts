import { Component, inject, input, output } from "@angular/core";
import { CommonModule } from "@angular/common";
import { TranslatePipe } from "@ngx-translate/core";
import { Child } from "../../../models/child.model";

@Component({
  selector: 'app-delete-child-modal',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  template: `
    <div class="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[10000] p-4">
      <div class="bg-white rounded-3xl shadow-2xl w-full max-w-md p-7 space-y-5 animate-in zoom-in duration-200"
        (click)="$event.stopPropagation()">
        <div class="flex items-start gap-3">
          <div class="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center text-2xl">🗑️</div>
          <div>
            <p class="text-xs font-black uppercase tracking-[0.14em] text-red-500">{{ 'landing.confirmDelete' | translate }}</p>
            <h3 class="text-xl font-black text-slate-900">{{ 'landing.deleteChildConfirm' | translate }}</h3>
            <p class="text-sm text-slate-600 mt-1">{{ 'landing.deleteChildMessage' | translate }}</p>
          </div>
        </div>

        <div class="rounded-2xl bg-slate-50 border border-slate-100 p-4 text-sm text-slate-700"
          *ngIf="childToDelete() as child">
          <div class="font-black text-slate-900 truncate">{{ child.name }}</div>
          <div class="text-xs text-slate-500">{{ 'landing.born' | translate }} {{ child.birthDate | date:'dd MMMM yyyy' }}</div>
        </div>

        <div class="flex gap-3 pt-2">
          <button (click)="handleCancel()"
            class="flex-1 py-3 rounded-xl font-black text-slate-700 bg-slate-100 hover:bg-slate-200 active:scale-95 transition">
            {{ 'common.cancel' | translate }}
          </button>
          <button (click)="handleConfirm()"
            class="flex-1 py-3 rounded-xl font-black text-white bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 shadow-lg active:scale-95 transition">
            {{ 'common.delete' | translate }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: []
})
export class DeleteChildModalComponent {
  childToDelete = input<Child | null>(null);
  cancel = output<void>();
  confirm = output<void>();

  handleCancel() {
    this.cancel.emit();
  }

  handleConfirm() {
    this.confirm.emit();
  }
}
