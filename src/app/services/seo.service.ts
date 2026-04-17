import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { CloudflareCountryService } from './cloudflare-country.service';
import { I18nService } from './i18n.service';
import { PlatformConfigService } from './platform-config.service';

export interface SeoMetaTags {
  title?: string;
  description?: string;
  keywords?: string;
  image?: string;
  url?: string;
  author?: string;
  type?: string;
  robots?: string;
  locale?: string;
}

export interface RouteSeoConfig {
  title?: string;
  description?: string;
  keywords?: string;
  image?: string;
  type?: string;
  robots?: string;
  noindex?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class SeoService {
  private readonly metaService = inject(Meta);
  private readonly titleService = inject(Title);
  private readonly document = inject(DOCUMENT);
  private readonly platformConfig = inject(PlatformConfigService);
  private readonly i18n = inject(I18nService);
  private readonly cloudflareCountry = inject(CloudflareCountryService);

  private readonly baseUrl = this.platformConfig.isAdSupportedPlatform
    ? 'https://miobebe.com'
    : 'https://bebelulmeu.ro';

  private readonly defaultImage = this.toAbsoluteUrl('/assets/icons/pwaIcons/maskable_icon_x512.png');
  private readonly defaultAuthor = this.platformConfig.isAdSupportedPlatform ? 'Mio Bebe Team' : 'Bebelul Meu Team';
  private readonly defaultTitle = this.platformConfig.isAdSupportedPlatform
    ? 'Mio Bebe - Monitorizare dezvoltare bebe'
    : 'Bebelul Meu - Monitorizare dezvoltare bebe';
  private readonly defaultDescription = this.platformConfig.isAdSupportedPlatform
    ? 'Monitorizeaza mesele, somnul, scutecele, cresterea si articolele utile pentru parinti intr-o singura aplicatie.'
    : 'Monitorizeaza mesele, somnul, scutecele, cresterea si articolele utile pentru parinti intr-o singura aplicatie.';

  constructor() {
    this.initDefaultMetaTags();
    this.resetToDefaults();
  }

  updateMetaTags(seo: SeoMetaTags): void {
    const title = seo.title || this.defaultTitle;
    const description = seo.description || this.defaultDescription;
    const image = this.toAbsoluteUrl(seo.image || this.defaultImage);
    const url = this.toAbsoluteUrl(seo.url || '/');
    const type = seo.type || 'website';
    const locale = seo.locale || this.getOgLocale();
    const robots = seo.robots || 'index, follow, max-image-preview:large';

    this.titleService.setTitle(title);

    this.updateNamedMeta('description', description);
    this.updateNamedMeta('keywords', seo.keywords || '');
    this.updateNamedMeta('author', seo.author || this.defaultAuthor);
    this.updateNamedMeta('robots', robots);
    this.updateNamedMeta('googlebot', robots);
    this.updateNamedMeta('twitter:card', 'summary_large_image');
    this.updateNamedMeta('twitter:title', title);
    this.updateNamedMeta('twitter:description', description);
    this.updateNamedMeta('twitter:image', image);

    this.updatePropertyMeta('og:title', title);
    this.updatePropertyMeta('og:description', description);
    this.updatePropertyMeta('og:image', image);
    this.updatePropertyMeta('og:url', url);
    this.updatePropertyMeta('og:type', type);
    this.updatePropertyMeta('og:site_name', this.platformConfig.brandName);
    this.updatePropertyMeta('og:locale', locale);

    this.setCanonicalUrl(url);
    this.clearHreflangLinks();
    this.setHrefLangTags(url);
  }

  applyRouteSeo(config?: RouteSeoConfig, relativeUrl?: string): void {
    if (!config) {
      return;
    }

    this.clearManagedStructuredData();

    this.updateMetaTags({
      title: config.title,
      description: config.description,
      keywords: config.keywords,
      image: config.image,
      type: config.type,
      url: relativeUrl || '/',
      robots: config.noindex ? 'noindex, nofollow, noarchive' : config.robots
    });
  }

  resetToDefaults(): void {
    this.clearManagedStructuredData();
    this.updateMetaTags({
      title: this.defaultTitle,
      description: this.defaultDescription,
      url: '/',
      type: 'website'
    });
  }

  setCanonicalUrl(url: string): void {
    const canonicalUrl = this.toAbsoluteUrl(url);
    let canonical = this.document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;

    if (!canonical) {
      canonical = this.document.createElement('link');
      canonical.rel = 'canonical';
      this.document.head.appendChild(canonical);
    }

    canonical.href = canonicalUrl;
  }

  addStructuredData(data: unknown, key = 'page'): void {
    const id = this.getStructuredDataId(key);
    let script = this.document.getElementById(id) as HTMLScriptElement | null;

    if (!script) {
      script = this.document.createElement('script');
      script.type = 'application/ld+json';
      script.id = id;
      script.setAttribute('data-managed-by', 'seo-service');
      this.document.head.appendChild(script);
    }

    script.textContent = JSON.stringify(data);
  }

  clearManagedStructuredData(): void {
    this.document
      .querySelectorAll('script[data-managed-by="seo-service"]')
      .forEach((node) => node.remove());
  }

  addOrganizationStructuredData(): void {
    this.addStructuredData(
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: this.platformConfig.brandName,
        url: this.baseUrl,
        logo: this.defaultImage,
        contactPoint: {
          '@type': 'ContactPoint',
          contactType: 'customer support',
          email: 'bebelulmeu.ro@gmail.com'
        }
      },
      'organization'
    );
  }

