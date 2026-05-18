import { Injectable, signal, inject } from '@angular/core';
import { TranslateService, TranslationObject } from '@ngx-translate/core';
import { PlatformConfigService } from './platform-config.service';
import { CloudflareCountryService } from './cloudflare-country.service';
import { BrandTextService } from './brand-text.service';

@Injectable({
  providedIn: 'root',
})
export class I18nService {
  private translate = inject(TranslateService);
  private platformConfig = inject(PlatformConfigService);
  private cloudflareCountry = inject(CloudflareCountryService);
  private brandText = inject(BrandTextService);

  private initialLanguage = (() => {
    // Force Romanian for search engine bots (especially for AdSense verification)
    const isBot = /bot|google|adsbot|mediapartners|bing|slurp|duckduckgo/i.test(
      navigator.userAgent
    );
    if (isBot) {
      return 'ro';
    }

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
    return availableLanguages.includes(browserLang)
      ? browserLang
      : navigator.language.split('-')[0].toLowerCase();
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
    // Force Romanian for search engine bots
    const isBot = /bot|google|adsbot|mediapartners|bing|slurp|duckduckgo/i.test(
      navigator.userAgent
    );
    if (isBot) {
      this.setLanguage('ro');
      return;
    }

    // Get saved language or use default based on Cloudflare country
    const savedLanguage = this.getSavedLanguage();
    let languageToUse = navigator.language.split('-')[0].toLowerCase();

    if (savedLanguage && this.availableLanguages.includes(savedLanguage)) {
      // User has already selected a language - respect that choice
      languageToUse = savedLanguage;
    } else {
      // First time user - get language from Cloudflare country if available
      const country = this.cloudflareCountry.getGeoInfo().country;
      if (country) {
        const countryDefaultLanguage = this.cloudflareCountry.getDefaultLanguageForCountry(country);
        if (this.availableLanguages.includes(countryDefaultLanguage)) {
          languageToUse = countryDefaultLanguage;
        }
      } else {
        // Use browser language
        const browserLanguage = this.getBrowserLanguage();
        languageToUse = browserLanguage;
      }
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
      language = 'ro';
    }

    this.translate.addLangs(this.availableLanguages);
    this.translate.setDefaultLang(language);
    this.translate.use(language).subscribe((translations) => {
      this.translate.setTranslation(
        language,
        this.brandText.transform(translations) as TranslationObject,
        true
      );
    });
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
        manifestLink.href = knownManifests.has(language)
          ? `manifest-${language}.webmanifest`
          : 'manifest.webmanifest';

        // Update page title with localized + platform-aware titles
        const isAdSupported = this.platformConfig.isAdSupportedPlatform;
        const titles: Record<string, Record<string, string>> = {
          ro: {
            ads: 'Mio Bebe - Monitorizare dezvoltare bebe',
            premium: 'Bebelul Meu - Monitorizare dezvoltare copil',
          },
          en: {
            ads: 'Mio Bebe - Baby development monitoring',
            premium: 'Bebelul Meu - Child development monitoring',
          },
          it: {
            ads: 'Mio Bebe - Monitoraggio dello sviluppo del bambino',
            premium: 'Bebelul Meu - Monitoraggio dello sviluppo del bambino',
          },
          fr: {
            ads: 'Mio Bebe - Suivi du développement du bébé',
            premium: 'Bebelul Meu - Suivi du développement de l’enfant',
          },
          es: {
            ads: 'Mio Bebe - Seguimiento del desarrollo del bebé',
            premium: 'Bebelul Meu - Seguimiento del desarrollo infantil',
          },
          de: {
            ads: 'Mio Bebe - Überwachung der Babyentwicklung',
            premium: 'Bebelul Meu - Überwachung der Kindesentwicklung',
          },
          nl: {
            ads: "Mio Bebe - Ontwikkelingsmonitoring voor baby's",
            premium: 'Bebelul Meu - Ontwikkelingsmonitoring voor kinderen',
          },
          pl: {
            ads: 'Mio Bebe - Monitorowanie rozwoju dziecka',
            premium: 'Bebelul Meu - Monitorowanie rozwoju dziecka',
          },
          pt: {
            ads: 'Mio Bebe - Monitorização do desenvolvimento do bebé',
            premium: 'Bebelul Meu - Monitorização do desenvolvimento infantil',
          },
        };

        const platform = isAdSupported ? 'ads' : 'premium';
        const localizedTitle = titles[language]?.[platform] || titles['ro'][platform];
        if (localizedTitle) {
          document.title = localizedTitle;
        }
        document.documentElement.lang = language;
      }
    } catch (e) {
      // Silently ignore any errors updating manifest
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
      pt: 'pt-PT',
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
