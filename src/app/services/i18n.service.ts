import { Injectable, signal, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

@Injectable({
  providedIn: 'root'
})
export class I18nService {
  private translate = inject(TranslateService);
  private initialLanguage = (() => {
    try {
      const raw = localStorage.getItem('app-language');
      if (raw) {
        return raw.split('-')[0].toLowerCase();
      }
    } catch {
      // ignore storage errors
    }
    // Detect browser language on first visit
    const browserLang = navigator.language.split('-')[0].toLowerCase();
    const availableLanguages = ['ro', 'en', 'it', 'fr', 'es', 'de', 'nl', 'pl', 'pt'];
    return availableLanguages.includes(browserLang) ? browserLang : navigator.language.split('-')[0].toLowerCase();
  })();

  currentLanguage = signal<string>(this.initialLanguage);
  availableLanguages = ['ro', 'en', 'it', 'fr', 'es', 'de', 'nl', 'pl', 'pt'];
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
    // Get saved language or use browser language
    const savedLanguage = this.getSavedLanguage();
    let languageToUse = navigator.language.split('-')[0].toLowerCase();

    if (savedLanguage && this.availableLanguages.includes(savedLanguage)) {
      languageToUse = savedLanguage;
    } else {
      // Use browser language
      const browserLanguage = this.getBrowserLanguage();
      languageToUse = browserLanguage;
    }

    this.setLanguage(languageToUse);
  }

  private getBrowserLanguage(): string {
    return navigator.language.split('-')[0].toLowerCase();
  }

  private getSavedLanguage(): string | null {
    try {
      const raw = localStorage.getItem(this.LANGUAGE_KEY);
      return raw ? raw.split('-')[0].toLowerCase() : null;
    } catch {
      return navigator.language.split('-')[0].toLowerCase();
    }
  }

  setLanguage(language: string): void {
    language = language.split('-')[0].toLowerCase();

    if (!this.availableLanguages.includes(language)) {
      console.warn(`Language ${language} not available. Using 'ro'.`);
      language = 'ro';
    }

    this.translate.addLangs(this.availableLanguages);
    this.translate.setDefaultLang(language);
    this.translate.use(language);
    this.currentLanguage.set(language);
    try {
      localStorage.setItem(this.LANGUAGE_KEY, language);
    } catch {
      // ignore storage errors (Safari private mode, etc.)
    }

    // Update PWA manifest for the selected language
    this.updateManifest(language);
  }

  private updateManifest(language: string): void {
    try {
      const manifestLink = document.getElementById('manifest-link') as HTMLLinkElement;
      if (manifestLink) {
        // Use specific manifest for known languages; fallback to generic
        const knownManifests = new Set(['ro', 'en', 'it']);
        manifestLink.href = knownManifests.has(language) ? `manifest-${language}.webmanifest` : 'manifest.webmanifest';
        // Update page title (fallback to existing if not mapped)
        const titles: Record<string, string> = {
          ro: 'Mio Bebe - Monitorizare Dezvoltare Bebe',
          en: 'Mio Bebe - Baby Development Monitoring',
          it: 'Mio Bebe - Monitoraggio dello Sviluppo del Bambino',
          fr: 'Mio Bebe - Suivi du développement du bébé',
          es: 'Mio Bebe - Seguimiento del desarrollo del bebé',
          de: 'Mio Bebe - Überwachung der Kindesentwicklung',
          nl: 'Mio Bebe - Ontwikkelingsmonitoring voor baby’s',
          pl: 'Mio Bebe - Monitorowanie rozwoju dziecka',
          pt: 'Mio Bebe - Monitorização do desenvolvimento do bebé'
        };
        if (titles[language]) {
          document.title = titles[language];
        }
        document.documentElement.lang = language;
      }
    } catch (e) {
      // Silently ignore any errors updating manifest
      console.debug('Could not update PWA manifest:', e);
    }
  }

  getLanguage(): string {
    return this.currentLanguage();
  }

  getLocale(): string {
    const map: Record<string, string> = {
      ro: 'ro-RO',
      en: 'en-US',
      it: 'it-IT',
      fr: 'fr-FR',
      es: 'es-ES',
      de: 'de-DE',
      nl: 'nl-NL',
      pl: 'pl-PL',
      pt: 'pt-PT'
    };
    const lang = this.currentLanguage();
    return map[lang] || 'ro-RO';
  }

  getAvailableLanguages(): string[] {
    return this.availableLanguages;
  }

  getLanguageName(code: string): string {
    return this.translate.instant(`languages.${code}`);
  }
}
