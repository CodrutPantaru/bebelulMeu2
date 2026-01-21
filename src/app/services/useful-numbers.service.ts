import { Injectable, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import {
  UsefulNumber,
  DEFAULT_USEFUL_NUMBERS_RO,
  DEFAULT_USEFUL_NUMBERS_EN,
  DEFAULT_USEFUL_NUMBERS_IT,
  DEFAULT_USEFUL_NUMBERS_ES,
  DEFAULT_USEFUL_NUMBERS_PT,
  DEFAULT_USEFUL_NUMBERS_PL,
  DEFAULT_USEFUL_NUMBERS_DE,
  DEFAULT_USEFUL_NUMBERS_FR,
  DEFAULT_USEFUL_NUMBERS_NL
} from '../models/useful-number.model';

interface CountryNumbers {
  ro: UsefulNumber[];
  en: UsefulNumber[];
  it: UsefulNumber[];
  es: UsefulNumber[];
  pt: UsefulNumber[];
  pl: UsefulNumber[];
  de: UsefulNumber[];
  fr: UsefulNumber[];
  nl: UsefulNumber[];
}

@Injectable({
  providedIn: 'root'
})
export class UsefulNumbersService {
  private translate = inject(TranslateService);

  private defaultNumbers: CountryNumbers = {
    ro: DEFAULT_USEFUL_NUMBERS_RO,
    en: DEFAULT_USEFUL_NUMBERS_EN,
    it: DEFAULT_USEFUL_NUMBERS_IT,
    es: DEFAULT_USEFUL_NUMBERS_ES,
    pt: DEFAULT_USEFUL_NUMBERS_PT,
    pl: DEFAULT_USEFUL_NUMBERS_PL,
    de: DEFAULT_USEFUL_NUMBERS_DE,
    fr: DEFAULT_USEFUL_NUMBERS_FR,
    nl: DEFAULT_USEFUL_NUMBERS_NL
  };

  /**
   * Get default useful numbers for a specific language/country
   */
  getDefaultNumbersByLanguage(language: string): UsefulNumber[] {
    const lang = (language || 'en') as keyof CountryNumbers;
    return this.defaultNumbers[lang] || this.defaultNumbers.en;
  }

  /**
   * Get default numbers for current language
   */
  getDefaultNumbers(): UsefulNumber[] {
    const currentLang = this.translate.getCurrentLang() || 'en';
    return this.getDefaultNumbersByLanguage(currentLang);
  }

  /**
   * Update default numbers when language changes
   */
  getNumbersByLanguage(language: string): UsefulNumber[] {
    return this.getDefaultNumbersByLanguage(language);
  }
}
