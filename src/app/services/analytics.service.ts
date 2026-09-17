import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { DestroyRef, Injectable, PLATFORM_ID, effect, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';
import { ConsentService } from './consent.service';

export interface AnalyticsEvent {
  category: string;
  action: string;
  label?: string;
  value?: number;
  metadata?: Record<string, unknown>;
}

export type CoreAnalyticsAction =
  | 'feeding_logged'
  | 'sleep_tracking_started'
  | 'sleep_logged'
  | 'diaper_logged'
  | 'temperature_logged'
  | 'measurement_logged'
  | 'treatment_created'
  | 'dose_logged'
  | 'report_exported'
  | 'drive_backup_uploaded'
  | 'drive_backup_restored'
  | 'family_member_saved'
  | 'shift_handoff_saved'
  | 'pediatric_visit_saved'
  | 'pediatric_visit_completed'
  | 'care_summary_shared';

export type CoreAnalyticsFeature =
  | 'feeding'
  | 'sleep'
  | 'diaper_history'
  | 'temperature'
  | 'growth'
  | 'treatments'
  | 'reports'
  | 'backup'
  | 'family'
  | 'shift_summary'
  | 'pediatric_visit';

type GtagArguments =
  | [command: string, target: unknown]
  | [command: string, target: unknown, parameters: Record<string, unknown>];
type Gtag = (...args: GtagArguments) => void;

interface FeatureVisit {
  key: string;
  path: string;
  activeSince: number | null;
  engagedMs: number;
}

const FEATURE_BY_ROUTE: Readonly<Record<string, string>> = {
  timeline: 'timeline',
  measurements: 'growth',
  temperature: 'temperature',
  'diaper-history': 'diaper_history',
  diapers: 'diapers',
  sleeping: 'sleep',
  meds: 'medicine',
  formula: 'formula',
  reports: 'reports',
  diversificare: 'diversification',
  feeding: 'feeding',
  teething: 'teething',
  development: 'development',
  treatments: 'treatments',
  resources: 'articles',
  'data-backup': 'backup',
  'care/family': 'family',
  'care/handoff': 'shift_summary',
  'care/pediatric': 'pediatric_visit',
};

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly router = inject(Router);
  private readonly consent = inject(ConsentService);
  private readonly auth = inject(AuthService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly measurementId = environment.analytics.measurementId.trim();
  private readonly configured =
    environment.features.enableAnalytics && /^G-[A-Z0-9]+$/i.test(this.measurementId);
  private readonly allowedMetadataKeys = new Set([
    'affiliateCode', 'articleCategory', 'articleId', 'articleSlug', 'authMode',
    'billingMode', 'durationSeconds', 'engagedSeconds', 'entryPath', 'exitReason',
    'feature', 'featureKey', 'from', 'hasProAccess', 'hasUsedTrial', 'isLoggedIn',
    'landingPath', 'language', 'path', 'planId', 'planName', 'platform', 'redirectTo',
    'requestedPlan', 'requestedTrial', 'retries', 'selectedPlan', 'source',
    'sourceArticleCategory', 'sourceArticleId', 'sourceArticleSlug',
    'targetArticleCategory', 'targetArticleId', 'targetArticleSlug', 'trialDaysLeft',
    'upgraded',
  ]);

  private providerReady = false;
  private scriptPromise: Promise<void> | null = null;
  private lastTrackedPath: string | null = null;
  private sessionStartedAt: number | null = null;
  private sessionActiveSince: number | null = null;
  private sessionEngagedMs = 0;
  private currentFeature: FeatureVisit | null = null;
  private lastAccessUserId: string | null = null;
  private currentAnalyticsUserId: string | null = null;
  private currentAnalyticsAccountType: string | null = null;
  private readonly accountIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  private readonly accessSource = this.resolveAccessSource();

  private readonly handleVisibilityChange = (): void => {
    if (!this.providerReady) return;

    if (this.document.visibilityState === 'hidden') {
      this.pauseActiveTimers();
      return;
    }

    const now = Date.now();
    this.sessionActiveSince ??= now;
    if (this.currentFeature) this.currentFeature.activeSince ??= now;
  };

  private readonly handlePageHide = (): void => this.finishSession('page_hide');
  private readonly handlePageShow = (): void => {
    if (!this.providerReady || this.sessionStartedAt !== null) return;
    this.startSession();
    this.handleNavigation(this.router.url || '/');
  };

  constructor() {
    if (this.canUseBrowser() && this.configured) {
      this.initializeConsentDefaults();
    }

    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => this.handleNavigation(event.urlAfterRedirects));

    if (this.canUseBrowser()) {
      this.document.addEventListener('visibilitychange', this.handleVisibilityChange);
      window.addEventListener('pagehide', this.handlePageHide);
      window.addEventListener('pageshow', this.handlePageShow);
      this.destroyRef.onDestroy(() => {
        this.document.removeEventListener('visibilitychange', this.handleVisibilityChange);
        window.removeEventListener('pagehide', this.handlePageHide);
        window.removeEventListener('pageshow', this.handlePageShow);
      });
    }

    effect(() => {
      const allowed = this.consent.analyticsAllowed();
      if (!this.configured || !this.canUseBrowser()) return;
      if (allowed) void this.enableProvider();
      else this.disableProvider();
    });

    effect(() => {
      const userId = this.auth.user()?.id ?? null;
      const accountType = this.auth.accessLabel().toLowerCase();
      if (this.canTrack()) this.syncAccountIdentity(userId, accountType);
    });
  }

  trackPageView(pagePath: string): void {
    if (!this.canTrack()) return;
    const path = this.sanitizePath(pagePath);
    this.emitGtag('event', 'page_view', {
      page_path: path,
      page_title: this.document.title.slice(0, 100),
    });
    this.lastTrackedPath = path;
  }

  trackEvent(event: AnalyticsEvent): void {
    if (!this.canTrack()) return;
    const action = this.normalizeName(event.action);
    if (!action) return;

    const parameters: Record<string, unknown> = {
      event_category: this.sanitizeText(event.category),
      ...this.sanitizeMetadata(event.metadata),
    };
    const label = this.sanitizeToken(event.label);
    if (label) parameters['event_label'] = label;
    if (typeof event.value === 'number' && Number.isFinite(event.value)) {
      parameters['value'] = event.value;
    }
    this.emitGtag('event', action, parameters);
  }

  trackUserAction(action: string, label?: string, metadata?: Record<string, unknown>): void {
    this.trackEvent({ category: 'User Action', action, label, metadata });
  }

  trackCoreAction(action: CoreAnalyticsAction, feature: CoreAnalyticsFeature): void {
    this.trackEvent({
      category: 'Core Action',
      action,
      metadata: { feature },
    });
  }

  trackError(errorCode: string, metadata?: Record<string, unknown>): void {
    this.trackEvent({
      category: 'Error',
      action: 'app_error',
      metadata: { ...metadata, source: this.normalizeName(errorCode) },
    });
  }

  trackConversion(type: string, value?: number, metadata?: Record<string, unknown>): void {
    this.trackEvent({ category: 'Conversion', action: type, value, metadata });
  }

  trackTiming(category: string, variable: string, time: number): void {
    this.trackEvent({
      category: 'Timing',
      action: variable,
      value: time,
      metadata: { source: category },
    });
  }

  private initializeConsentDefaults(): void {
    this.ensureGtagQueue();
    this.emitGtag('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      wait_for_update: 500,
    });
  }

  private async enableProvider(): Promise<void> {
    this.ensureGtagQueue();
    this.emitGtag('consent', 'update', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });

    try {
      await this.loadGoogleTag();
      if (!this.consent.analyticsAllowed()) return;
      this.providerReady = true;
      this.syncAccountIdentity(this.auth.user()?.id ?? null, this.auth.accessLabel().toLowerCase());
      this.startSession();
      this.handleNavigation(this.router.url || '/');
    } catch {
      this.providerReady = false;
    }
  }

  private disableProvider(): void {
    if (this.providerReady && this.currentAnalyticsUserId) {
      this.emitGtag('set', { user_id: null, user_properties: { account_type: null } });
    }
    this.providerReady = false;
    this.currentAnalyticsUserId = null;
    this.currentAnalyticsAccountType = null;
    this.resetUsageTracking();
    this.emitGtag('consent', 'update', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
    this.clearAnalyticsCookies();
  }

  private loadGoogleTag(): Promise<void> {
    if (this.scriptPromise) return this.scriptPromise;

    this.scriptPromise = new Promise<void>((resolve, reject) => {
      this.ensureGtagQueue();
      const existing = this.document.querySelector<HTMLScriptElement>('script[data-bebelul-analytics]');
      if (existing?.dataset['loaded'] === 'true') {
        this.configureGoogleTag();
        resolve();
        return;
      }

      // Queue the standard Google tag commands before loading the provider.
      // This matches Google's snippet while keeping the provider blocked until consent.
      this.configureGoogleTag();

      const script = existing ?? this.document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(this.measurementId)}`;
      script.dataset['bebelulAnalytics'] = 'true';
      script.addEventListener('load', () => {
        script.dataset['loaded'] = 'true';
        resolve();
      }, { once: true });
      script.addEventListener('error', () => {
        this.scriptPromise = null;
        reject(new Error('Analytics provider could not be loaded.'));
      }, { once: true });
      if (!existing) this.document.head.appendChild(script);
    });
    return this.scriptPromise;
  }

  private configureGoogleTag(): void {
    this.emitGtag('js', new Date());
    this.emitGtag('config', this.measurementId, {
      send_page_view: false,
      anonymize_ip: true,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
  }

  private handleNavigation(pagePath: string): void {
    if (!this.canTrack()) return;

    const path = this.sanitizePath(pagePath);
    this.finishFeature('navigation');
    if (this.lastTrackedPath !== path) this.trackPageView(path);
    this.startFeature(path);
  }

  private startSession(): void {
    if (!this.canTrack() || this.sessionStartedAt !== null) return;

    this.syncAccountIdentity(this.auth.user()?.id ?? null, this.auth.accessLabel().toLowerCase());
    const now = Date.now();
    this.sessionStartedAt = now;
    this.sessionActiveSince = this.document.visibilityState === 'hidden' ? null : now;
    this.sessionEngagedMs = 0;
    this.trackEvent({
      category: 'App Lifecycle',
      action: 'app_open',
      metadata: {
        entryPath: this.sanitizePath(this.router.url || '/'),
        language: this.document.documentElement.lang || 'unknown',
      },
    });
    this.trackAccountAccess();
  }

  private finishSession(exitReason: string): void {
    if (!this.canTrack() || this.sessionStartedAt === null) return;

    const now = Date.now();
    this.pauseActiveTimers(now);
    this.finishFeature(exitReason, now);

    this.emitGtag('event', 'app_session_end', {
      event_category: 'App Lifecycle',
      duration_seconds: this.secondsBetween(this.sessionStartedAt, now),
      engaged_seconds: this.millisecondsToSeconds(this.sessionEngagedMs),
      exit_reason: exitReason,
      transport_type: 'beacon',
    });

    this.sessionStartedAt = null;
    this.sessionActiveSince = null;
    this.sessionEngagedMs = 0;
    this.lastTrackedPath = null;
    this.lastAccessUserId = null;
  }

  private startFeature(path: string): void {
    const featureKey = this.featureForPath(path);
    if (!featureKey) return;

    const now = Date.now();
    this.currentFeature = {
      key: featureKey,
      path,
      activeSince: this.document.visibilityState === 'hidden' ? null : now,
      engagedMs: 0,
    };
    this.trackEvent({
      category: 'Feature Usage',
      action: 'feature_view',
      label: featureKey,
      metadata: { featureKey, path },
    });
  }

  private finishFeature(exitReason: string, now = Date.now()): void {
    if (!this.currentFeature) return;

    this.accumulateFeatureTime(now);
    const durationSeconds = this.millisecondsToSeconds(this.currentFeature.engagedMs);
    if (durationSeconds > 0 && this.canTrack()) {
      this.trackEvent({
        category: 'Feature Usage',
        action: 'feature_engagement',
        label: this.currentFeature.key,
        value: durationSeconds,
        metadata: {
          featureKey: this.currentFeature.key,
          path: this.currentFeature.path,
          durationSeconds,
          exitReason,
        },
      });
    }
    this.currentFeature = null;
  }

  private pauseActiveTimers(now = Date.now()): void {
    if (this.sessionActiveSince !== null) {
      this.sessionEngagedMs += Math.max(0, now - this.sessionActiveSince);
      this.sessionActiveSince = null;
    }
    this.accumulateFeatureTime(now);
  }

  private accumulateFeatureTime(now: number): void {
    if (!this.currentFeature || this.currentFeature.activeSince === null) return;
    this.currentFeature.engagedMs += Math.max(0, now - this.currentFeature.activeSince);
    this.currentFeature.activeSince = null;
  }

  private featureForPath(path: string): string | null {
    const segments = path.split('/').filter(Boolean);
    if (segments.length === 0) return null;

    const nestedRoute = segments.slice(0, 2).join('/');
    return FEATURE_BY_ROUTE[nestedRoute] ?? FEATURE_BY_ROUTE[segments[0]] ?? null;
  }

  private millisecondsToSeconds(milliseconds: number): number {
    return Math.max(0, Math.round(milliseconds / 1000));
  }

  private secondsBetween(start: number, end: number): number {
    return this.millisecondsToSeconds(Math.max(0, end - start));
  }

  private resetUsageTracking(): void {
    this.sessionStartedAt = null;
    this.sessionActiveSince = null;
    this.sessionEngagedMs = 0;
    this.currentFeature = null;
    this.lastTrackedPath = null;
    this.lastAccessUserId = null;
  }

  private syncAccountIdentity(userId: string | null, accountType: string): void {
    if (!this.canTrack()) return;
    const validUserId = userId && this.accountIdPattern.test(userId) ? userId : null;
    if (validUserId !== this.currentAnalyticsUserId ||
        (validUserId && accountType !== this.currentAnalyticsAccountType)) {
      this.emitGtag('set', {
        user_id: validUserId,
        user_properties: { account_type: validUserId ? accountType : null },
      });
      this.currentAnalyticsUserId = validUserId;
      this.currentAnalyticsAccountType = validUserId ? accountType : null;
    }
    if (!validUserId) {
      this.lastAccessUserId = null;
      return;
    }
    if (this.sessionStartedAt !== null) this.trackAccountAccess(validUserId, accountType);
  }

  private trackAccountAccess(userId = this.auth.user()?.id ?? null, accountType = this.auth.accessLabel().toLowerCase()): void {
    if (!this.canTrack() || !userId || userId === this.lastAccessUserId) return;
    if (!this.accountIdPattern.test(userId)) return;
    this.lastAccessUserId = userId;
    this.emitGtag('event', 'account_access', {
      account_type: accountType,
      access_source: this.accessSource,
      entry_path: this.sanitizePath(this.router.url || '/'),
    });
  }

  private resolveAccessSource(): string {
    if (!this.canUseBrowser()) return 'direct';
    const campaign = new URLSearchParams(this.document.location.search).get('utm_source')?.toLowerCase();
    const knownSources = ['tiktok', 'instagram', 'facebook', 'google', 'youtube', 'email', 'newsletter'];
    if (campaign && knownSources.includes(campaign)) return campaign;
    try {
      const referrer = new URL(this.document.referrer);
      if (referrer.origin !== this.document.location.origin) {
        return referrer.hostname.replace(/^www\./, '').slice(0, 80);
      }
    } catch {
      // A missing or invalid referrer is a direct visit.
    }
    return campaign ? 'campaign' : 'direct';
  }

  private ensureGtagQueue(): void {
    window.dataLayer = window.dataLayer ?? [];
    window.gtag = window.gtag ?? function (..._args: GtagArguments) {
      window.dataLayer?.push(arguments);
    };
  }

  private emitGtag(
    command: string,
    target: unknown,
    parameters?: Record<string, unknown>,
  ): void {
    this.ensureGtagQueue();
    const gtag = window.gtag;
    if (!gtag) return;

    // `gtag('js', new Date())` must contain exactly two arguments. Passing an
    // explicit third `undefined` prevents the Google tag from starting.
    if (parameters === undefined) {
      gtag(command, target);
      return;
    }

    gtag(command, target, parameters);
  }

  private canTrack(): boolean {
    return this.configured && this.providerReady && this.canUseBrowser() && this.consent.analyticsAllowed();
  }

  private canUseBrowser(): boolean {
    return isPlatformBrowser(this.platformId);
  }

  private sanitizeMetadata(metadata?: Record<string, unknown>): Record<string, unknown> {
    if (!metadata) return {};
    return Object.entries(metadata).reduce<Record<string, unknown>>((result, [key, value]) => {
      if (!this.allowedMetadataKeys.has(key)) return result;
      const sanitized = this.sanitizeValue(value);
      if (sanitized !== undefined) result[this.toSnakeCase(key)] = sanitized;
      return result;
    }, {});
  }

  private sanitizeValue(value: unknown): string | number | boolean | undefined {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string') return this.sanitizeText(value);
    return undefined;
  }

  private sanitizePath(path: string): string {
    const clean = path.split('?')[0].split('#')[0];
    return clean.startsWith('/') ? clean.slice(0, 120) : `/${clean.slice(0, 119)}`;
  }

  private sanitizeToken(value?: string): string | undefined {
    if (!value) return undefined;
    const clean = value.trim().slice(0, 80);
    return /^[a-zA-Z0-9_./-]+$/.test(clean) ? clean : undefined;
  }

  private sanitizeText(value: string): string {
    return value.trim().replace(/[\r\n\t]+/g, ' ').slice(0, 80);
  }

  private normalizeName(value: string): string {
    return value.trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);
  }

  private toSnakeCase(value: string): string {
    return value.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`).slice(0, 40);
  }

  private clearAnalyticsCookies(): void {
    const hostParts = this.document.location.hostname.split('.');
    const domains = ['', this.document.location.hostname];
    if (hostParts.length >= 2) domains.push(`.${hostParts.slice(-2).join('.')}`);

    const names = this.document.cookie.split(';')
      .map((cookie) => cookie.split('=')[0]?.trim())
      .filter((name): name is string => !!name &&
        (name === '_ga' || name === '_gid' || name === '_gat' || name.startsWith('_ga_')));

    for (const name of names) {
      for (const domain of domains) {
        const domainPart = domain ? `;domain=${domain}` : '';
        this.document.cookie = `${name}=;path=/;expires=Thu, 01 Jan 1970 00:00:00 GMT;SameSite=Lax${domainPart}`;
      }
    }
  }
}
