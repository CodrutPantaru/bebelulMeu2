import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';
import { CloudflareCountryService } from './cloudflare-country.service';

/**
 * Platform Configuration Service
 * Determines app features based on the hostname
 * 
 * - bebelulmeu.ro: Full features with auth/subscriptions (premium model)
 * - miobebe.com: Ad-supported, no auth required (free model)
 * 
 * For adSupported platforms, integrates Cloudflare country detection for SEO
 */
@Injectable({
  providedIn: 'root'
})
export class PlatformConfigService {
  private readonly adSupported: boolean;
  private cloudflareCountry = inject(CloudflareCountryService);
  
  constructor() {
    // Ads support is controlled via environment flag
    this.adSupported = environment.features?.adSupported ?? false;
    
    // Initialize Cloudflare country detection only for ad-supported platforms
    if (this.adSupported) {
      this.initializeCountryDetection();
    }
  }
  
  /**
   * Initialize country detection for SEO optimization
   * Only runs on ad-supported platforms
   */
  private initializeCountryDetection(): void {
    const geoInfo = this.cloudflareCountry.getGeoInfo();
    console.log('[PlatformConfig] Geo-targeting info:', geoInfo);
  }

  /**
   * Check if running on bebelulmeu.ro (premium platform)
   */
  get isPremiumPlatform(): boolean {
    return !this.isAdSupportedPlatform
  }

  /**
   * Check if running on miobebe.com (ad-supported platform)
   */
  get isAdSupportedPlatform(): boolean {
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
