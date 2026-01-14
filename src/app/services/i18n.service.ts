import { Injectable, signal, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

@Injectable({
  providedIn: 'root'
})
export class I18nService {
  private translate = inject(TranslateService);
  currentLanguage = signal<string>('ro');
  availableLanguages = ['ro', 'en', 'it'];
  
  private readonly LANGUAGE_KEY = 'app-language';

  constructor() {
    this.initializeLanguage();
  }

  private initializeLanguage(): void {
    // Get saved language or use browser language or default to Romanian
    const savedLanguage = localStorage.getItem(this.LANGUAGE_KEY);
    let languageToUse = 'it'; // Default

    if (savedLanguage && this.availableLanguages.includes(savedLanguage)) {
      languageToUse = savedLanguage;
    } else {
      // Try to match browser language
      const browserLanguage = this.getBrowserLanguage();
      if (this.availableLanguages.includes(browserLanguage)) {
        languageToUse = browserLanguage;
      }
    }

    this.setLanguage(languageToUse);
  }

  private getBrowserLanguage(): string {
    const browserLang = navigator.language.split('-')[0].toLowerCase();
    return this.availableLanguages.includes(browserLang) ? browserLang : 'ro';
  }

  setLanguage(language: string): void {
    if (!this.availableLanguages.includes(language)) {
      console.warn(`Language ${language} not available. Using 'ro'.`);
      language = 'ro';
    }

    this.translate.setDefaultLang('ro');
    this.translate.use(language);
    this.currentLanguage.set(language);
    localStorage.setItem(this.LANGUAGE_KEY, language);
  }

  getLanguage(): string {
    return this.currentLanguage();
  }

  getAvailableLanguages(): string[] {
    return this.availableLanguages;
  }

  getLanguageName(code: string): string {
    const names: Record<string, string> = {
      'ro': 'Română',
      'en': 'English',
      'it': 'Italiano'
    };
    return names[code] || code;
  }
}
