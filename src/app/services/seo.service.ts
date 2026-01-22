import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { PlatformConfigService } from './platform-config.service';
import { I18nService } from './i18n.service';
import { CloudflareCountryService } from './cloudflare-country.service';

interface SeoMetaTags {
  title?: string;
  description?: string;
  keywords?: string;
  image?: string;
  url?: string;
  author?: string;
  type?: string;
}

@Injectable({
  providedIn: 'root'
})
export class SeoService {
  private platformConfig = inject(PlatformConfigService);
  private i18n = inject(I18nService);
  private cloudflareCountry = inject(CloudflareCountryService);
  
  private defaultTitle: string;
  private defaultDescription: string = 'Monitorizează dezvoltarea copilului: alăptare, biberoane, scutece, medicamente cu notificări automate, măsurători, grafice de creștere. Date offline, sincronizare Google Drive, suport multipli copii.';
  private defaultImage = '/assets/icons/appIcon-512.png';
  private baseUrl;

  // Localized titles
  private titles: Record<string, Record<string, string>> = {
    ro: {
      ads: 'Mio Bebe - Monitorizare Dezvoltare Bebe',
      premium: 'Bebelul Meu - Monitorizare Dezvoltare Bebe'
    },
    en: {
      ads: 'Mio Bebe - Baby Development Monitoring',
      premium: 'Bebelul Meu - Baby Development Monitoring'
    },
    it: {
      ads: 'Mio Bebe - Monitoraggio dello Sviluppo del Bambino',
      premium: 'Bebelul Meu - Monitoraggio dello Sviluppo del Bambino'
    },
    es: {
      ads: 'Mio Bebe - Seguimiento del Desarrollo del Bebé',
      premium: 'Bebelul Meu - Seguimiento del Desarrollo del Bebé'
    },
    pt: {
      ads: 'Mio Bebe - Acompanhamento do Desenvolvimento do Bebê',
      premium: 'Bebelul Meu - Acompanhamento do Desenvolvimento do Bebê'
    },
    pl: {
      ads: 'Mio Bebe - Monitorowanie Rozwoju Dziecka',
      premium: 'Bebelul Meu - Monitorowanie Rozwoju Dziecka'
    },
    de: {
      ads: 'Mio Bebe - Überwachung der Kindesentwicklung',
      premium: 'Bebelul Meu - Überwachung der Kindesentwicklung'
    },
    fr: {
      ads: 'Mio Bebe - Suivi du Développement du Bébé',
      premium: 'Bebelul Meu - Suivi du Développement du Bébé'
    },
    nl: {
      ads: 'Mio Bebe - Monitoring van de Babyontwikkeling',
      premium: 'Bebelul Meu - Monitoring van de Babyontwikkeling'
    }
  };

  constructor(
    private metaService: Meta,
    private titleService: Title
  ) {
    // Initialize defaults based on platform
    this.initDefaultTitles();
    this.initDefaultMetaTags();
    this.baseUrl = inject(PlatformConfigService).isAdSupportedPlatform ? 'https://miobebe.com' : 'https://bebelulmeu.ro';
    this.defaultTitle = inject(PlatformConfigService).isAdSupportedPlatform ? 'Mio Bebe - Monitorizare Dezvoltare Bebe' : 'Bebelul Meu - Monitorizare Dezvoltare Bebe';
  }

  /**
   * Initialize default titles based on platform
   */
  private initDefaultTitles(): void {
    if (this.platformConfig.isAdSupportedPlatform) {
      this.defaultTitle = 'Mio Bebe - Monitorizare Dezvoltare Bebe';
      this.defaultDescription = 'Monitorizează dezvoltarea bebelușului: alăptare, biberoane, scutece, medicamente cu notificări automate, măsurători, grafice de creștere. Date offline, sincronizare Google Drive, suport multipli copii.';
    } else {
      this.defaultTitle = 'Bebelul Meu - Monitorizare Dezvoltare Bebe';
      this.defaultDescription = 'Monitorizează dezvoltarea copilului: alăptare, biberoane, scutece, medicamente cu notificări automate, măsurători, grafice de creștere. Date offline, sincronizare Google Drive, suport multipli copii.';
    }
  }

