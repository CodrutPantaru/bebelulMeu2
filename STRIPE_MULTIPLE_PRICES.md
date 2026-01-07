# 💳 Configurare Multiple Stripe Price IDs

## 📋 Overview

Aplicația suportă acum multiple price IDs pentru diferite planuri de facturare:
- **Monthly** - Abonament lunar
- **Yearly** - Abonament anual (cu reducere)
- **Lifetime** - Plată unică, acces permanent

---

## 🔧 Configurare

### 1. În Stripe Dashboard

Creează 3 produse/prețuri în Stripe:

```
Produsul: Bebelul Meu PRO

Preț 1 (Monthly):
  - ID: price_1ABC123monthly
  - Recurență: Monthly
  - Preț: 29.99 RON

Preț 2 (Yearly):
  - ID: price_1ABC123yearly
  - Recurență: Yearly
  - Preț: 299.99 RON
  - Discount: 17% față de monthly

Preț 3 (Lifetime):
  - ID: price_1ABC123lifetime
  - Tip: One-time payment
  - Preț: 599.99 RON
```

### 2. În .env.local (Development)

```env
STRIPE_PRICE_ID_MONTHLY=price_1ABC123monthly
STRIPE_PRICE_ID_YEARLY=price_1ABC123yearly
STRIPE_PRICE_ID_LIFETIME=price_1ABC123lifetime
```

### 3. În Supabase Secrets (Production)

```bash
supabase secrets set STRIPE_PRICE_ID_MONTHLY=price_1ABC123monthly
supabase secrets set STRIPE_PRICE_ID_YEARLY=price_1ABC123yearly
supabase secrets set STRIPE_PRICE_ID_LIFETIME=price_1ABC123lifetime
```

---

## 💻 Utilizare în Cod

### Serviciu Dedicat (Recomandat)

```typescript
import { StripePricingService } from './services/stripe-pricing.service';

export class CheckoutComponent {
  private pricing = inject(StripePricingService);
  
  // Obține toate prețurile pentru afișare
  prices = this.pricing.getAllPrices();
  
  // Obține prețul recomandat
  recommendedPrice = this.pricing.getRecommendedPrice();
  
  // Checkout cu period selectat
  checkout(period: BillingPeriod) {
    const priceId = this.pricing.getPriceId(period);
    // ... redirect to Stripe checkout
  }
  
  // Formatare preț pentru UI
  formatPrice(price: PriceInfo) {
    return this.pricing.formatPrice(price);
    // Output: "29,99 RON/lună"
  }
  
  // Calculează economii
  savings = this.pricing.getYearlySavings();
  // Output: 17 (%)
}
```

### Direct din Environment

```typescript
import { environment } from '../environments/environment';

export class PaymentComponent {
  // Acces direct la price IDs
  monthlyPriceId = environment.stripe.priceIds.monthly;
  yearlyPriceId = environment.stripe.priceIds.yearly;
  lifetimePriceId = environment.stripe.priceIds.lifetime;
  
  // Sau folosind helper-ul
  getPriceForPeriod(period: 'monthly' | 'yearly' | 'lifetime') {
    return environment.stripe.getPriceId(period);
  }
}
```

---

## 🎨 UI Component Example

### Pricing Cards Template

```html
<div class="pricing-container">
  <div *ngFor="let price of prices" 
       class="pricing-card"
       [class.recommended]="price.period === 'yearly'">
    
    <!-- Badge pentru recomandat -->
    <div *ngIf="price.period === 'yearly'" class="badge">
      ⭐ Cel mai popular
    </div>
    
    <!-- Numele planului -->
    <h3>{{ price.displayName }}</h3>
    
    <!-- Prețul -->
    <div class="price">
      {{ formatPrice(price) }}
    </div>
    
    <!-- Descriere și discount -->
    <p class="description">{{ price.description }}</p>
    <p *ngIf="price.discount" class="discount">
      💰 {{ price.discount }}
    </p>
    
    <!-- Buton checkout -->
    <button (click)="checkout(price.period)"
            class="btn-primary">
      Alege Planul {{ price.displayName }}
    </button>
  </div>
</div>

<!-- Afișare economii pentru yearly -->
<div *ngIf="pricing.getYearlySavings() > 0" class="savings-banner">
  💸 Economisești {{ pricing.getYearlySavings() }}% cu planul anual!
</div>
```

### Component TypeScript

```typescript
import { Component, inject } from '@angular/core';
import { StripePricingService, BillingPeriod } from './services/stripe-pricing.service';
import { StripeService } from './services/stripe.service';

@Component({
  selector: 'app-pricing',
  templateUrl: './pricing.component.html',
  styleUrls: ['./pricing.component.css']
})
export class PricingComponent {
  pricing = inject(StripePricingService);
  stripe = inject(StripeService);
  
  prices = this.pricing.getAllPrices();
  
  formatPrice(price: any) {
    return this.pricing.formatPrice(price);
  }
  
  async checkout(period: BillingPeriod) {
    const priceId = this.pricing.getPriceId(period);
    
    // Redirect către Stripe checkout
    await this.stripe.redirectToCheckout({
      priceId,
      mode: period === 'lifetime' ? 'payment' : 'subscription'
    });
  }
}
```

---

## 🔄 Migrare de la Single Price ID

Dacă ai cod existent care folosește un singur price ID:

