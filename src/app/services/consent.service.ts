import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';

export interface ConsentPreferences {
  version: 1;
  necessary: true;
  analytics: boolean;
  updatedAt: string;
}

@Injectable({ providedIn: 'root' })
export class ConsentService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly storageKey = 'bebelul-meu:privacy-consent:v1';
  private readonly state = signal<ConsentPreferences | null>(this.readStoredPreferences());

  readonly preferences = this.state.asReadonly();
  readonly needsDecision = computed(() => this.state() === null);
  readonly analyticsAllowed = computed(() => this.state()?.analytics === true);

  acceptAnalytics(): void {
    this.save({
      version: 1,
      necessary: true,
      analytics: true,
      updatedAt: new Date().toISOString(),
    });
  }

  rejectAnalytics(): void {
    this.save({
      version: 1,
      necessary: true,
      analytics: false,
      updatedAt: new Date().toISOString(),
    });
  }

  setAnalyticsAllowed(allowed: boolean): void {
    if (allowed) {
      this.acceptAnalytics();
      return;
    }

    this.rejectAnalytics();
  }

  private save(preferences: ConsentPreferences): void {
    this.state.set(preferences);

    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    try {
      localStorage.setItem(this.storageKey, JSON.stringify(preferences));
    } catch {
      // Consent still applies for the current session when storage is unavailable.
    }
  }

  private readStoredPreferences(): ConsentPreferences | null {
    if (!isPlatformBrowser(this.platformId)) {
      return null;
    }

    try {
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) {
        return null;
      }

      const parsed = JSON.parse(raw) as Partial<ConsentPreferences>;
      if (parsed.version !== 1 || typeof parsed.analytics !== 'boolean') {
        return null;
      }

      return {
        version: 1,
        necessary: true,
        analytics: parsed.analytics,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date(0).toISOString(),
      };
    } catch {
      return null;
    }
  }
}
