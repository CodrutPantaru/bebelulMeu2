import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';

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
  private readonly adSupported: boolean;
  
  constructor() {
    // Ads support is controlled via environment flag
    this.adSupported = environment.features?.adSupported ?? false;
  }

  /**
   * Check if running on bebelulmeu.ro (premium platform)
   */
  get isPremiumPlatform(): boolean {
    console.log('isPremiumPlatform check:', !this.isAdSupportedPlatform);
    return !this.isAdSupportedPlatform
  }

  /**
   * Check if running on miobebe.com (ad-supported platform)
   */
  get isAdSupportedPlatform(): boolean {
    console.log('isAdSupportedPlatform check:', this.adSupported);
    return this.adSupported;
  }

  /**
   * Should show authentication features (login/register/logout)
   */
  get hasAuthFeatures(): boolean {
    return !this.isAdSupportedPlatform;
  }

  /**
   * Should show upgrade/subscription features
   */
  get hasUpgradeFeatures(): boolean {
    return !this.isAdSupportedPlatform;
  }

  /**
   * Should show ads
   */
  get hasAds(): boolean {
    return this.isAdSupportedPlatform;
  }

  /**
   * Brand name shown in UI
   * - Ad-supported builds: "Mio Bebe"
   * - Premium (no ads) builds: "Bebelul Meu"
   */
  get brandName(): string {
    return this.isAdSupportedPlatform ? 'Mio Bebe' : 'Bebelul Meu';
  }
}