### Înainte (old code)
```typescript
const priceId = environment.stripe.priceId;
```

### După (new code)
```typescript
// Opțiune 1: Folosește monthly ca default
const priceId = environment.stripe.priceIds.monthly;

// Opțiune 2: Folosește helper-ul
const priceId = environment.stripe.getPriceId('monthly');

// Opțiune 3: Folosește serviciul
const priceId = this.pricing.getPriceId('monthly');
```

### Backward Compatibility

Pentru compatibilitate, `environment.stripe.priceId` încă există și returnează monthly price:

```typescript
// Încă funcționează (returnează monthly)
const priceId = environment.stripe.priceId;
```

---

## 📊 Best Practices

### 1. Afișare Prețuri în UI

```typescript
// ✅ CORECT - Folosește serviciul pentru formatare
const displayPrice = this.pricing.formatPrice(price);
// Output: "29,99 RON/lună"

// ❌ GREȘIT - Hard-code în template
<div>29.99 RON/luna</div>
```

### 2. Validare Period

```typescript
// ✅ CORECT - Validează period-ul
if (this.pricing.isValidPeriod(userInput)) {
  const priceId = this.pricing.getPriceId(userInput);
}

// ❌ GREȘIT - Assume că e valid
const priceId = this.pricing.getPriceId(userInput as BillingPeriod);
```

### 3. Highlighting Recommended Plan

```typescript
// Obține planul recomandat
const recommended = this.pricing.getRecommendedPrice();

// În template
<div [class.recommended]="price.period === recommended.period">
```

### 4. A/B Testing

```typescript
// Testează diferite strategii de pricing
const showYearlyFirst = Math.random() > 0.5;
const sortedPrices = showYearlyFirst 
  ? this.prices.sort((a, b) => b.period === 'yearly' ? -1 : 1)
  : this.prices;
```

---

## 🧪 Testing

### Unit Test Example

```typescript
describe('StripePricingService', () => {
  let service: StripePricingService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(StripePricingService);
  });

  it('should return all prices', () => {
    const prices = service.getAllPrices();
    expect(prices.length).toBe(3);
  });

  it('should get monthly price', () => {
    const price = service.getPriceByPeriod('monthly');
    expect(price?.period).toBe('monthly');
    expect(price?.id).toBeTruthy();
  });

  it('should calculate yearly savings', () => {
    const savings = service.getYearlySavings();
    expect(savings).toBeGreaterThan(0);
  });

  it('should format price correctly', () => {
    const price = service.getPriceByPeriod('monthly')!;
    const formatted = service.formatPrice(price);
    expect(formatted).toContain('RON');
    expect(formatted).toContain('lună');
  });
});
```

---

## 🚀 Deployment

### Checklist

- [ ] Creează cele 3 prețuri în Stripe Dashboard
- [ ] Copiază price IDs în `.env.local` pentru testing
- [ ] Testează checkout cu fiecare price ID
- [ ] Setează secrets în Supabase pentru production
- [ ] Deploy Edge Functions actualizate
- [ ] Verifică că prețurile se afișează corect în UI
- [ ] Test end-to-end pentru fiecare plan

### Verificare Rapidă

```bash
# Listează secrets configurate
supabase secrets list | grep STRIPE

# Ar trebui să vezi:
# STRIPE_PRICE_ID_MONTHLY
# STRIPE_PRICE_ID_YEARLY
# STRIPE_PRICE_ID_LIFETIME
```

---

## 📞 Troubleshooting

### Problemă: Price ID invalid în Stripe

**Cauză:** Price ID greșit în environment  
**Fix:**
1. Verifică în Stripe Dashboard price IDs
2. Update în `.env.local` sau Supabase secrets
3. Rebuild aplicația

### Problemă: Prețurile nu se afișează

**Cauză:** StripePricingService nu e injectat corect  
**Fix:**
```typescript
// Asigură-te că serviciul e providedIn: 'root'
import { inject } from '@angular/core';
private pricing = inject(StripePricingService);
```

### Problemă: Yearly discount incorect

**Cauză:** Prețuri neactualizate în service  
**Fix:**
Actualizează array-ul `prices` în `stripe-pricing.service.ts` cu prețurile reale.

---

## 💡 Tips & Tricks

### 1. Dynamic Pricing

Poți încărca prețurile dinamic din Stripe API:

```typescript
async loadPricesFromStripe() {
  const prices = await fetch('https://api.stripe.com/v1/prices', {
    headers: { Authorization: `Bearer ${stripeKey}` }
  });
  // Update service cu prețuri reale
}
```

### 2. Localization

Suportă multiple monede:

```typescript
getPriceForCurrency(period: BillingPeriod, currency: 'RON' | 'EUR' | 'USD') {
  // Returnează price ID specific pentru monedă
}
```

### 3. Seasonal Discounts

```typescript
isHolidaySeason() {
  const now = new Date();
  const month = now.getMonth();
  return month === 11; // December
}

getDiscountedPrice(period: BillingPeriod) {
  const price = this.getPriceByPeriod(period);
  if (this.isHolidaySeason()) {
    // Apply 20% discount
    return price.amount * 0.8;
  }
  return price.amount;
}
```

---

**Ultima actualizare:** 7 Ianuarie 2026  
**Versiune:** 2.0.0 (Multiple Price IDs Support)
