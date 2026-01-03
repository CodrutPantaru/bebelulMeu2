import { Injectable, inject } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { environment } from '../../environments/environment';

interface AnalyticsEvent {
  category: string;
  action: string;
  label?: string;
  value?: number;
  metadata?: Record<string, any>;
}

@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private router = inject(Router);
  private enabled = environment.features.enableAnalytics && environment.production;
  private sessionId = this.generateSessionId();

  constructor() {
    this.initializeRouteTracking();
  }

  private initializeRouteTracking(): void {
    // Auto-track page views on route changes
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: NavigationEnd) => {
        this.trackPageView(event.urlAfterRedirects);
      });
  }

  trackPageView(pagePath: string): void {
    if (!this.enabled) {
      console.log('📊 [Analytics - Dev] Page View:', pagePath);
      return;
    }

    // Google Analytics 4 (gtag.js)
    if (typeof (window as any).gtag === 'function') {
      (window as any).gtag('event', 'page_view', {
        page_path: pagePath,
        page_title: document.title,
      });
    }

    // Plausible Analytics
    if (typeof (window as any).plausible === 'function') {
      (window as any).plausible('pageview');
    }

    console.log('📊 [Analytics] Page View:', pagePath);
  }

  trackEvent(event: AnalyticsEvent): void {
    if (!this.enabled) {
      console.log('📊 [Analytics - Dev] Event:', event);
      return;
    }

    // Google Analytics 4
    if (typeof (window as any).gtag === 'function') {
      (window as any).gtag('event', event.action, {
        event_category: event.category,
        event_label: event.label,
        value: event.value,
        ...event.metadata,
      });
    }

    // Plausible Analytics
    if (typeof (window as any).plausible === 'function') {
      (window as any).plausible(event.action, {
        props: {
          category: event.category,
          label: event.label,
          ...event.metadata,
        },
      });
    }

    console.log('📊 [Analytics] Event:', event);
  }

  trackUserAction(action: string, label?: string, metadata?: Record<string, any>): void {
    this.trackEvent({
      category: 'User Action',
      action,
      label,
      metadata,
    });
  }

  trackError(error: string, metadata?: Record<string, any>): void {
    this.trackEvent({
      category: 'Error',
      action: error,
      metadata: {
        ...metadata,
        sessionId: this.sessionId,
        timestamp: new Date().toISOString(),
      },
    });
  }

  trackConversion(type: string, value?: number): void {
    this.trackEvent({
      category: 'Conversion',
      action: type,
      value,
    });
  }

  trackTiming(category: string, variable: string, time: number): void {
    this.trackEvent({
      category: 'Timing',
      action: variable,
      value: time,
      metadata: { timingCategory: category },
    });
  }

  private generateSessionId(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  }
}
