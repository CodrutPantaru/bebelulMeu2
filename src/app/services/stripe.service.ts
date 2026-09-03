import { Injectable, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { SupabaseService } from './supabase.service';
import { AuthService } from './auth.service';
import { AffiliateAttributionService } from './affiliate-attribution.service';

@Injectable({ providedIn: 'root' })
export class StripeService {
  private supabase = inject(SupabaseService).getClient();
  private auth = inject(AuthService);
  private translate = inject(TranslateService);
  private affiliateAttribution = inject(AffiliateAttributionService);

  async startCheckout(
    priceId: string,
    successUrl?: string,
    cancelUrl?: string,
    mode: 'subscription' | 'payment' = 'subscription',
    options?: { trialEnd?: number }
  ) {
    const user = this.auth.user();
    if (!user) throw new Error(this.translate.instant('stripe.errors.authRequired'));

    // Note: supabaseUid and userEmail are extracted from validated JWT on server-side
    // Don't send them from client to prevent tampering
    const { data, error } = await this.supabase.functions.invoke('create-checkout', {
      body: {
        priceId,
        stripeCustomerId: this.auth.stripeCustomerId(),
        mode,
        successUrl: successUrl || `${window.location.origin}/?upgraded=1`,
        cancelUrl: cancelUrl || window.location.href,
        trialEnd: options?.trialEnd,
        affiliateCode: this.affiliateAttribution.getAttribution()?.code,
      },
    });

    if (error) throw error;
    if (!data?.url) throw new Error(this.translate.instant('stripe.errors.checkoutUrlMissing'));
    window.location.href = data.url;
  }

  async openCustomerPortal(returnUrl?: string) {
    const user = this.auth.user();
    if (!user) throw new Error(this.translate.instant('stripe.errors.notAuthenticated'));

    const customerId = this.auth.stripeCustomerId();
    
    // Note: User validation happens server-side via JWT
    const { data, error } = await this.supabase.functions.invoke('create-portal-session', {
      body: {
        customerId: customerId || undefined,
        returnUrl: returnUrl || window.location.href,
      },
    });

    if (error) throw error;
    if (!data?.url) throw new Error(this.translate.instant('stripe.errors.portalUrlMissing'));
    window.location.href = data.url;
  }

  async schedulePlanChange(priceId: string) {
    const user = this.auth.user();
    if (!user) throw new Error(this.translate.instant('stripe.errors.schedulePlanAuthRequired'));

    // Note: User info extracted from JWT server-side
    const { data, error } = await this.supabase.functions.invoke('schedule-plan-change', {
      body: {
        priceId,
        stripeCustomerId: this.auth.stripeCustomerId(),
      },
    });

    if (error) throw error;
    return data;
  }
}
