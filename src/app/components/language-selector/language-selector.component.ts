import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CountryLanguageCode, CountryLanguageSelectorComponent } from '../country-language-selector/country-language-selector.component';
import { I18nService } from '../../services/i18n.service';

@Component({
  selector: 'app-language-selector',
  standalone: true,
  imports: [CommonModule, CountryLanguageSelectorComponent],
  template: `
    <div class="flex items-center gap-2">
      <app-country-language-selector
        [mode]="'language'"
        [value]="languageValue"
        [columns]="2"
        [compact]="true"
        [showFlags]="false"
        (valueChange)="onLanguageChange($event)">
      </app-country-language-selector>
    </div>
  `,
  styles: [`
    :host {
      display: inline-block;
    }
  `]
})
export class LanguageSelectorComponent {
  i18n = inject(I18nService);

  get languageValue(): CountryLanguageCode {
    const code = this.i18n.getLanguage();
    const available = this.i18n.getAvailableLanguages() as CountryLanguageCode[];
    return available.includes(code as CountryLanguageCode) ? (code as CountryLanguageCode) : 'ro';
  }

  onLanguageChange(language: CountryLanguageCode): void {
    this.i18n.setLanguage(language);
  }
}
