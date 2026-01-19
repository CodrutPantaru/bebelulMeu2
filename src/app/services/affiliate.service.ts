import { Injectable } from '@angular/core';
import { AMAZON_AFFILIATE_CONFIG } from '../config/affiliate.config';

@Injectable({ providedIn: 'root' })
export class AffiliateService {
  private readonly storageKey = 'affiliateLocale';
  private readonly defaultLocale = 'en-US';

  // eMAG option for Romania
  private readonly emagOption = { value: 'emag-ro', label: 'eMAG.ro (Romania) - 🛒' };

  getAffiliateLocale(): string {
    try {
      const stored = localStorage.getItem(this.storageKey);
      if (stored === 'emag-ro' || (stored && AMAZON_AFFILIATE_CONFIG[stored])) return stored;
    } catch (_e) {}
    return this.defaultLocale;
  }

  setAffiliateLocale(locale: string) {
    try {
      localStorage.setItem(this.storageKey, locale);
    } catch (_e) {}
  }

  getAffiliateOptions(): Array<{ value: string; label: string; description?: string }> {
    const amazonOptions = Object.entries(AMAZON_AFFILIATE_CONFIG)
      .map(([value, config]) => ({
        value,
        label: this.buildLabel(value, config.domain),
        description: `Search on ${config.domain}`
      }));
    
    // Add eMAG option for Romania
    return [
      ...amazonOptions,
      { ...this.emagOption, description: 'Search on eMAG.ro' }
    ];
  }

  private buildLabel(locale: string, domain: string): string {
    const localePretty = locale === 'en' ? 'en-US' : locale;
    return `${domain} (${localePretty})`;
  }
}