  /**
   * Get localized title based on current language and platform
   */
  private getLocalizedTitle(): string {
    const lang = this.i18n.currentLanguage() || 'ro';
    const platform = this.platformConfig.isAdSupportedPlatform ? 'ads' : 'premium';
    return this.titles[lang]?.[platform] || this.defaultTitle;
  }

  /**
   * Initialize default meta tags for SEO
   */
  private initDefaultMetaTags(): void {
    // Basic Meta Tags
    this.metaService.addTag({ name: 'charset', content: 'UTF-8' });
    this.metaService.addTag({ httpEquiv: 'X-UA-Compatible', content: 'IE=edge' });
    this.metaService.addTag({ name: 'author', content: 'Mio Bebe Team' });
    this.metaService.addTag({ name: 'copyright', content: 'Copyright © 2024 Mio Bebe. All rights reserved.' });
    this.metaService.addTag({ name: 'language', content: 'Romanian' });
    
    // Robots & Crawling
    this.metaService.addTag({ name: 'robots', content: 'index, follow' });
    this.metaService.addTag({ name: 'googlebot', content: 'index, follow' });
    
    // Open Graph - Social Media
    this.metaService.addTag({ property: 'og:site_name', content: this.platformConfig.brandName });
    this.metaService.addTag({ property: 'og:type', content: 'website' });
    this.metaService.addTag({ property: 'og:locale', content: 'ro_RO' });
    
    // Twitter Cards
    this.metaService.addTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.metaService.addTag({ name: 'twitter:site', content: this.platformConfig.isAdSupportedPlatform ? '@MioBebe' : '@BebelulMeu' });
    
    // Additional SEO
    this.metaService.addTag({ name: 'format-detection', content: 'telephone=no' });
  }

  /**
   * Update page meta tags for SEO
   */
  updateMetaTags(seo: SeoMetaTags): void {
    // Use localized title if no explicit title provided
    let title = seo.title;
    if (!title) {
      title = this.getLocalizedTitle();
    }
    
    const description = seo.description || this.defaultDescription;
    const image = seo.image || this.defaultImage;
    const url = seo.url || this.baseUrl;
    const type = seo.type || 'website';

    // Update Title
    this.titleService.setTitle(title);
    this.updateMetaTag('og:title', title);
    this.updateMetaTag('twitter:title', title);

    // Update Description
    this.updateMetaTag('description', description);
    this.updateMetaTag('og:description', description);
    this.updateMetaTag('twitter:description', description);

    // Update Image
    this.updateMetaTag('og:image', image);
    this.updateMetaTag('twitter:image', image);

    // Update URL
    this.updateMetaTag('og:url', url);
    this.updateMetaTag('canonical', url);

    // Update Type
    this.updateMetaTag('og:type', type);

    // Keywords
    if (seo.keywords) {
      this.updateMetaTag('keywords', seo.keywords);
    }

    // Author
    if (seo.author) {
      this.updateMetaTag('author', seo.author);
    }
  }

  setHomePage(): void {
    this.updateMetaTags({
      description: 'Monitorizează dezvoltarea bebelușului: alăptare, biberoane, scutece, medicamente cu notificări automate, măsurători, grafice de creștere. Date offline, sincronizare Google Drive, suport multipli copii.',
      keywords: 'vaccin, copil, bebeluș, calendar vaccinare, măsurări, dezvoltare, PWA, România, aplicație mobil',
      type: 'website',
      url: `${this.baseUrl}/`
    });
  }

  /**
   * Set page for vaccinations feature
   */
  setVaccinationsPage(): void {
    this.updateMetaTags({
      title: 'Programul de Vaccinare - Mio Bebe',
      description: 'Gestionează ușor programul de vaccinare al copilului tău. Calendar complet, notificări, istoric și sincronizare cu Google Drive.',
      keywords: 'calendar vaccinare, vaccin copil, programul de imunizare, notificări vaccin',
      type: 'article',
      url: `${this.baseUrl}/vaccinations`
    });
  }

