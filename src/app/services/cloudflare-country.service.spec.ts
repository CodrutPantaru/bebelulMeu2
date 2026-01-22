import { TestBed } from '@angular/core/testing';
import { DOCUMENT } from '@angular/common';
import { CloudflareCountryService } from './cloudflare-country.service';

describe('CloudflareCountryService', () => {
  let service: CloudflareCountryService;
  let documentMock: Document;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [CloudflareCountryService]
    });
    service = TestBed.inject(CloudflareCountryService);
    documentMock = TestBed.inject(DOCUMENT);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('isSupportedCountryForAds', () => {
    it('should return true for supported countries', () => {
      const supportedCountries = ['US', 'GB', 'RO', 'DE', 'FR', 'CA', 'AU'];
      supportedCountries.forEach(country => {
        expect(service.isSupportedCountryForAds(country)).toBe(true);
      });
    });

    it('should return false for unsupported countries', () => {
      const unsupportedCountries = ['XX', 'YY', 'ZZ'];
      unsupportedCountries.forEach(country => {
        expect(service.isSupportedCountryForAds(country)).toBe(false);
      });
    });

    it('should be case-insensitive', () => {
      expect(service.isSupportedCountryForAds('ro')).toBe(true);
      expect(service.isSupportedCountryForAds('RO')).toBe(true);
      expect(service.isSupportedCountryForAds('Ro')).toBe(true);
    });
  });

  describe('getGeoInfo', () => {
    it('should return geo info object', () => {
      const geoInfo = service.getGeoInfo();
      expect(geoInfo).toBeDefined();
      expect(geoInfo.country === null || typeof geoInfo.country === 'string').toBe(true);
      expect(typeof geoInfo.supported === 'boolean').toBe(true);
    });

    it('should return supported=false when country is null', () => {
      const geoInfo = service.getGeoInfo();
      if (geoInfo.country === null) {
        expect(geoInfo.supported).toBe(false);
      }
    });
  });

  describe('countryCode signal', () => {
    it('should be a signal that returns string or null', () => {
      const code = service.countryCode();
      expect(code === null || typeof code === 'string').toBe(true);
    });
  });

  describe('refreshDetection', () => {
    it('should re-run detection without errors', () => {
      expect(() => {
        service.refreshDetection();
      }).not.toThrow();
      
      const code = service.countryCode();
      expect(code === null || typeof code === 'string').toBe(true);
    });
  });

  describe('Common EU countries', () => {
    const euCountries = ['RO', 'BG', 'HR', 'HU', 'LT', 'LV', 'EE', 'CZ', 'SK', 'PL'];
    
    euCountries.forEach(country => {
      it(`should support ${country}`, () => {
        expect(service.isSupportedCountryForAds(country)).toBe(true);
      });
    });
  });

  describe('Common non-EU countries', () => {
    const nonEuCountries = ['US', 'CA', 'AU', 'NZ', 'BR', 'MX', 'AR', 'IN', 'SG', 'HK', 'JP', 'KR'];
    
    nonEuCountries.forEach(country => {
      it(`should support ${country}`, () => {
        expect(service.isSupportedCountryForAds(country)).toBe(true);
      });
    });
  });

  describe('Cookie detection', () => {
    it('should attempt to detect country on initialization', () => {
      // Service initializes and tries to detect country
      // Whether it succeeds depends on the cookie being present
      const geoInfo = service.getGeoInfo();
      expect(geoInfo).toBeDefined();
      expect(geoInfo.country === null || typeof geoInfo.country === 'string').toBe(true);
    });
  });
});
