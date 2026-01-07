import { Injectable, inject } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class StripeService {
  private supabase = inject(SupabaseService).getClient();
  private auth = inject(AuthService);

  async startCheckout(
    priceId: string,
    successUrl?: string,
    cancelUrl?: string,
    mode: 'subscription' | 'payment' = 'subscription',
    options?: { trialEnd?: number }
  ) {
    const user = this.auth.user();
    if (!user) throw new Error('Trebuie să fii autentificat pentru upgrade.');

    const { data, error } = await this.supabase.functions.invoke('create-checkout', {
      body: {
        priceId,
        supabaseUid: user.id,
        userEmail: user.email,
        stripeCustomerId: this.auth.stripeCustomerId(),
        mode,
        successUrl: successUrl || `${window.location.origin}/?upgraded=1`,
        cancelUrl: cancelUrl || window.location.href,
        trialEnd: options?.trialEnd,
      },
    });

    if (error) throw error;
    if (!data?.url) throw new Error('Nu am primit URL de checkout.');
    window.location.href = data.url;
  }

  async openCustomerPortal(returnUrl?: string) {
    const customerId = this.auth.stripeCustomerId();
    const userEmail = this.auth.user()?.email;
    
    if (!customerId && !userEmail) {
      throw new Error('Nu ești autentificat.');
    }

    const { data, error } = await this.supabase.functions.invoke('create-portal-session', {
      body: {
        customerId: customerId || undefined,
        userEmail: userEmail || undefined,
        returnUrl: returnUrl || window.location.href,
      },
    });

    if (error) throw error;
    if (!data?.url) throw new Error('Nu am primit URL de portal.');
    window.location.href = data.url;
  }

  async schedulePlanChange(priceId: string) {
    const user = this.auth.user();
    if (!user) throw new Error('Trebuie să fii autentificat pentru a programa schimbarea planului.');

    const { data, error } = await this.supabase.functions.invoke('schedule-plan-change', {
      body: {
        priceId,
        supabaseUid: user.id,
        userEmail: user.email,
        stripeCustomerId: this.auth.stripeCustomerId(),
      },
    });

    if (error) throw error;
    return data;
  }
}
