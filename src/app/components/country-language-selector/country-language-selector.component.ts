import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { I18nService } from '../../services/i18n.service';

export type CountryLanguageCode = 'ro' | 'en' | 'it' | 'fr' | 'es' | 'de' | 'nl' | 'pl' | 'pt';
export type CountryLanguageSelectorMode = 'country' | 'language';

interface SelectorOption {
  code: CountryLanguageCode;
  label: string;
  flag: string;
}

@Component({
  selector: 'app-country-language-selector',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="grid gap-3" [ngClass]="gridColumnsClass">
      @for (option of displayedOptions; track option.code) {
        <button
          type="button"
          (click)="select(option.code)"
          [class]="buttonClass(option.code)">
          @if (shouldShowFlags) {
            {{ option.flag }}
          }
          {{ option.label }}
        </button>
      }
    </div>
  `
})
export class CountryLanguageSelectorComponent {
  private i18n = inject(I18nService);

  @Input() value: CountryLanguageCode = 'ro';
  @Input() isDarkMode = false;
  @Input() compact = false;
  @Input() mode: CountryLanguageSelectorMode = 'country';
  @Input() columns: 1 | 2 | 3 | 4 = 3;
  @Input() showFlags?: boolean;
  @Output() valueChange = new EventEmitter<CountryLanguageCode>();

  readonly options: SelectorOption[] = [
    { code: 'ro', label: 'RO', flag: '\uD83C\uDDF7\uD83C\uDDF4' },
    { code: 'en', label: 'UK', flag: '\uD83C\uDDEC\uD83C\uDDE7' },
    { code: 'it', label: 'IT', flag: '\uD83C\uDDEE\uD83C\uDDF9' },
    { code: 'fr', label: 'FR', flag: '\uD83C\uDDEB\uD83C\uDDF7' },
    { code: 'es', label: 'ES', flag: '\uD83C\uDDEA\uD83C\uDDF8' },
    { code: 'de', label: 'DE', flag: '\uD83C\uDDE9\uD83C\uDDEA' },
    { code: 'nl', label: 'NL', flag: '\uD83C\uDDF3\uD83C\uDDF1' },
    { code: 'pl', label: 'PL', flag: '\uD83C\uDDF5\uD83C\uDDF1' },
    { code: 'pt', label: 'PT', flag: '\uD83C\uDDF5\uD83C\uDDF9' }
  ];

  get displayedOptions(): SelectorOption[] {
    if (this.mode === 'country') {
      return this.options;
    }

    return this.i18n.getAvailableLanguages()
      .filter((code): code is CountryLanguageCode => this.options.some(o => o.code === code))
      .map((code) => {
        const option = this.options.find(o => o.code === code)!;
        return {
          ...option,
          label: this.i18n.getLanguageName(code)
        };
      });
  }

  get shouldShowFlags(): boolean {
    return this.showFlags ?? this.mode === 'country';
  }

  get gridColumnsClass(): string {
    const classMap: Record<1 | 2 | 3 | 4, string> = {
      1: 'grid-cols-1',
      2: 'grid-cols-2',
      3: 'grid-cols-3',
      4: 'grid-cols-4'
    };
    return classMap[this.columns];
  }

  select(code: CountryLanguageCode): void {
    this.valueChange.emit(code);
  }

  buttonClass(code: CountryLanguageCode): string {
    const sizeClass = this.compact ? 'py-2 rounded-xl text-xs' : 'py-4 rounded-xl text-sm';
    const active = 'bg-blue-500 text-white border-blue-500 shadow-lg';
    const inactive = this.isDarkMode
      ? 'bg-slate-700 text-slate-300 border-slate-600 hover:border-slate-500'
      : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300';

    return `${sizeClass} font-bold transition-all border-2 ${this.value === code ? active : inactive}`;
  }
}
