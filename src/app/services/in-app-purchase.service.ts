import { Injectable, inject } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { AuthService } from './auth.service';
import { ToastService } from './toast.service';

export interface GooglePlayProduct {
  productId: string;
  title: string;
  price: string;
  priceMicros: number;
  currency: string;
  description: string;
}

export interface GooglePlayPurchase {
  productId: string;
  purchaseToken: string;
  purchaseTime: number;
  purchaseState: number; // 0 = purchased, 1 = canceled
  orderId: string;
}

@Injectable({
  providedIn: 'root'
})
export class InAppPurchaseService {
  private supabase = inject(SupabaseService).getClient();
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  private productIds = [
    'bebelulmeu_pro_monthly',
    'bebelulmeu_pro_quarterly',
    'bebelulmeu_pro_biannual',
    'bebelulmeu_pro_annual',
  ];

  private IapPlugin: any = null;

  async isAvailable(): Promise<boolean> {
    try {
      // Try to get the plugin from window object (loaded in native context)
      const win = window as any;
      return !!(win.IonIapPlugin || (window as any).plugins?.inAppPurchase);
    } catch (error) {
      return false;
    }
  }

  async initialize(): Promise<void> {
    try {
      // Try to load the plugin dynamically
      const win = window as any;
      if (win.IonIapPlugin) {
        this.IapPlugin = win.IonIapPlugin;
      }

      // Check if user has existing purchases
      await this.restorePurchases();
    } catch (error) {
      console.error('Failed to initialize IAP:', error);
    }
  }

  async getProducts(): Promise<GooglePlayProduct[]> {
    try {
      if (!this.IapPlugin) {
        console.warn('IAP Plugin not available');
        return [];
      }

      const products = await this.IapPlugin.getProducts();
      return products.map((p: any) => ({
        productId: p.id,
        title: p.title,
        price: p.price,
        priceMicros: p.priceMicros,
        currency: p.currency,
        description: p.description || '',
      }));
    } catch (error) {
      console.error('Error fetching products:', error);
      return [];
    }
  }

  async purchase(productId: string): Promise<boolean> {
    try {
      const user = this.auth.user();
      if (!user) {
        this.toast.show('Trebuie să fii autentificat');
        return false;
      }

      if (!this.IapPlugin) {
        console.error('IAP Plugin not available');
        this.toast.show('Eroare: In-App Purchase plugin not available');
        return false;
      }

      // Start purchase flow
      const result = await this.IapPlugin.purchase({
        productId: productId,
      });

      if (result && result.purchase) {
        // Verify purchase with backend
        const verified = await this.verifyPurchase(
          productId,
          result.purchase.transactionId || result.purchase.id,
          result.purchase.packageName || 'com.bebelulmeu'
        );

        if (verified) {
          this.toast.show('Upgrade realizat cu succes! 🎉');
          return true;
        } else {
          this.toast.show('Eroare la verificarea plății');
          return false;
        }
      }

      return false;
    } catch (error: any) {
      console.error('Purchase error:', error);
      if (error.message?.includes('User cancelled')) {
        // User cancelled, no toast needed
        return false;
      }
      this.toast.show('Eroare la procesarea plății');
      return false;
    }
  }

  async restorePurchases(): Promise<void> {
    try {
      if (!this.IapPlugin) {
        return;
      }

      const purchases = await this.IapPlugin.restorePurchases();

      if (purchases && purchases.length > 0) {
        // Verify all purchases
        for (const purchase of purchases) {
          await this.verifyPurchase(
            purchase.productId,
            purchase.transactionId || purchase.id,
            purchase.packageName || 'com.bebelulmeu'
          );
        }
      }
    } catch (error) {
      console.error('Error restoring purchases:', error);
    }
  }

  private async verifyPurchase(
    productId: string,
    transactionId: string,
    packageName: string
  ): Promise<boolean> {
    try {
      const user = this.auth.user();
      if (!user) return false;

      // Call Supabase Edge Function to verify with Google Play API
      const { data, error } = await this.supabase.functions.invoke(
        'verify-google-play-purchase',
        {
          body: {
            productId,
            transactionId,
            packageName,
          },
        }
      );

      if (error) {
        console.error('Verification error:', error);
        return false;
      }

      if (data?.success) {
        console.log('Purchase verified:', data);
        return true;
      }

      return false;
    } catch (error) {
      console.error('Error verifying purchase:', error);
      return false;
    }
  }

  /**
   * Get product details for UI display
   */
  getProductDetails(productId: string) {
    const mapping: Record<string, { interval: string; duration: string; durationDays: number }> = {
      bebelulmeu_pro_monthly: { 
        interval: 'monthly', 
        duration: 'o lună',
        durationDays: 30 
      },
      bebelulmeu_pro_quarterly: { 
        interval: 'quarterly', 
        duration: '3 luni',
        durationDays: 90 
      },
      bebelulmeu_pro_biannual: { 
        interval: 'biannual', 
        duration: '6 luni',
        durationDays: 180 
      },
      bebelulmeu_pro_annual: { 
        interval: 'annual', 
        duration: 'un an',
        durationDays: 365 
      },
    };
    return mapping[productId] || { interval: 'unknown', duration: 'necunoscut', durationDays: 0 };
  }
}
