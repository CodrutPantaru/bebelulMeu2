import { Component, computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { environment } from '../../environments/environment';
import { AnalyticsService } from './analytics.service';
import { AuthService } from './auth.service';
import { ConsentService } from './consent.service';

@Component({ standalone: true, template: '' })
class AnalyticsTestPage {}

describe('AnalyticsService consent gate', () => {
  const storageKey = 'bebelul-meu:privacy-consent:v2';
  const originalEnabled = environment.features.enableAnalytics;
  const originalMeasurementId = environment.analytics.measurementId;
  const user = signal<{ id: string } | null>(null);
  const accountType = signal<'FREE' | 'TRIAL' | 'PRO'>('FREE');

  beforeEach(() => {
    localStorage.removeItem(storageKey);
    document.querySelectorAll('script[data-bebelul-analytics]').forEach((script) => script.remove());
    delete window.gtag;
    delete window.dataLayer;
    environment.features.enableAnalytics = true;
    environment.analytics.measurementId = 'G-TEST123';
    user.set(null);
    accountType.set('FREE');
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: { user: user.asReadonly(), accessLabel: computed(() => accountType()) } },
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

  it('identifies a consenting account once per visit and clears it on sign-out', async () => {
    const gtag = vi.fn();
    window.gtag = gtag;
    const accountId = '550e8400-e29b-41d4-a716-446655440000';
    const consent = TestBed.inject(ConsentService);
    TestBed.inject(AnalyticsService);
    consent.acceptAnalytics();
    TestBed.flushEffects();
    document.querySelector<HTMLScriptElement>('script[data-bebelul-analytics]')
      ?.dispatchEvent(new Event('load'));
    await Promise.resolve();

    user.set({ id: accountId });
    accountType.set('TRIAL');
    TestBed.flushEffects();

    expect(gtag).toHaveBeenCalledWith('set', {
      user_id: accountId,
      user_properties: { account_type: 'trial' },
    });
    expect(gtag).toHaveBeenCalledWith('event', 'account_access', expect.objectContaining({
      account_type: 'trial', access_source: 'direct',
    }));
    expect(gtag.mock.calls.filter(([command, name]) => command === 'event' && name === 'account_access')).toHaveLength(1);

    user.set(null);
    TestBed.flushEffects();
    expect(gtag).toHaveBeenCalledWith('set', {
      user_id: null,
      user_properties: { account_type: null },
    });

    consent.rejectAnalytics();
    TestBed.flushEffects();
    user.set({ id: accountId });
    TestBed.flushEffects();
    expect(gtag.mock.calls.filter(([command, name]) => command === 'event' && name === 'account_access')).toHaveLength(1);
  });

  it('waits for consent before identifying an already signed-in account', async () => {
    const gtag = vi.fn();
    window.gtag = gtag;
    const accountId = '550e8400-e29b-41d4-a716-446655440000';
    user.set({ id: accountId });
    accountType.set('PRO');
    TestBed.inject(AnalyticsService);
    TestBed.flushEffects();
    expect(gtag.mock.calls.some(([, value]) => value?.user_id === accountId)).toBe(false);

    TestBed.inject(ConsentService).acceptAnalytics();
    TestBed.flushEffects();
    document.querySelector<HTMLScriptElement>('script[data-bebelul-analytics]')
      ?.dispatchEvent(new Event('load'));
    await Promise.resolve();

    expect(gtag).toHaveBeenCalledWith('set', {
      user_id: accountId,
      user_properties: { account_type: 'pro' },
    });
    expect(gtag).toHaveBeenCalledWith('event', 'account_access', expect.objectContaining({
      account_type: 'pro',
    }));
  });
});
