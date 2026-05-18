import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';
import { CloudflareCountryService } from './cloudflare-country.service';

/**
 * Platform Configuration Service
 * Keeps platform-specific branding while runtime features stay identical.
 */
@Injectable({
  providedIn: 'root',
})
export class PlatformConfigService {
  private readonly adSupportedBrand: boolean;
  private cloudflareCountry = inject(CloudflareCountryService);

  constructor() {
    this.adSupportedBrand = environment.features?.adSupported ?? false;
    this.initializeCountryDetection();
  }

  /**
   * Warm up geo info once so language/SEO helpers can read it later.
   */
  private initializeCountryDetection(): void {
    this.cloudflareCountry.getGeoInfo();
  }

  /**
   * Premium brand build.
   */
  get isPremiumPlatform(): boolean {
    return !this.isAdSupportedPlatform;
  }

  /**
   * Alternate brand build.
   */
  get isAdSupportedPlatform(): boolean {
    return this.adSupportedBrand;
  }

  /**
   * Both brands use the full authenticated product.
   */
  get hasAuthFeatures(): boolean {
    return true;
  }

  /**
   * Both brands use the same subscription model.
   */
  get hasUpgradeFeatures(): boolean {
    return true;
  }

  /**
   * Ads are disabled for both brands.
   */
  get hasAds(): boolean {
    return false;
  }

  /**
   * Public brand name shown in UI/SEO.
   */
  get brandName(): string {
    return this.isAdSupportedPlatform ? 'Mio Bebe' : 'Bebelul Meu';
  }

  /**
   * Compact technical brand id for asset paths, manifest ids and storage keys.
   */
  get brandSlug(): string {
    return this.isAdSupportedPlatform ? 'miobebe' : 'bebelulmeu';
  }
}
