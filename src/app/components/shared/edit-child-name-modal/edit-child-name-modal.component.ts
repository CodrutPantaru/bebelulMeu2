import { Component, inject, input, output, signal, computed, DOCUMENT } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { TranslatePipe } from "@ngx-translate/core";
import { ModalLayoutComponent } from "../modal-layout/modal-layout.component";

@Component({
  selector: 'app-edit-child-name-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe, ModalLayoutComponent],
  template: `
    <app-modal-layout 
      [title]="'landing.modifyInfo' | translate" 
      icon="✏️" 
      theme="blue"
      [showFooter]="false" 
      [maxWidth]="'max-w-md'" 
      (close)="handleClose()">

      <div content class="space-y-4">
        <!-- Name Input -->
        <div>
          <label [ngClass]="isDarkMode() ? 'text-slate-300' : 'text-slate-700'" class="block text-sm font-black mb-2">
            {{ 'landing.name' | translate }} <span class="text-red-600">{{ 'landing.required' | translate }}</span>
          </label>
          <input type="text" [(ngModel)]="childName" [placeholder]="'landing.exampleNameAndrei' | translate"
            [ngClass]="isDarkMode() ? 'bg-slate-700 border-slate-600 text-slate-100 focus:ring-blue-400 focus:border-blue-400' : 'bg-white border-slate-300 text-slate-900 focus:ring-blue-500 focus:border-blue-500'"
            class="w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 font-semibold transition">
        </div>

        <!-- Birth Date Input -->
        <div>
          <label [ngClass]="isDarkMode() ? 'text-slate-300' : 'text-slate-700'" class="block text-sm font-black mb-2">
            {{ 'landing.birthDate' | translate }} <span class="text-red-600">{{ 'landing.required' | translate }}</span>
          </label>
          <input type="date" [(ngModel)]="childBirthDate"
            [ngClass]="isDarkMode() ? 'bg-slate-700 border-slate-600 text-slate-100 focus:ring-blue-400 focus:border-blue-400' : 'bg-white border-slate-300 text-slate-900 focus:ring-blue-500 focus:border-blue-500'"
            class="w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 font-semibold transition">
        </div>

        <!-- Vaccine Schedule Country Selection -->
        <div>
          <label [ngClass]="isDarkMode() ? 'text-slate-300' : 'text-slate-700'" class="block text-sm font-black mb-3">{{ 'landing.vaccineSchedule' | translate }}</label>
          <div class="grid grid-cols-3 gap-3">
            <button type="button" (click)="childCountry.set('ro')"
              [class]="'py-3 rounded-lg font-bold text-sm transition-all border-2 ' + 
                             (childCountry() === 'ro' ? 'bg-blue-500 text-white border-blue-500 shadow-lg' : (isDarkMode() ? 'bg-slate-700 text-slate-300 border-slate-600 hover:border-slate-500' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'))">
              🇷🇴 RO
            </button>
            <button type="button" (click)="childCountry.set('en')"
              [class]="'py-3 rounded-lg font-bold text-sm transition-all border-2 ' + 
                             (childCountry() === 'en' ? 'bg-blue-500 text-white border-blue-500 shadow-lg' : (isDarkMode() ? 'bg-slate-700 text-slate-300 border-slate-600 hover:border-slate-500' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'))">
              🇬🇧 UK
            </button>
            <button type="button" (click)="childCountry.set('it')"
              [class]="'py-3 rounded-lg font-bold text-sm transition-all border-2 ' + 
                             (childCountry() === 'it' ? 'bg-blue-500 text-white border-blue-500 shadow-lg' : (isDarkMode() ? 'bg-slate-700 text-slate-300 border-slate-600 hover:border-slate-500' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'))">
              🇮🇹 IT
            </button>
            <button type="button" (click)="childCountry.set('fr')"
              [class]="'py-2 rounded-xl font-bold text-xs transition-all border-2 ' + 
                             (childCountry() === 'fr' ? 'bg-blue-500 text-white border-blue-500 shadow-lg' : (isDarkMode() ? 'bg-slate-700 text-slate-300 border-slate-600 hover:border-slate-500' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'))">
              🇫🇷 FR
            </button>
            <button type="button" (click)="childCountry.set('es')"
              [class]="'py-2 rounded-xl font-bold text-xs transition-all border-2 ' + 
                             (childCountry() === 'es' ? 'bg-blue-500 text-white border-blue-500 shadow-lg' : (isDarkMode() ? 'bg-slate-700 text-slate-300 border-slate-600 hover:border-slate-500' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'))">
              🇪🇸 ES
            </button>
            <button type="button" (click)="childCountry.set('de')"
              [class]="'py-2 rounded-xl font-bold text-xs transition-all border-2 ' + 
                             (childCountry() === 'de' ? 'bg-blue-500 text-white border-blue-500 shadow-lg' : (isDarkMode() ? 'bg-slate-700 text-slate-300 border-slate-600 hover:border-slate-500' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'))">
              🇩🇪 DE
            </button>
            <button type="button" (click)="childCountry.set('nl')"
              [class]="'py-2 rounded-xl font-bold text-xs transition-all border-2 ' + 
                             (childCountry() === 'nl' ? 'bg-blue-500 text-white border-blue-500 shadow-lg' : (isDarkMode() ? 'bg-slate-700 text-slate-300 border-slate-600 hover:border-slate-500' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'))">
              🇳🇱 NL
            </button>
            <button type="button" (click)="childCountry.set('pl')"
              [class]="'py-2 rounded-xl font-bold text-xs transition-all border-2 ' + 
                             (childCountry() === 'pl' ? 'bg-blue-500 text-white border-blue-500 shadow-lg' : (isDarkMode() ? 'bg-slate-700 text-slate-300 border-slate-600 hover:border-slate-500' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'))">
              🇵🇱 PL
            </button>
            <button type="button" (click)="childCountry.set('pt')"
              [class]="'py-2 rounded-xl font-bold text-xs transition-all border-2 ' + 
                             (childCountry() === 'pt' ? 'bg-blue-500 text-white border-blue-500 shadow-lg' : (isDarkMode() ? 'bg-slate-700 text-slate-300 border-slate-600 hover:border-slate-500' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'))">
              🇵🇹 PT
            </button>
          </div>
        </div>

        <!-- Custom Footer with Delete Button -->
        <div [ngClass]="isDarkMode() ? 'border-slate-700' : 'border-slate-200'" class="flex flex-col gap-3 pt-4 border-t transition-colors">
          <div class="flex gap-3">
            <button (click)="handleClose()"
              [ngClass]="isDarkMode() ? 'bg-slate-700 text-slate-300 hover:bg-slate-600' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'"
              class="flex-1 py-3 rounded-xl font-black active:scale-95 transition">
              {{ 'common.cancel' | translate }}
            </button>
            <button (click)="handleSave()" [disabled]="!isFormValid()"
              class="flex-1 py-3 rounded-xl font-black text-white bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg active:scale-95 transition">
              {{ 'common.save' | translate }}
            </button>
          </div>
          <button (click)="handleOpenDeleteChild()"
            class="w-full py-3 rounded-xl font-black text-white bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 shadow-lg active:scale-95 transition">
            {{ 'landing.deleteChild' | translate }}
          </button>
        </div>
      </div>
    </app-modal-layout>
  `,
  styles: []
})
export class EditChildNameModalComponent {
  private document = inject(DOCUMENT);

  // Inputs
  childNameValue = input<string>('');
  childBirthDateValue = input<string>('');
  childCountryValue = input<string>('ro');

  // Outputs
  close = output<void>();
  save = output<{
    name: string;
    birthDate: string;
    country: string;
  }>();
  openDeleteChild = output<void>();

  // Internal state (signals for form)
  childName = signal<string>('');
  childBirthDate = signal<string>('');
  childCountry = signal<string>('ro');

  // Dark mode detection
  isDarkMode = computed(() => {
    const html = this.document.documentElement;
    return html && html.classList.contains('dark');
  });

  // Form validation
  isFormValid = computed(() => {
    return this.childName().trim().length > 0 && this.childBirthDate().length > 0;
  });

  handleClose() {
    this.close.emit();
  }

  handleSave() {
    if (this.isFormValid()) {
      this.save.emit({
        name: this.childName(),
        birthDate: this.childBirthDate(),
        country: this.childCountry()
      });
    }
  }

  handleOpenDeleteChild() {
    this.openDeleteChild.emit();
  }
}
