import { Component, inject, input, output, signal, computed, DOCUMENT } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { TranslatePipe } from "@ngx-translate/core";
import { ModalLayoutComponent } from "../modal-layout/modal-layout.component";

@Component({
  selector: 'app-add-child-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe, ModalLayoutComponent],
  template: `
    <app-modal-layout 
      [title]="title()" 
      icon="👶" 
      theme="blue" 
      [showFooter]="true"
      [showSaveButton]="true" 
      [saveLabel]="'common.save' | translate" 
      [closeLabel]="'common.cancel' | translate" 
      [isSaveDisabled]="!isFormValid()"
      [maxWidth]="'max-w-md'"
      (close)="handleClose()"
      (save)="handleSave()">

      <div content class="space-y-5">
        <!-- Demo mode name input (shown only when isDemo is true) -->
        <div *ngIf="isDemo()">
          <label [ngClass]="isDarkMode() ? 'text-slate-400' : 'text-slate-500'" class="text-xs font-black uppercase tracking-widest block mb-2">
            {{ 'landing.childNameLabel' | translate }} <span class="text-red-600">*</span>
          </label>
          <input [(ngModel)]="babyName" type="text" [placeholder]="'landing.exampleNameMaria' | translate"
            [ngClass]="isDarkMode() ? 'bg-slate-700 border-slate-600 text-slate-100 placeholder:text-slate-400 focus:ring-blue-400 focus:border-blue-400' : 'bg-slate-50 border-slate-200 text-slate-700 placeholder:text-slate-400 focus:ring-blue-500 focus:border-blue-500'"
            class="w-full border-2 rounded-xl p-4 font-bold focus:ring-2 outline-none transition">
        </div>

        <!-- Demo Button (only show when no children exist) -->
        <div *ngIf="isDemo()" class="relative">
          <div class="absolute inset-0 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-xl blur-sm opacity-30"></div>
          <button type="button" (click)="handleInitializeDemo()"
            class="relative w-full py-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl font-black shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-3">
            <span class="text-xl">🎨</span>
            <span>{{ 'landing.loadDemoData' | translate }}</span>
          </button>
          <p class="text-xs text-center text-slate-500 mt-2 font-semibold">{{ 'landing.seeAppWithData' | translate }}</p>
        </div>

        <!-- Child Name Input -->
        <div>
          <label [ngClass]="isDarkMode() ? 'text-slate-400' : 'text-slate-500'" class="text-xs font-black uppercase tracking-widest block mb-2">
            {{ 'landing.childNameLabel' | translate }} <span class="text-red-600">*</span>
          </label>
          <input [(ngModel)]="babyName" type="text" [placeholder]="'landing.exampleNameLuca' | translate"
            [ngClass]="isDarkMode() ? 'bg-slate-700 border-slate-600 text-slate-100 focus:ring-blue-400 focus:border-blue-400' : 'bg-slate-50 border-slate-200 text-slate-700 focus:ring-blue-500 focus:border-blue-500'"
            class="w-full border-2 rounded-xl p-4 font-bold focus:ring-2 outline-none transition">
        </div>

        <!-- Sex Selection -->
        <div>
          <label [ngClass]="isDarkMode() ? 'text-slate-300' : 'text-slate-500'" class="text-xs font-black uppercase tracking-widest block mb-3">{{ 'landing.sexLabel' | translate }}</label>
          <div class="grid grid-cols-2 gap-3">
            <button type="button" (click)="babySex.set('male')"
              [class]="'py-4 rounded-xl font-bold text-sm transition-all border-2 ' + 
                             (babySex() === 'male' ? 'bg-blue-500 text-white border-blue-500 shadow-lg' : (isDarkMode() ? 'bg-slate-700 text-slate-300 border-slate-600 hover:border-slate-500' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'))">
              👦 {{ 'landing.boy' | translate }}
            </button>
            <button type="button" (click)="babySex.set('female')"
              [class]="'py-4 rounded-xl font-bold text-sm transition-all border-2 ' + 
                             (babySex() === 'female' ? 'bg-pink-500 text-white border-pink-500 shadow-lg' : (isDarkMode() ? 'bg-slate-700 text-slate-300 border-slate-600 hover:border-slate-500' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'))">
              👧 {{ 'landing.girl' | translate }}
            </button>
          </div>
        </div>

        <!-- Birth Date Input -->
        <div>
          <label [ngClass]="isDarkMode() ? 'text-slate-400' : 'text-slate-500'" class="text-xs font-black uppercase tracking-widest block mb-2">
            {{ 'landing.birthDateLabel' | translate }} <span class="text-red-600">*</span>
          </label>
          <input [(ngModel)]="birthDate" type="date" lang="ro"
            [ngClass]="isDarkMode() ? 'bg-slate-700 border-slate-600 text-slate-100 focus:ring-blue-400 focus:border-blue-400' : 'bg-slate-50 border-slate-200 text-slate-700 focus:ring-blue-500 focus:border-blue-500'"
            class="w-full border-2 rounded-xl p-4 font-bold focus:ring-2 outline-none transition">
        </div>

        <!-- Vaccine Schedule Country Selection -->
        <div>
          <label [ngClass]="isDarkMode() ? 'text-slate-300' : 'text-slate-500'" class="text-xs font-black uppercase tracking-widest block mb-3">{{ 'landing.vaccineSchedule' | translate }}</label>
          <div class="grid grid-cols-3 gap-3">
            <button type="button" (click)="babyCountry.set('ro')"
              [class]="'py-4 rounded-xl font-bold text-sm transition-all border-2 ' + 
                             (babyCountry() === 'ro' ? 'bg-blue-500 text-white border-blue-500 shadow-lg' : (isDarkMode() ? 'bg-slate-700 text-slate-300 border-slate-600 hover:border-slate-500' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'))">
              🇷🇴 RO
            </button>
            <button type="button" (click)="babyCountry.set('en')"
              [class]="'py-4 rounded-xl font-bold text-sm transition-all border-2 ' + 
                             (babyCountry() === 'en' ? 'bg-blue-500 text-white border-blue-500 shadow-lg' : (isDarkMode() ? 'bg-slate-700 text-slate-300 border-slate-600 hover:border-slate-500' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'))">
              🇬🇧 UK
            </button>
            <button type="button" (click)="babyCountry.set('it')"
              [class]="'py-4 rounded-xl font-bold text-sm transition-all border-2 ' + 
                             (babyCountry() === 'it' ? 'bg-blue-500 text-white border-blue-500 shadow-lg' : (isDarkMode() ? 'bg-slate-700 text-slate-300 border-slate-600 hover:border-slate-500' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'))">
              🇮🇹 IT
            </button>
            <button type="button" (click)="babyCountry.set('fr')"
              [class]="'py-4 rounded-xl font-bold text-sm transition-all border-2 ' + 
                             (babyCountry() === 'fr' ? 'bg-blue-500 text-white border-blue-500 shadow-lg' : (isDarkMode() ? 'bg-slate-700 text-slate-300 border-slate-600 hover:border-slate-500' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'))">
              🇫🇷 FR
            </button>
            <button type="button" (click)="babyCountry.set('es')"
              [class]="'py-4 rounded-xl font-bold text-sm transition-all border-2 ' + 
                             (babyCountry() === 'es' ? 'bg-blue-500 text-white border-blue-500 shadow-lg' : (isDarkMode() ? 'bg-slate-700 text-slate-300 border-slate-600 hover:border-slate-500' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'))">
              🇪🇸 ES
            </button>
            <button type="button" (click)="babyCountry.set('de')"
              [class]="'py-4 rounded-xl font-bold text-sm transition-all border-2 ' + 
                             (babyCountry() === 'de' ? 'bg-blue-500 text-white border-blue-500 shadow-lg' : (isDarkMode() ? 'bg-slate-700 text-slate-300 border-slate-600 hover:border-slate-500' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'))">
              🇩🇪 DE
            </button>
            <button type="button" (click)="babyCountry.set('nl')"
              [class]="'py-4 rounded-xl font-bold text-sm transition-all border-2 ' + 
                             (babyCountry() === 'nl' ? 'bg-blue-500 text-white border-blue-500 shadow-lg' : (isDarkMode() ? 'bg-slate-700 text-slate-300 border-slate-600 hover:border-slate-500' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'))">
              🇳🇱 NL
            </button>
            <button type="button" (click)="babyCountry.set('pl')"
              [class]="'py-4 rounded-xl font-bold text-sm transition-all border-2 ' + 
                             (babyCountry() === 'pl' ? 'bg-blue-500 text-white border-blue-500 shadow-lg' : (isDarkMode() ? 'bg-slate-700 text-slate-300 border-slate-600 hover:border-slate-500' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'))">
              🇵🇱 PL
            </button>
            <button type="button" (click)="babyCountry.set('pt')"
              [class]="'py-4 rounded-xl font-bold text-sm transition-all border-2 ' + 
                             (babyCountry() === 'pt' ? 'bg-blue-500 text-white border-blue-500 shadow-lg' : (isDarkMode() ? 'bg-slate-700 text-slate-300 border-slate-600 hover:border-slate-500' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'))">
              🇵🇹 PT
            </button>
          </div>
        </div>
      </div>
    </app-modal-layout>
  `,
  styles: []
})
export class AddChildModalComponent {
  private document = inject(DOCUMENT);