  addSoftwareApplicationData(): void {
    this.addStructuredData(
      {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: this.platformConfig.brandName,
        applicationCategory: 'HealthApplication',
        operatingSystem: 'Web, Android',
        description: this.defaultDescription,
        url: this.baseUrl,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'RON'
        }
      },
      'software-application'
    );
  }

  addWebsiteStructuredData(): void {
    this.addStructuredData(
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: this.platformConfig.brandName,
        url: this.baseUrl
      },
      'website'
    );
  }

  getCountryForSeo(): { country: string | null; supported: boolean } {
    if (!this.platformConfig.isAdSupportedPlatform) {
      return { country: null, supported: false };
    }

    return this.cloudflareCountry.getGeoInfo();
  }

  isCountrySupportedForAds(): boolean {
    if (!this.platformConfig.isAdSupportedPlatform) {
      return false;
    }

    const { supported } = this.cloudflareCountry.getGeoInfo();
    return supported;
  }

  setHrefLangTags(url: string): void {
    const normalizedUrl = this.toAbsoluteUrl(url);

    this.appendHreflangLink('x-default', normalizedUrl);
    this.appendHreflangLink(this.i18n.currentLanguage() || 'ro', normalizedUrl);
  }

  logGeoTargetingAnalytics(pageUrl: string, pageTitle: string): void {
    if (!this.platformConfig.isAdSupportedPlatform) {
      return;
    }

    const geoInfo = this.cloudflareCountry.getGeoInfo();
    void {
      page: pageUrl,
      title: pageTitle,
      country: geoInfo.country,
      timestamp: new Date().toISOString(),
      adSupported: geoInfo.supported
    };
  }

  private initDefaultMetaTags(): void {
    this.updateNamedMeta('author', this.defaultAuthor);
    this.updateNamedMeta('format-detection', 'telephone=no');
    this.updateNamedMeta('twitter:card', 'summary_large_image');
    this.updatePropertyMeta('og:site_name', this.platformConfig.brandName);
  }

  private updateNamedMeta(name: string, content: string): void {
    if (!content) {
      this.metaService.removeTag(`name="${name}"`);
      return;
    }

    this.metaService.updateTag({ name, content }, `name="${name}"`);
  }

  private updatePropertyMeta(property: string, content: string): void {
    this.metaService.updateTag({ property, content }, `property="${property}"`);
  }

  private toAbsoluteUrl(url: string): string {
    if (!url) {
      return this.baseUrl;
    }

    if (/^https?:\/\//i.test(url)) {
      return url;
    }

    return new URL(url, `${this.baseUrl}/`).toString();
  }

  private getOgLocale(): string {
    const lang = this.i18n.currentLanguage() || 'ro';
    const localeMap: Record<string, string> = {
      ro: 'ro_RO',
      en: 'en_US',
      it: 'it_IT',
      es: 'es_ES',
      pt: 'pt_PT',
      de: 'de_DE',
      fr: 'fr_FR',
      nl: 'nl_NL',
      pl: 'pl_PL'
    };

    return localeMap[lang] || 'ro_RO';
  }

  private clearHreflangLinks(): void {
    this.document.querySelectorAll('link[data-managed-hreflang="true"]').forEach((node) => node.remove());
  }

  private appendHreflangLink(hreflang: string, href: string): void {
    const link = this.document.createElement('link');
    link.rel = 'alternate';
    link.hreflang = hreflang;
    link.href = href;
    link.setAttribute('data-managed-hreflang', 'true');
    this.document.head.appendChild(link);
  }

  private getStructuredDataId(key: string): string {
    return `seo-structured-data-${key}`;
  }
}
