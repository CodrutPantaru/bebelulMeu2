import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { I18nService } from '../../services/i18n.service';

@Component({
  selector: 'app-language-selector',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="flex items-center gap-2">
      <select 
        [value]="i18n.getLanguage()" 
        (change)="onLanguageChange($event)"
        class="px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:border-slate-300 cursor-pointer">
        <option *ngFor="let lang of i18n.getAvailableLanguages()" [value]="lang">
          {{ i18n.getLanguageName(lang) }}
        </option>
      </select>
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

  onLanguageChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.i18n.setLanguage(target.value);
  }
}
