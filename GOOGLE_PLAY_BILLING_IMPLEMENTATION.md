# Google Play Billing Implementation Plan

## Overview
Replace Stripe for Android with Google Play Billing (In-App Purchases) while keeping Stripe for web.

## Architecture

### Current State
- Stripe for all platforms (web + Android)
- Trial tracked in user_metadata (trial_started_at, trial_ends_at, trial_status)
- Plans stored in app_metadata (plan, plan_status)
- Supabase Edge Functions manage Stripe

### New State
- **Web**: Stripe only (no changes)
- **Android (Capacitor)**: Google Play Billing
- Shared backend: Supabase handles both payment systems
- Detect platform and route accordingly

## Implementation Steps

### Step 1: Set Up Google Play Billing Infrastructure

#### 1.1 Google Play Console Setup
- Create subscription products in Google Play Console:
  - `bebelulmeu_pro_monthly` (Monthly)
  - `bebelulmeu_pro_quarterly` (3 months)
  - `bebelulmeu_pro_biannual` (6 months)
  - `bebelulmeu_pro_annual` (Annual)
  
- Create trial offer (7-day free trial):
  - Assign to all subscription products
  - Set trial duration to 7 days

#### 1.2 Server Configuration
- Store Google Play API credentials in Supabase secrets
- Add Google Play verification endpoint to Supabase Edge Functions

### Step 2: Install Capacitor In-App Purchases Plugin

```bash
npm install @ionic-enterprise/inapp-purchase
npx cap sync android
```

Or use open-source alternative (free):
```bash
npm install capacitor-inapp-purchase
npx cap sync android
```

### Step 3: Create InAppPurchaseService (Angular)

**File**: `src/app/services/in-app-purchase.service.ts`

```typescript
import { Injectable, inject } from '@angular/core';
import { CapacitorInAppPurchase } from 'capacitor-inapp-purchase';
import { SupabaseService } from './supabase.service';

@Injectable({ providedIn: 'root' })
export class InAppPurchaseService {
  private supabase = inject(SupabaseService).getClient();

  async initializePlayBilling() {
    const products = [
      'bebelulmeu_pro_monthly',
      'bebelulmeu_pro_quarterly',
      'bebelulmeu_pro_biannual',
      'bebelulmeu_pro_annual',
    ];

    await CapacitorInAppPurchase.initialize({
      skus: products,
    });
  }

  async getPrices() {
    const products = await CapacitorInAppPurchase.getProducts();
    return products.map(p => ({
      id: p.productId,
      name: p.title,
      price: p.priceText,
      priceMicros: p.priceMicros,
    }));
  }

  async startPurchase(productId: string) {
    const result = await CapacitorInAppPurchase.purchase({
      productId,
    });

    if (result.purchaseToken) {
      // Send receipt to Supabase for verification
      await this.verifyAndApplyPurchase(productId, result.purchaseToken);
    }
  }

  async verifyAndApplyPurchase(productId: string, purchaseToken: string) {
    // Call Supabase Edge Function to verify with Google Play API
    const { data, error } = await this.supabase.functions.invoke('verify-google-play-purchase', {
      body: {
        productId,
        purchaseToken,
        packageName: 'com.bebelulmeu',
      },
    });

    if (error) throw error;
    return data;
  }

  async restorePurchases() {
    const purchases = await CapacitorInAppPurchase.getPurchaseHistory();
    
    // Verify and apply each purchase
    for (const purchase of purchases) {
      await this.verifyAndApplyPurchase(purchase.productId, purchase.purchaseToken);
    }
  }
}
```

### Step 4: Create Google Play Verification Edge Function

**File**: `supabase/functions/verify-google-play-purchase/index.ts`

```typescript
import { serve } from "https://deno.land/std@0.136.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.0";

const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  try {
    // Get JWT from Authorization header
    const authHeader = req.headers.get("authorization");
    const jwt = authHeader?.replace("Bearer ", "");

    if (!jwt) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }

    // Verify JWT and get user
    const { data: { user }, error: userError } = await supabase.auth.getUser(jwt);

    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Invalid token" }), { status: 401 });
    }

    const { productId, purchaseToken, packageName } = await req.json();

    // Verify purchase with Google Play API
    const accessToken = await getGooglePlayAccessToken();
    const purchaseData = await verifyGooglePlayPurchase(
      packageName,
      productId,
      purchaseToken,
      accessToken
    );

    if (purchaseData.purchaseState === 0) { // 0 = purchased
      // Get product type and duration
      const { interval, durationDays } = getProductDetails(productId);

      // Update user trial/pro status
      const trialEndsAt = new Date();
      trialEndsAt.setDate(trialEndsAt.getDate() + durationDays);

      const { error: updateError } = await supabase.auth.admin.updateUserById(user.id, {
        user_metadata: {
          trial_started_at: new Date().toISOString(),
          trial_ends_at: trialEndsAt.toISOString(),
          trial_status: "active",
          google_play_purchase_token: purchaseToken,
          google_play_product_id: productId,
        },
        app_metadata: {
          plan: "pro",
          plan_status: "trialing",
        },
      });

      if (updateError) throw updateError;

      return new Response(JSON.stringify({ 
        success: true, 
        message: "Pro access activated",
        endsAt: trialEndsAt,
      }), { status: 200 });
    }

    return new Response(JSON.stringify({ error: "Purchase invalid" }), { status: 400 });
  } catch (error) {
    console.error("Error:", error);
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
});

async function getGooglePlayAccessToken() {
  // Use service account credentials to get OAuth token
  const serviceAccountJson = JSON.parse(Deno.env.get("GOOGLE_PLAY_SERVICE_ACCOUNT")!);

  const response = await fetch("https://www.googleapis.com/oauth2/v4/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: createJWT(serviceAccountJson),
    }).toString(),
  });

  const data = await response.json();
  return data.access_token;
}

function createJWT(serviceAccount: any) {
  // Create JWT token for Google API authentication
  // (Use jose library or implement manually)
  // This is a simplified placeholder
  return ""; // Implement JWT signing
}

async function verifyGooglePlayPurchase(
  packageName: string,
  productId: string,
  purchaseToken: string,
  accessToken: string
) {
  const response = await fetch(
    `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${packageName}/purchases/products/${productId}/tokens/${purchaseToken}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (!response.ok) throw new Error("Invalid purchase token");
  return response.json();
}

