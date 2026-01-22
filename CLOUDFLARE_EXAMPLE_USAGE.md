/**
 * Example: Utilizarea CloudflareCountryService în componente
 * 
 * Acest exemplu arată cum să integrați detecția țării Cloudflare
 * în componentele Angular pentru SEO și geo-targeting.
 */

// ============================================
// 1. ÎN LANDING COMPONENT
// ============================================

// Adăugați în imports:
import { CloudflareCountryService } from '../../services/cloudflare-country.service';

// În component class:
export class LandingComponent implements OnInit, OnDestroy {
  private cloudflareCountry = inject(CloudflareCountryService);
  private seoService = inject(SeoService);
  private platformConfig = inject(PlatformConfigService);

  ngOnInit() {
    // ... cod existent ...
    
    // Detecție țară pentru SEO (doar pt ad-supported)
    this.initializeGeoTargeting();
  }

  private initializeGeoTargeting(): void {
    // Doar pentru platforme ad-supported
    if (!this.platformConfig.isAdSupportedPlatform) {
      return;
    }

    // Obțineți informații geo
    const geoInfo = this.cloudflareCountry.getGeoInfo();
    console.log('Geo Info:', geoInfo);
    // Output: { country: "RO", supported: true }

    // Logare analytics SEO
    this.seoService.logGeoTargetingAnalytics(
      '/home',
      'Home Page'
    );

    // Setare hreflang tags pentru SEO
    if (geoInfo.country) {
      this.seoService.setHrefLangTags('https://miobebe.com/home', [geoInfo.country]);
    }
  }
}

// ============================================
// 2. ÎN TEMPLATE HTML
// ============================================

<!-- Afișare țară pentru debugging -->
<ng-container *ngIf="(cloudflareCountry.countryCode() as country) && country !== null">
  <div class="geo-debug" *ngIf="false">
    <!-- Hidden by default, activate for debugging -->
    Vizitator din: {{ country }}
    Anunțuri suportate: {{ cloudflareCountry.getGeoInfo().supported }}
  </div>
</ng-container>

<!-- Afișare conținut specific per țară -->
<ng-container *ngIf="cloudflareCountry.countryCode() === 'RO'">
  <div class="romanian-content">
    <!-- Conținut specific pentru România -->
  </div>
</ng-container>

<!-- ============================================
3. ÎN SERVICIU CUSTOM (EXAMPLE)
============================================ -->

import { Injectable, inject } from '@angular/core';
import { CloudflareCountryService } from './cloudflare-country.service';
import { SeoService } from './seo.service';
import { PlatformConfigService } from './platform-config.service';

@Injectable({
  providedIn: 'root'
})
export class GeoTargetingService {
  private cloudflareCountry = inject(CloudflareCountryService);
  private seoService = inject(SeoService);
  private platformConfig = inject(PlatformConfigService);

  /**
   * Obțineți URL-ul specific țării
   */
  getCountrySpecificUrl(baseUrl: string): string {
    if (!this.platformConfig.isAdSupportedPlatform) {
      return baseUrl;
    }

    const country = this.cloudflareCountry.countryCode();
    return country ? `${baseUrl}?country=${country}` : baseUrl;
  }

  /**
   * Verificați dacă sunt anunțuri suportate
   */
  areAdsSupported(): boolean {
    return this.seoService.isCountrySupportedForAds();
  }

  /**
   * Logare analytics cu țară
   */
  logWithCountry(action: string, label: string, value?: number): void {
    const geoInfo = this.cloudflareCountry.getGeoInfo();
    console.log('Analytics:', {
      action,
      label,
      value,
      country: geoInfo.country,
      timestamp: new Date().toISOString()
    });
    // TODO: Trimitere date la Google Analytics sau alt serviciu
  }

  /**
   * Obțineți text localizat pentru țară
   */
  getLocalizedText(textMap: Record<string, string>, fallback: string): string {
    const country = this.cloudflareCountry.countryCode();
    return country && textMap[country] ? textMap[country] : fallback;
  }
}

// ============================================
// 4. EXEMPLU DE UTILIZARE ÎN COMPONENȚĂ
// ============================================

export class AdComponent implements OnInit {
  private geoTargeting = inject(GeoTargetingService);

  ngOnInit() {
    // Verificare support anunțuri
    if (this.geoTargeting.areAdsSupported()) {
      this.loadAds();
    }

    // Logare cu țară
    this.geoTargeting.logWithCountry('ad_view', 'homepage', 1);

    // Text localizat
    const message = this.geoTargeting.getLocalizedText({
      'US': 'Welcome to our US version!',
      'RO': 'Bine ți-am gasit pe versiunea română!',
      'GB': 'Welcome to our UK version!'
    }, 'Welcome!');

    console.log(message);
  }

  private loadAds(): void {
    // Încarcați anunțuri
  }
}

// ============================================
// 5. TESTING
// ============================================

import { TestBed } from '@angular/core/testing';
import { CloudflareCountryService } from './cloudflare-country.service';

describe('CloudflareCountryService', () => {
  let service: CloudflareCountryService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [CloudflareCountryService]
    });
    service = TestBed.inject(CloudflareCountryService);
  });

  it('should detect country from cookie', () => {
    // Mock cookie
    Object.defineProperty(document, 'cookie', {
      writable: true,
      value: 'cf-ipcountry=RO; path=/'
    });

    const geoInfo = service.getGeoInfo();
    expect(geoInfo.country).toBe('RO');
  });

  it('should check if country supports ads', () => {
    expect(service.isSupportedCountryForAds('US')).toBe(true);
    expect(service.isSupportedCountryForAds('RO')).toBe(true);
  });

  it('should return supported false for unsupported countries', () => {
    expect(service.isSupportedCountryForAds('XX')).toBe(false);
  });
});
