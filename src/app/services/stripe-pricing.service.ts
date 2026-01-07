import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';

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

/**
 * Service pentru gestionarea prețurilor Stripe
 * Centralizează logica de selecție și afișare a prețurilor
 * Sincronizat cu upgrade.component.ts
 */
@Injectable({
  providedIn: 'root'
})
export class StripePricingService {
  /**
   * Prețurile disponibile cu informații de afișare
   * Sincronizate cu upgrade.component.ts
   */
  private readonly prices: PriceInfo[] = [
    {
      id: environment.stripe.priceIds.monthly,
      period: 'monthly',
      displayName: 'Lunar',
      description: 'Plată lunară',
      amount: 10,
      currency: 'RON',
      interval: 'pe lună',
      popular: false
    },
    {
      id: environment.stripe.priceIds.quarterly,
      period: 'quarterly',
      displayName: '3 Luni',
      description: 'Plată la 3 luni',
      amount: 28,
      currency: 'RON',
      discount: '7% economie',
      discountPercent: 7,
      interval: 'la 3 luni',
      popular: false
    },
    {
      id: environment.stripe.priceIds.biannual,
      period: 'biannual',
      displayName: '6 Luni',
      description: 'Plată la 6 luni',
      amount: 53,
      currency: 'RON',
      discount: '12% economie',
      discountPercent: 12,
      interval: 'la 6 luni',
      popular: false
    },
    {
      id: environment.stripe.priceIds.annual,
      period: 'annual',
      displayName: 'Anual',
      description: 'Plată anuală',
      amount: 100,
      currency: 'RON',
      discount: '17% economie',
      discountPercent: 17,
      interval: 'pe an',
      popular: true
    },
    {
      id: environment.stripe.priceIds.lifetime,
      period: 'lifetime',
      displayName: 'Permanent',
      description: 'Plată unică',
      amount: 200,
      currency: 'RON',
      discount: 'Acces pe viață',
      interval: 'o dată',
      popular: false
    }
  ];

  /**
   * Obține toate prețurile disponibile
   */
  getAllPrices(): PriceInfo[] {
    return [...this.prices];
  }

  /**
   * Obține un preț specific după period
   */
  getPriceByPeriod(period: BillingPeriod): PriceInfo | undefined {
    return this.prices.find(p => p.period === period);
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
    const monthly = this.prices.find(p => p.period === 'monthly');
    const annual = this.prices.find(p => p.period === 'annual');
    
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
    return this.prices.find(p => p.period === 'annual') || this.prices[0];
  }

  /**
   * Formatează prețul pentru afișare
   */
  formatPrice(price: PriceInfo): string {
    if (!price.amount || !price.currency) {
      return 'Contact pentru preț';
    }
    
    const formatted = new Intl.NumberFormat('ro-RO', {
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
}
