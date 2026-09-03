import { Injectable } from '@angular/core';

export interface AffiliateAttribution {
  code: string;
  capturedAt: string;
  expiresAt: string;
  landingPath: string;
}

@Injectable({ providedIn: 'root' })
export class AffiliateAttributionService {
  private readonly storageKey = 'affiliate-attribution-v1';
  private readonly attributionWindowMs = 30 * 24 * 60 * 60 * 1000;
  private readonly codePattern = /^[A-Z0-9_-]{2,64}$/;

  captureFromCurrentUrl(): AffiliateAttribution | null {
    const params = new URLSearchParams(window.location.search);
    const rawCode = params.get('ref') || params.get('affiliate') || params.get('aff');
    const code = this.normalizeCode(rawCode);

    if (!code) {
      return null;
    }

    const capturedAt = new Date();
    const attribution: AffiliateAttribution = {
      code,
      capturedAt: capturedAt.toISOString(),
      expiresAt: new Date(capturedAt.getTime() + this.attributionWindowMs).toISOString(),
      landingPath: `${window.location.pathname}?ref=${encodeURIComponent(code)}`,
    };

    localStorage.setItem(this.storageKey, JSON.stringify(attribution));
    return attribution;
  }

  getAttribution(): AffiliateAttribution | null {
    const raw = localStorage.getItem(this.storageKey);
    if (!raw) return null;

    try {
      const attribution = JSON.parse(raw) as AffiliateAttribution;
      const code = this.normalizeCode(attribution.code);
      const expiresAt = new Date(attribution.expiresAt).getTime();

      if (!code || !Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
        this.clearAttribution();
        return null;
      }

      return { ...attribution, code };
    } catch {
      this.clearAttribution();
      return null;
    }
  }

  clearAttribution(): void {
    localStorage.removeItem(this.storageKey);
  }

  private normalizeCode(value: string | null | undefined): string | null {
    const normalized = value?.trim().toUpperCase() || '';
    return this.codePattern.test(normalized) ? normalized : null;
  }
}