  /**
   * Set page for measurements feature
   */
  setMeasurementsPage(): void {
    this.updateMetaTags({
      title: 'Urmărire Măsurări Copil - Grafice WHO - Mio Bebe',
      description: 'Urmărește înălțimea, greutatea și perimetrul cranial cu grafice WHO. Compară măsurătorile cu standardele internaționale. Sincronizare automată.',
      keywords: 'măsurări copil, înălțime copil, greutate copil, grafice WHO, percentile',
      type: 'article',
      url: `${this.baseUrl}/measurements`
    });
  }

  /**
   * Set page for diapers feature
   */
  setDiapersPage(): void {
    this.updateMetaTags({
      title: 'Urmărire Scutece - Statistici & Grafice - Mio Bebe',
      description: 'Ține evidența zilei schimbărilor de scutece. Statistici complete și grafice pentru a înțelege rutina copilului.',
      keywords: 'scutece copil, tracker scutece, statistici scutece, urinarion copil',
      type: 'article',
      url: `${this.baseUrl}/diapers`
    });
  }

  /**
   * Set page for feeding feature
   */
  setFeedingPage(): void {
    this.updateMetaTags({
      title: 'Baby Feeding Tracker - Breastfeeding & Meals - Mio Bebe',
      description: 'Track your baby feeding schedule, breastfeeding sessions, and meal times. Keep detailed records with automatic sync.',
      keywords: 'breastfeeding tracker, baby feeding, meal tracking, feeding statistics',
      type: 'article',
      url: `${this.baseUrl}/feeding`
    });
  }

  /**
   * Set page for sleep tracking
   */
  setSleepPage(): void {
    this.updateMetaTags({
      title: 'Urmărire Somn Copil - Grafice & Statistici - Mio Bebe',
      description: 'Ține evidența somnului copilului tău. Grafice de somn, pattern analiza și sfaturi pentru un somn sănătos.',
      keywords: 'somn copil, tracker somn, ore somn bebeluș, pattern somn',
      type: 'article',
      url: `${this.baseUrl}/sleep`
    });
  }

  /**
   * Set page for development tracking
   */
  setDevelopmentPage(): void {
    this.updateMetaTags({
      title: 'Etape Dezvoltare Copil - Urmărire Progres - Mio Bebe',
      description: 'Urmărește etapele importante de dezvoltare a copilului. Teething, rolling, crawling și alte milestone-uri.',
      keywords: 'dezvoltare copil, milestone copil, teething, etape dezvoltare',
      type: 'article',
      url: `${this.baseUrl}/development`
    });
  }

  /**
   * Set page for medicine tracking
   */
  setMedicineaPage(): void {
    this.updateMetaTags({
      title: 'Urmărire Medicamente - Medicamente & Tratamente - Mio Bebe',
      description: 'Gestionează medicamentele și tratamentele copilului. Ține evidența dozajului și frecvenței.',
      keywords: 'medicamente copil, tratament, dozaj, istoric medicamente',
      type: 'article',
      url: `${this.baseUrl}/medicine`
    });
  }

  /**
   * Set page for settings
   */
  setSettingsPage(): void {
    this.updateMetaTags({
      title: 'Setări - Mio Bebe',
      description: 'Configurează setările aplicației. Sincronizare Google Drive, teme, limbi și alte opțiuni.',
      keywords: 'setări, sincronizare, Google Drive',
      type: 'article',
      url: `${this.baseUrl}/settings`
    });
  }

  /**
   * Set page for privacy
   */
  setPrivacyPage(): void {
    this.updateMetaTags({
      title: 'Politica de Confidențialitate - Mio Bebe',
      description: 'Citește politica noastră de confidențialitate. Cum protejăm datele tale și ale copilului.',
      keywords: 'confidențialitate, date personale, GDPR',
      type: 'article',
      url: `${this.baseUrl}/privacy`
    });
  }

  /**
   * Set page for terms
   */
  setTermsPage(): void {
    this.updateMetaTags({
      title: 'Termeni & Condiții - Mio Bebe',
      description: 'Citește termenii și condițiile de utilizare a aplicației Mio Bebe.',
      keywords: 'termeni, condiții, utilizare',
      type: 'article',
      url: `${this.baseUrl}/terms`
    });
  }

