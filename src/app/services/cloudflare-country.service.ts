import { Injectable, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { signal, computed } from '@angular/core';

/**
 * Cloudflare Country Detection Service
 * 
 * Reads the country code from Cloudflare's CF-IPCountry header
 * which is automatically added to requests by Cloudflare
 * 
 * The header value is available in the `cf-ipcountry` cookie
 * or can be extracted from response headers
 * 
 * Usage: This should be used ONLY for ad-supported platforms (adSupported)
 * to enable proper SEO and geo-targeting
 */
@Injectable({
  providedIn: 'root'
})
export class CloudflareCountryService {
  private document = inject(DOCUMENT);
  
  // Signal to store detected country code
  private countryCodeSignal = signal<string | null>(null);
  
  // Computed signal for country code
  public countryCode = computed(() => this.countryCodeSignal());
  
  constructor() {
    this.detectCountry();
  }
  
  /**
   * Detect country from Cloudflare CF-IPCountry header
   * This is automatically injected by Cloudflare on their enterprise plans
   */
  private detectCountry(): void {
    try {
      // Method 1: Check for cf-ipcountry cookie
      const country = this.getCountryFromCookie();
      if (country) {
        this.countryCodeSignal.set(country);
        console.log(`[Cloudflare] Country detected from cookie: ${country}`);
        return;
      }
      
      // Method 2: Check if Cloudflare set the header as a custom header in HTML
      const countryFromMeta = this.getCountryFromMeta();
      if (countryFromMeta) {
        this.countryCodeSignal.set(countryFromMeta);
        console.log(`[Cloudflare] Country detected from meta: ${countryFromMeta}`);
        return;
      }
      
      console.log('[Cloudflare] No country data detected');
    } catch (error) {
      console.error('[Cloudflare] Error detecting country:', error);
    }
  }
  
  /**
   * Get country code from cf-ipcountry cookie
   * Cloudflare sets this automatically (requires Cloudflare plan with this feature)
   */
  private getCountryFromCookie(): string | null {
    const name = 'user_country=';
    const decodedCookie = decodeURIComponent(this.document.cookie);
    const cookieArray = decodedCookie.split(';');
    
    for (let cookie of cookieArray) {
      cookie = cookie.trim();
      if (cookie.indexOf(name) === 0) {
        return cookie.substring(name.length, cookie.length);
      }
    }
    
    return null;
  }
  
  /**
   * Get country from meta tag (alternative method)
   * Could be set in index.html by server-side code
   */
  private getCountryFromMeta(): string | null {
    try {
      const metaTag = this.document.querySelector('meta[name="cf-ipcountry"]');
      return metaTag?.getAttribute('content') ?? null;
    } catch {
      return null;
    }
  }
  
  /**
   * Check if a country is in the supported list for ads
   * Can be extended based on ad partner requirements
   */
  public isSupportedCountryForAds(countryCode: string): boolean {
    // List of countries where ads are supported/profitable
    const supportedCountries = [
      'US', 'GB', 'CA', 'AU', 'DE', 'FR', 'IT', 'ES', 'NL', 'BE',
      'AT', 'CH', 'SE', 'NO', 'DK', 'FI', 'PL', 'CZ', 'SK', 'IE',
      'NZ', 'SG', 'HK', 'JP', 'KR', 'BR', 'MX', 'AR', 'IN', 'RO',
      'BG', 'HR', 'HU', 'LT', 'LV', 'EE', 'PT', 'GR', 'TR'
    ];
    
    return supportedCountries.includes(countryCode.toUpperCase());
  }
  
  /**
   * Get all detected geo information for SEO purposes
   */
  public getGeoInfo(): { country: string | null; supported: boolean } {
    const country = this.countryCode();
    return {
      country,
      supported: country ? this.isSupportedCountryForAds(country) : false
    };
  }
  
  /**
   * Get default language based on country code
   * Maps country to its primary language for auto-selection
   */
  public getDefaultLanguageForCountry(countryCode: string | null): string {
    if (!countryCode) {
      return 'ro'; // Default fallback
    }

    const countryToLanguage: Record<string, string> = {
      // Romania
      'RO': 'ro',
      // English-speaking countries
      'US': 'en', 'GB': 'en', 'AU': 'en', 'NZ': 'en', 'IE': 'en',
      'CA': 'en', 'SG': 'en', 'HK': 'en',
      // French-speaking
      'FR': 'fr', 'BE': 'fr',
      // Italian
      'IT': 'it',
      // Spanish
      'ES': 'es', 'MX': 'es', 'AR': 'es', 'BR': 'pt',
      // German
      'DE': 'de', 'AT': 'de', 'CH': 'de',
      // Dutch
      'NL': 'nl',
      // Polish
      'PL': 'pl',
      // Portuguese
      'PT': 'pt',
      // Other European (default to their language if available)
      'BG': 'en', // Bulgarian - fallback to RO
      'HR': 'en', // Croatian - fallback to RO
      'HU': 'en', // Hungarian - fallback to RO
      'LT': 'en', // Lithuanian - fallback to RO
      'LV': 'en', // Latvian - fallback to RO
      'EE': 'en', // Estonian - fallback to RO
      'CZ': 'en', // Czech - fallback to RO
      'SK': 'en', // Slovak - fallback to RO
      'DK': 'en', // Denmark - use English
      'SE': 'en', // Sweden - use English
      'NO': 'en', // Norway - use English
      'FI': 'en', // Finland - use English
      'GR': 'en', // Greece - use English
      'TR': 'en', // Turkey - use English
      'IN': 'en', // India - use English
      'JP': 'en', // Japan - use English
      'KR': 'en'  // South Korea - use English
    };

    return countryToLanguage[countryCode.toUpperCase()] || 'ro';
  }
  
  /**
   * Force refresh country detection
   * Useful for testing or manual updates
   */
  public refreshDetection(): void {
    this.detectCountry();
  }
}
