import { EnvConfig } from '../app/config/env.config';

export const environment = {
  production: false,
  supabase: {
    url: EnvConfig.supabaseUrl,
    anonKey: EnvConfig.supabaseAnonKey,
  },
  stripe: {
    priceId: EnvConfig.stripePriceId, // Legacy
    priceIds: {
      monthly: EnvConfig.stripePriceIdMonthly,
      quarterly: EnvConfig.stripePriceIdQuarterly,
      biannual: EnvConfig.stripePriceIdBiannual,
      annual: EnvConfig.stripePriceIdAnnual,
      lifetime: EnvConfig.stripePriceIdLifetime,
    },
    getPriceId: (period: 'monthly' | 'quarterly' | 'biannual' | 'annual' | 'lifetime') => EnvConfig.getStripePriceId(period),
  },
  googleClientId: EnvConfig.googleClientId,
  analytics: {
    measurementId: EnvConfig.gaMeasurementId,
  },
  features: {
    enableAnalytics: EnvConfig.enableAnalytics,
    enableErrorTracking: EnvConfig.enableErrorTracking,
    adSupported: EnvConfig.adSupported,
  },
};
