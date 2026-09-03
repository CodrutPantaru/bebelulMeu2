import { TestBed } from '@angular/core/testing';
import { AffiliateAttributionService } from './affiliate-attribution.service';

describe('AffiliateAttributionService', () => {
  let service: AffiliateAttributionService;

  beforeEach(() => {
    localStorage.clear();
    window.history.replaceState({}, '', '/');
    TestBed.configureTestingModule({ providers: [AffiliateAttributionService] });
    service = TestBed.inject(AffiliateAttributionService);
  });

  afterEach(() => {
    localStorage.clear();
    window.history.replaceState({}, '', '/');
  });

  it('captures and normalizes a referral code', () => {
    window.history.replaceState({}, '', '/?ref=ivana-poku');

    const attribution = service.captureFromCurrentUrl();

    expect(attribution?.code).toBe('IVANA-POKU');
    expect(service.getAttribution()?.code).toBe('IVANA-POKU');
  });

  it('ignores malformed referral codes', () => {
    window.history.replaceState({}, '', '/?ref=%3Cscript%3E');

    expect(service.captureFromCurrentUrl()).toBeNull();
    expect(service.getAttribution()).toBeNull();
  });

  it('removes expired attribution', () => {
    localStorage.setItem('affiliate-attribution-v1', JSON.stringify({
      code: 'IVANA',
      capturedAt: '2020-01-01T00:00:00.000Z',
      expiresAt: '2020-01-02T00:00:00.000Z',
      landingPath: '/?ref=ivana',
    }));

    expect(service.getAttribution()).toBeNull();
    expect(localStorage.getItem('affiliate-attribution-v1')).toBeNull();
  });
});
