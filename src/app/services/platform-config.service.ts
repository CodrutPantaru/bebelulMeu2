import { Injectable } from '@angular/core';

/**
 * Platform Configuration Service
 * Determines app features based on the hostname
 * 
 * - bebelulmeu.ro: Full features with auth/subscriptions (premium model)
 * - miobebe.com: Ad-supported, no auth required (free model)
 */
@Injectable({
  providedIn: 'root'
})
export class PlatformConfigService {
  private readonly hostname: string;
  
  constructor() {
    // Get current hostname (works in both browser and SSR)
    this.hostname = typeof window !== 'undefined' 
      ? window.location.hostname 
      : '';
  }

  /**
   * Check if running on bebelulmeu.ro (premium platform)
   */
  get isPremiumPlatform(): boolean {
    return this.hostname.includes('bebelulmeu.ro') || 
           this.hostname === '127.0.0.1';
  }

  /**
   * Check if running on miobebe.com (ad-supported platform)
   */
  get isAdSupportedPlatform(): boolean {
    return this.hostname.includes('miobebe.com') ||            this.hostname === 'localhost' // development
;
  }

  /**
   * Should show authentication features (login/register/logout)
   */
  get hasAuthFeatures(): boolean {
    return this.isPremiumPlatform;
  }

  /**
   * Should show upgrade/subscription features
   */
  get hasUpgradeFeatures(): boolean {
    return this.isPremiumPlatform;
  }

  /**
   * Should show ads
   */
  get hasAds(): boolean {
    return this.isAdSupportedPlatform;
  }

  /**
   * Platform display name
   */
  get platformName(): string {
    if (this.isPremiumPlatform) return 'Bebelul Meu';
    if (this.isAdSupportedPlatform) return 'Mio Bebe';
    return 'Mio Bebe';
  }

  /**
   * Get current hostname (for debugging)
   */
  get currentHostname(): string {
    return this.hostname;
  }
}
