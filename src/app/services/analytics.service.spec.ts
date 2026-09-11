import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { environment } from '../../environments/environment';
import { AnalyticsService } from './analytics.service';
import { ConsentService } from './consent.service';

@Component({ standalone: true, template: '' })
class AnalyticsTestPage {}

describe('AnalyticsService consent gate', () => {
  const storageKey = 'bebelul-meu:privacy-consent:v1';
  const originalEnabled = environment.features.enableAnalytics;
  const originalMeasurementId = environment.analytics.measurementId;

  beforeEach(() => {
    localStorage.removeItem(storageKey);
    document.querySelectorAll('script[data-bebelul-analytics]').forEach((script) => script.remove());
    delete window.gtag;
    delete window.dataLayer;
    environment.features.enableAnalytics = true;
    environment.analytics.measurementId = 'G-TEST123';
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'feeding', component: AnalyticsTestPage },
          { path: 'sleeping', component: AnalyticsTestPage },
          { path: 'care/:section', component: AnalyticsTestPage },
        ]),
      ],
    });
  });

  afterEach(() => {
    localStorage.removeItem(storageKey);
    document.querySelectorAll('script[data-bebelul-analytics]').forEach((script) => script.remove());
    delete window.gtag;
    delete window.dataLayer;
    environment.features.enableAnalytics = originalEnabled;
    environment.analytics.measurementId = originalMeasurementId;
    vi.restoreAllMocks();
  });

  it('does not load Google Analytics before a decision', () => {
    TestBed.inject(AnalyticsService);
    TestBed.flushEffects();

    expect(document.querySelector('script[data-bebelul-analytics]')).toBeNull();
  });

  it('loads Google Analytics only after acceptance', () => {
    const gtag = vi.fn();
    window.gtag = gtag;
    TestBed.inject(AnalyticsService);
    const consent = TestBed.inject(ConsentService);

    consent.acceptAnalytics();
    TestBed.flushEffects();

    const script = document.querySelector<HTMLScriptElement>('script[data-bebelul-analytics]');
    expect(script).not.toBeNull();
    expect(script?.src).toContain('G-TEST123');

    const jsCall = gtag.mock.calls.find(([command]) => command === 'js');
    expect(jsCall).toEqual(['js', expect.any(Date)]);
  });

  it('keeps Google Analytics unloaded after rejection', () => {
    TestBed.inject(AnalyticsService);
    const consent = TestBed.inject(ConsentService);

    consent.rejectAnalytics();
    TestBed.flushEffects();

    expect(document.querySelector('script[data-bebelul-analytics]')).toBeNull();
  });

  it('tracks app access and active session duration after consent', async () => {
    const now = vi.spyOn(Date, 'now').mockReturnValue(1_000);
    const gtag = vi.fn();
    window.gtag = gtag;
    TestBed.inject(AnalyticsService);
    const consent = TestBed.inject(ConsentService);

    consent.acceptAnalytics();
    TestBed.flushEffects();
    document.querySelector<HTMLScriptElement>('script[data-bebelul-analytics]')
      ?.dispatchEvent(new Event('load'));
    await Promise.resolve();

    expect(gtag).toHaveBeenCalledWith(
      'event',
      'app_open',
      expect.objectContaining({ event_category: 'App Lifecycle' }),
    );

    now.mockReturnValue(6_000);
    window.dispatchEvent(new Event('pagehide'));
    expect(gtag).toHaveBeenCalledWith(
      'event',
      'app_session_end',
      expect.objectContaining({ duration_seconds: 5, engaged_seconds: 5 }),
    );
  });

  it('tracks feature views and active time by stable feature key', async () => {
    const now = vi.spyOn(Date, 'now').mockReturnValue(1_000);
    const gtag = vi.fn();
    window.gtag = gtag;
    TestBed.inject(AnalyticsService);
    const consent = TestBed.inject(ConsentService);
    const router = TestBed.inject(Router);

    consent.acceptAnalytics();
    TestBed.flushEffects();
    document.querySelector<HTMLScriptElement>('script[data-bebelul-analytics]')
      ?.dispatchEvent(new Event('load'));
    await Promise.resolve();

    now.mockReturnValue(2_000);
    await router.navigateByUrl('/feeding');
    expect(gtag).toHaveBeenCalledWith(
      'event',
      'feature_view',
      expect.objectContaining({ feature_key: 'feeding' }),
    );

    now.mockReturnValue(6_000);
    await router.navigateByUrl('/sleeping');
    expect(gtag).toHaveBeenCalledWith(
      'event',
      'feature_engagement',
      expect.objectContaining({ feature_key: 'feeding', duration_seconds: 4 }),
    );

    now.mockReturnValue(7_000);
    await router.navigateByUrl('/care/pediatric');
    expect(gtag).toHaveBeenCalledWith(
      'event',
      'feature_view',
      expect.objectContaining({ feature_key: 'pediatric_visit' }),
    );
  });

  it('tracks completed core actions without sensitive metadata', async () => {
    const gtag = vi.fn();
    window.gtag = gtag;
    const analytics = TestBed.inject(AnalyticsService);
    const consent = TestBed.inject(ConsentService);

    consent.acceptAnalytics();
    TestBed.flushEffects();
    document.querySelector<HTMLScriptElement>('script[data-bebelul-analytics]')
      ?.dispatchEvent(new Event('load'));
    await Promise.resolve();

    analytics.trackCoreAction('feeding_logged', 'feeding');

    expect(gtag).toHaveBeenCalledWith(
      'event',
      'feeding_logged',
      expect.objectContaining({ event_category: 'Core Action', feature: 'feeding' }),
    );
  });
});
