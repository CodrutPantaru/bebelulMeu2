/**
 * Environment configuration service
 * Centralizes access to environment variables with fallbacks
 */
declare const process: { env?: Record<string, string | undefined> } | undefined;

export class EnvConfig {
  /**
   * Get environment variable with fallback
   * In production, these should come from build-time replacements or runtime config
   */
  static get(key: string, fallback: string = ''): string {
    // Prefer build-time vars (e.g., Cloudflare Pages)
    if (typeof process !== 'undefined' && process?.env?.[key]) {
      return process.env[key] as string;
    }

    // Runtime override via injected window.__env__
    if (typeof window !== 'undefined' && (window as any).__env__) {
      const value = (window as any).__env__[key];
      return value === undefined || value === null || value === '' ? fallback : String(value);
    }
    return fallback;
  }

  static getBoolean(key: string, fallback: boolean = false): boolean {
    const value = this.get(key, fallback.toString());
    return value === 'true' || value === '1';
  }

  // Supabase Configuration
  static get supabaseUrl(): string {
    return this.get('SUPABASE_URL', 'https://onpmkgcrxyfkwpkdqxep.supabase.co');
  }

  static get supabaseAnonKey(): string {
    return this.get('SUPABASE_ANON_KEY', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9ucG1rZ2NyeHlma3dwa2RxeGVwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcyMjY3MDYsImV4cCI6MjA4MjgwMjcwNn0.J9ajU7qKb7TSp4WFp63tvHAsopbrizPJExyaOiJS6RQ');
  }

  // Google OAuth
  static get googleClientId(): string {
    return this.get('GOOGLE_CLIENT_ID', '319311387708-4r6fbfqktsrr9stf3dpo5k1o2kmj8jpi.apps.googleusercontent.com');
  }

  // Stripe Configuration
  static get stripePriceId(): string {
    return this.get('STRIPE_PRICE_ID', 'price_1Sm9mR6PcxpZDP11WIAEHAjx');
  }

  static get stripePriceIdMonthly(): string {
    return this.get('STRIPE_PRICE_ID_MONTHLY', 'price_1Sm9mR6PcxpZDP11WIAEHAjx');
  }

  static get stripePriceIdQuarterly(): string {
    return this.get('STRIPE_PRICE_ID_QUARTERLY', 'price_1Sm9z96PcxpZDP11ALyhpf4G');
  }

  static get stripePriceIdBiannual(): string {
    return this.get('STRIPE_PRICE_ID_BIANNUAL', 'price_1Sm9o46PcxpZDP11PsLvIzXb');
  }

  static get stripePriceIdAnnual(): string {
    return this.get('STRIPE_PRICE_ID_ANNUAL', 'price_1Sm9zp6PcxpZDP11wP8SMAdB');
  }

  static get stripePriceIdLifetime(): string {
    return this.get('STRIPE_PRICE_ID_LIFETIME', 'price_1Sm9le6PcxpZDP11rcBoWlNv');
  }

  // Get price ID by billing period
  static getStripePriceId(period: 'monthly' | 'quarterly' | 'biannual' | 'annual' | 'lifetime' = 'monthly'): string {
    switch (period) {
      case 'monthly':
        return this.stripePriceIdMonthly;
      case 'quarterly':
        return this.stripePriceIdQuarterly;
      case 'biannual':
        return this.stripePriceIdBiannual;
      case 'annual':
        return this.stripePriceIdAnnual;
      case 'lifetime':
        return this.stripePriceIdLifetime;
      default:
        return this.stripePriceId; // fallback
    }
  }

  // Feature Flags
  static get enableAnalytics(): boolean {
    return this.getBoolean('ENABLE_ANALYTICS', false);
  }

  static get gaMeasurementId(): string {
    return this.get('GA_MEASUREMENT_ID', '');
  }

  static get enableErrorTracking(): boolean {
    return this.getBoolean('ENABLE_ERROR_TRACKING', false);
  }

  // Ads configuration
  static get adSupported(): boolean {
    return this.getBoolean('AD_SUPPORTED', false);
  }

  /**
   * Sync environment to window.__env__ for early scripts (index.html)
   * Should be called during app initialization
   */
  static syncToWindow(): void {
    if (typeof window !== 'undefined') {
      (window as any).__env__ = (window as any).__env__ || {};
      (window as any).__env__.AD_SUPPORTED = this.adSupported;
    }
  }
}

/**
 * Runtime configuration loader
 * Load this script before Angular app bootstraps
 */
export function loadEnvironmentConfig(): Promise<void> {
  return new Promise((resolve) => {
    // In production, load from a config.json file
    // For now, we'll use the environment files
    if (typeof window !== 'undefined') {
      (window as any).__env__ = (window as any).__env__ || {};
    }
    resolve();
  });
}