function getProductDetails(productId: string) {
  const mapping: Record<string, { interval: string; durationDays: number }> = {
    bebelulmeu_pro_monthly: { interval: "monthly", durationDays: 30 },
    bebelulmeu_pro_quarterly: { interval: "quarterly", durationDays: 90 },
    bebelulmeu_pro_biannual: { interval: "biannual", durationDays: 180 },
    bebelulmeu_pro_annual: { interval: "annual", durationDays: 365 },
  };
  return mapping[productId] || { interval: "unknown", durationDays: 7 };
}
```

### Step 5: Update UpgradeComponent for Mobile

**File**: `src/app/components/upgrade/upgrade.component.ts`

Add platform detection and routing:

```typescript
import { Capacitor } from '@capacitor/core';
import { InAppPurchaseService } from '../../services/in-app-purchase.service';

export class UpgradeComponent implements OnInit {
  // ... existing code ...
  private iapService = inject(InAppPurchaseService);

  async ngOnInit() {
    // Detect if running on Android with Capacitor
    if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android') {
      await this.iapService.initializePlayBilling();
    }
  }

  async startUpgrade(plan: any) {
    const isNative = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';

    if (isNative) {
      // Use Google Play Billing
      await this.iapService.startPurchase(plan.googlePlayId);
    } else {
      // Use Stripe
      await this.stripe.startCheckout(plan.priceId);
    }
  }

  async startTrial() {
    const isNative = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';

    if (isNative) {
      // Start 7-day free trial using Google Play's built-in trial
      // User gets 7-day free trial when starting subscription
      const plan = this.plans.find(p => p.id === 'monthly'); // Default to monthly
      await this.iapService.startPurchase(plan!.googlePlayId);
    } else {
      // Use existing Stripe trial logic
      await this.stripe.startCheckout(plan.priceId, null, null, 'subscription', {
        trialEnd: Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60,
      });
    }
  }
}
```

### Step 6: Update Plan Configuration

**File**: `src/app/components/upgrade/upgrade.component.ts`

```typescript
plans = [
  {
    id: 'monthly',
    name: 'Lunar',
    price: 10,
    interval: 'pe lună',
    priceId: environment.stripe.priceIds.monthly,
    googlePlayId: 'bebelulmeu_pro_monthly', // Add this
    popular: false,
    savings: null,
    discount: 0
  },
  // ... other plans with googlePlayId ...
];
```

### Step 7: Add Restore Purchases Button

For Android users to restore previous purchases:

```typescript
async restorePurchases() {
  if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android') {
    await this.iapService.restorePurchases();
    this.toast.show('Achiziții restaurate');
  }
}
```

## Database Schema

Already compatible! No changes needed to:
- `user_metadata`: Stores trial_started_at, trial_ends_at, trial_status
- `app_metadata`: Stores plan, plan_status

Just add to user_metadata:
- `google_play_purchase_token`: For verification
- `google_play_product_id`: Track which product was purchased

## Security Considerations

1. **Server-side Verification**: Always verify Google Play purchases on backend
2. **Token Storage**: Securely store purchase tokens in Supabase
3. **JWT in Headers**: All API calls use authenticated JWT
4. **Replay Protection**: Verify purchase tokens are not reused
5. **Expiration Handling**: Check trial_ends_at before granting access

## Testing

### Local Testing
1. Use Google Play Console's internal testing tracks
2. Add test accounts to your Google Play app
3. Install APK on test device
4. Purchase with test accounts (no real charges)

### Emulator Testing
- Google Play Services required on emulator
- Use pre-configured API 35 emulator image

## Migration Path

1. Deploy new code with platform detection (Stripe still works)
2. Add Google Play credentials to Supabase secrets
3. Deploy Edge Function for purchase verification
4. Users on Android automatically use Google Play Billing
5. Web users continue with Stripe
6. Existing trials/subscriptions unchanged

## Advantages of Google Play Billing

✅ Better Android UX (no redirect to browser)
✅ Works offline (initial purchase)
✅ Integrated with device payment methods
✅ Lower fraud rates
✅ Native 7-day free trial support
✅ Automatic subscription management via Play Store
✅ Better Android Market compliance

## Cost Impact

- Google Play: 30% commission (standard)
- Stripe: 2.9% + €0.30 per transaction
- For small purchases, Google Play costs more
- Consider offering higher monthly price on Google Play vs Stripe ($10 vs $9) to offset

## Next Steps

1. Get Google Play service account credentials
2. Create products in Google Play Console
3. Implement InAppPurchaseService
4. Deploy verification Edge Function
5. Test with internal testing tracks
6. Gradual rollout to production
