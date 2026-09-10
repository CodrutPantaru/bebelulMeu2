import { TestBed } from '@angular/core/testing';
import { ConsentService } from './consent.service';

describe('ConsentService', () => {
  const storageKey = 'bebelul-meu:privacy-consent:v1';

  beforeEach(() => {
    localStorage.removeItem(storageKey);
    TestBed.configureTestingModule({ providers: [ConsentService] });
  });

  afterEach(() => {
    localStorage.removeItem(storageKey);
  });

  it('requires a decision when no stored preference exists', () => {
    const service = TestBed.inject(ConsentService);

    expect(service.needsDecision()).toBe(true);
    expect(service.analyticsAllowed()).toBe(false);
  });

  it('stores an analytics acceptance', () => {
    const service = TestBed.inject(ConsentService);

    service.acceptAnalytics();

    expect(service.needsDecision()).toBe(false);
    expect(service.analyticsAllowed()).toBe(true);
    expect(JSON.parse(localStorage.getItem(storageKey) ?? '{}').analytics).toBe(true);
  });

  it('stores a rejection without disabling necessary storage', () => {
    const service = TestBed.inject(ConsentService);

    service.rejectAnalytics();

    expect(service.analyticsAllowed()).toBe(false);
    expect(service.preferences()?.necessary).toBe(true);
  });
});
