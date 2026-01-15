import { inject, Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { TranslateService } from '@ngx-translate/core';

export type BillingPeriod = 'monthly' | 'quarterly' | 'biannual' | 'annual' | 'lifetime';

export interface PriceInfo {
  id: string;
  period: BillingPeriod;
  displayName: string;
  description: string;
  amount: number; // În RON
  currency: string;
  discount?: string;
  discountPercent?: number;
  interval: string;
  popular?: boolean;
}

interface PriceDefinition {
  id: string;
  period: BillingPeriod;
  amount: number;
  currency: string;
  discountPercent?: number;
  popular?: boolean;
  displayKey: string;
  descriptionKey: string;
  discountKey?: string;
  intervalKey: string;
}

/**
 * Service pentru gestionarea prețurilor Stripe
 * Centralizează logica de selecție și afișare a prețurilor
 * Sincronizat cu upgrade.component.ts
 */
@Injectable({
  providedIn: 'root'
})
export class StripePricingService {
  private translate = inject(TranslateService);
  /**
   * Prețurile disponibile cu informații de afișare
   * Sincronizate cu upgrade.component.ts
   */
  private readonly priceDefinitions: PriceDefinition[] = [
    {
      id: environment.stripe.priceIds.monthly,
      period: 'monthly',
      amount: 10,
      currency: 'RON',
      intervalKey: 'upgrade.plans.monthlyInterval',
      displayKey: 'upgrade.plans.monthly',
      descriptionKey: 'upgrade.plans.monthlyDescription',
      popular: false
    },
    {
      id: environment.stripe.priceIds.quarterly,
      period: 'quarterly',
      amount: 28,
      currency: 'RON',
      discountPercent: 7,
      intervalKey: 'upgrade.plans.quarterlyInterval',
      displayKey: 'upgrade.plans.quarterly',
      descriptionKey: 'upgrade.plans.quarterlyDescription',
      discountKey: 'upgrade.plans.quarterlyDiscount',
      popular: false
    },
    {
      id: environment.stripe.priceIds.biannual,
      period: 'biannual',
      amount: 53,
      currency: 'RON',
      discountPercent: 12,
      intervalKey: 'upgrade.plans.biannualInterval',
      displayKey: 'upgrade.plans.biannual',
      descriptionKey: 'upgrade.plans.biannualDescription',
      discountKey: 'upgrade.plans.biannualDiscount',
      popular: false
    },
    {
      id: environment.stripe.priceIds.annual,
      period: 'annual',
      amount: 100,
      currency: 'RON',
      discountPercent: 17,
      intervalKey: 'upgrade.plans.annualInterval',
      displayKey: 'upgrade.plans.annual',
      descriptionKey: 'upgrade.plans.annualDescription',
      discountKey: 'upgrade.plans.annualDiscount',
      popular: true
    },
    {
      id: environment.stripe.priceIds.lifetime,
      period: 'lifetime',
      amount: 200,
      currency: 'RON',
      intervalKey: 'upgrade.plans.lifetimeInterval',
      displayKey: 'upgrade.plans.lifetime',
      descriptionKey: 'upgrade.plans.lifetimeDescription',
      discountKey: 'upgrade.plans.lifetimeAccess',
      popular: false
    }
  ];

  /**
   * Obține toate prețurile disponibile
   */
  getAllPrices(): PriceInfo[] {
    return this.priceDefinitions.map(def => this.toPriceInfo(def));
  }

  /**
   * Obține un preț specific după period
   */
  getPriceByPeriod(period: BillingPeriod): PriceInfo | undefined {
    const def = this.priceDefinitions.find(p => p.period === period);
    return def ? this.toPriceInfo(def) : undefined;
  }

  /**
   * Obține price ID pentru Stripe checkout
   */
  getPriceId(period: BillingPeriod): string {
    return environment.stripe.getPriceId(period);
  }

  /**
   * Verifică dacă un period este valid
   */
  isValidPeriod(period: string): period is BillingPeriod {
    return ['monthly', 'quarterly', 'biannual', 'annual', 'lifetime'].includes(period);
  }

  /**
   * Calculează economii pentru annual față de monthly
   */
  getAnnualSavings(): number {
    const monthly = this.priceDefinitions.find(p => p.period === 'monthly');
    const annual = this.priceDefinitions.find(p => p.period === 'annual');
    
    if (!monthly?.amount || !annual?.amount) {
      return 0;
    }
    
    const monthlyAnnual = monthly.amount * 12;
    const savings = monthlyAnnual - annual.amount;
    const percentage = (savings / monthlyAnnual) * 100;
    
    return Math.round(percentage);
  }

  /**
   * Calculează preț pe lună pentru fiecare plan
   */
  getPricePerMonth(period: BillingPeriod): number {
    const price = this.getPriceByPeriod(period);
    if (!price) return 0;

    switch (period) {
      case 'monthly':
        return price.amount;
      case 'quarterly':
        return Math.round(price.amount / 3);
      case 'biannual':
        return Math.round(price.amount / 6);
      case 'annual':
        return Math.round(price.amount / 12);
      case 'lifetime':
        return Math.round(price.amount / 24); // ~8 lei/lună pentru 2 ani
      default:
        return price.amount;
    }
  }

  /**
   * Obține prețul recomandat (cel mai popular)
   */
  getRecommendedPrice(): PriceInfo {
    const def = this.priceDefinitions.find(p => p.period === 'annual') || this.priceDefinitions[0];
    return this.toPriceInfo(def);
  }

  /**
   * Formatează prețul pentru afișare
   */
  formatPrice(price: PriceInfo): string {
    if (!price.amount || !price.currency) {
      return 'Contact pentru preț';
    }
    const localeMap: Record<string, string> = { ro: 'ro-RO', en: 'en-US', it: 'it-IT' };
    const locale = localeMap[this.translate.currentLang] || 'ro-RO';

    const formatted = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: price.currency
    }).format(price.amount);
    
    return `${formatted} ${price.interval}`;
  }

  /**
   * Obține descrierea completă a unui plan
   */
  getPlanDescription(period: BillingPeriod): string {
    const price = this.getPriceByPeriod(period);
    if (!price) return '';

    let description = price.description;

    if (price.discount) {
      description += ` - ${price.discount}`;
    }

    return description;
  }

  private toPriceInfo(def: PriceDefinition): PriceInfo {
    return {
      id: def.id,
      period: def.period,
      amount: def.amount,
      currency: def.currency,
      discountPercent: def.discountPercent,
      popular: def.popular,
      displayName: this.translate.instant(def.displayKey),
      description: this.translate.instant(def.descriptionKey),
      discount: def.discountKey ? this.translate.instant(def.discountKey) : undefined,
      interval: this.translate.instant(def.intervalKey)
    };
  }
}
