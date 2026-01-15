import { Injectable, signal, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

@Injectable({
  providedIn: 'root'
})
export class I18nService {
  private translate = inject(TranslateService);
  currentLanguage = signal<string>('ro');
  availableLanguages = ['ro', 'en', 'it'];
  private initialized = false;
  
  private readonly LANGUAGE_KEY = 'app-language';

  constructor() {
    this.init();
  }

  init(): void {
    if (this.initialized) {
      return;
    }
    this.initialized = true;
    this.initializeLanguage();
  }

  private initializeLanguage(): void {
    // Get saved language or use browser language or default to Romanian
    const savedLanguage = localStorage.getItem(this.LANGUAGE_KEY)?.split('-')[0].toLowerCase();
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
    language = language.split('-')[0].toLowerCase();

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
    return this.translate.instant(`languages.${code}`);
  }
}