  /**
   * Update a single meta tag
   */
  private updateMetaTag(name: string, content: string): void {
    const existingTag = document.querySelector(`meta[name="${name}"], meta[property="${name}"]`);
    
    if (existingTag) {
      existingTag.setAttribute('content', content);
    } else {
      const isProperty = name.startsWith('og:') || name.startsWith('twitter:');
      const attr = isProperty ? 'property' : 'name';
      this.metaService.addTag({ [attr]: name, content });
    }
  }

  /**
   * Add structured data (JSON-LD)
   */
  addStructuredData(data: any): void {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(data);
    document.head.appendChild(script);
  }

  /**
   * Add Organization structured data
   */
  addOrganizationStructuredData(): void {
    const organizationData = {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      'name': 'Bebelul Meu',
      'url': this.baseUrl,
      'logo': `${this.baseUrl}/assets/icons/appIcon-512.png`,
      'sameAs': [
        'https://www.facebook.com/BebelulMeu',
      ],
      'contactPoint': {
        '@type': 'ContactPoint',
        'contactType': 'Customer Support',
        'email': 'bebelulmeu.ro@gmail.com'
      }
    };

    this.addStructuredData(organizationData);
  }

  /**
   * Add SoftwareApplication structured data
   */
  addSoftwareApplicationData(): void {
    const appData = {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      'name': 'Bebelul Meu',
      'description': this.defaultDescription,
      'url': this.baseUrl,
      'applicationCategory': 'HealthApplication',
      'operatingSystem': 'Web, Android, iOS',
      'offers': {
        '@type': 'Offer',
        'price': '0',
        'priceCurrency': 'RON'
      },
      'aggregateRating': {
        '@type': 'AggregateRating',
        'ratingValue': '4.8',
        'ratingCount': '150'
      }
    };

    this.addStructuredData(appData);
  }

  /**
   * Reset to default meta tags
   */
  resetMetaTags(): void {
    this.setHomePage();
  }

  /**
   * Get country information from Cloudflare (only for ad-supported platforms)
   * Used for SEO geo-targeting optimization
   */
  public getCountryForSeo(): { country: string | null; supported: boolean } {
    if (!this.platformConfig.isAdSupportedPlatform) {
      return { country: null, supported: false };
    }
    
    return this.cloudflareCountry.getGeoInfo();
  }

  /**
   * Check if current visitor country supports ads
   */
  public isCountrySupportedForAds(): boolean {
    if (!this.platformConfig.isAdSupportedPlatform) {
      return false;
    }
    
    const { supported } = this.cloudflareCountry.getGeoInfo();
    return supported;
  }

  /**
   * Get hreflang tags for SEO based on country
   * Helps search engines understand language/regional variants
   */
  public setHrefLangTags(url: string, countries?: string[]): void {
    if (!this.platformConfig.isAdSupportedPlatform) {
      return;
    }

    const currentCountry = this.cloudflareCountry.getGeoInfo().country;
    
    // Add x-default hreflang
    if (!document.querySelector('link[rel="alternate"][hreflang="x-default"]')) {
      const link = document.createElement('link');
      link.rel = 'alternate';
      link.setAttribute('hreflang', 'x-default');
      link.href = url;
      document.head.appendChild(link);
    }

    // If we have country information, add geo-specific hreflang
    if (currentCountry) {
      const hrefLangId = `hreflang-${currentCountry}`;
      let link = document.querySelector(`link[id="${hrefLangId}"]`) as HTMLLinkElement;
      
      if (!link) {
        link = document.createElement('link');
        link.id = hrefLangId;
        link.rel = 'alternate';
        link.setAttribute('hreflang', currentCountry.toLowerCase());
        link.href = url;
        document.head.appendChild(link);
      }
    }
  }

  /**
   * Log SEO analytics for geo-targeting
   * Can be extended to send data to analytics services
   */
  public logGeoTargetingAnalytics(pageUrl: string, pageTitle: string): void {
    if (!this.platformConfig.isAdSupportedPlatform) {
      return;
    }

    const geoInfo = this.cloudflareCountry.getGeoInfo();
    const analytics = {
      page: pageUrl,
      title: pageTitle,
      country: geoInfo.country,
      timestamp: new Date().toISOString(),
      adSupported: geoInfo.supported
    };

    console.log('[SEO] Geo-targeting analytics:', analytics);
    // TODO: Send to analytics service (e.g., Google Analytics)
  }
}