  // Inputs
  title = input<string>('');
  isDemo = input<boolean>(false);
  babyNameValue = input<string>('');
  babySexValue = input<'male' | 'female'>('male');
  birthDateValue = input<string>('');
  babyCountryValue = input<string>('ro');
  
  // Outputs
  close = output<void>();
  save = output<{
    babyName: string;
    babySex: 'male' | 'female';
    birthDate: string;
    babyCountry: string;
  }>();
  initializeDemo = output<void>();

  // Internal state (signals for form)
  babyName = signal<string>('');
  babySex = signal<'male' | 'female'>('male');
  birthDate = signal<string>('');
  babyCountry = signal<string>('ro');

  // Dark mode detection
  isDarkMode = computed(() => {
    const html = this.document.documentElement;
    return html && html.classList.contains('dark');
  });

  // Form validation
  isFormValid = computed(() => {
    return this.babyName().trim().length > 0 && this.birthDate().length > 0;
  });

  handleClose() {
    this.close.emit();
  }

  handleSave() {
    if (this.isFormValid()) {
      this.save.emit({
        babyName: this.babyName(),
        babySex: this.babySex(),
        birthDate: this.birthDate(),
        babyCountry: this.babyCountry()
      });
    }
  }

  handleInitializeDemo() {
    this.initializeDemo.emit();
  }
}
