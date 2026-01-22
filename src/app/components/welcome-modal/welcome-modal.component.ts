import { CommonModule, DOCUMENT } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterModule, NavigationEnd } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { Subscription, filter } from 'rxjs';
import { PlatformConfigService } from '../../services/platform-config.service';

type CountryCode =
  | 'RO'
  | 'IT'
  | 'ES'
  | 'FR'
  | 'DE'
  | 'NL'
  | 'PL'
  | 'PT'
  | 'EN'
  | 'US'
  | string;

@Component({
  selector: 'app-welcome-modal',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule],
  templateUrl: './welcome-modal.component.html',
  styleUrls: ['./welcome-modal.component.css']
})
export class WelcomeModalComponent implements OnInit, OnDestroy {
  private document = inject(DOCUMENT);
  private readonly localStorageKey = 'welcome_modal_consent_v1';
  private router = inject(Router);
  private platformConfig = inject(PlatformConfigService);
  private routerSub: Subscription | null = null;
  private readonly disabledRoutes = new Set<string>(['/privacy', '/terms']);

  isOpen = signal(false);
  detectedCountry = signal<CountryCode>('RO');

  private countryNames: Record<string, string> = {
    RO: 'România',
    IT: 'Italia',
    ES: 'Spania',
    FR: 'Franța',
    DE: 'Germania',
    NL: 'Olanda',
    PL: 'Polonia',
    PT: 'Portugalia',
    EN: 'Statele Unite',
    US: 'Statele Unite'
  };

  detectedCountryName = computed(() => this.countryNames[this.detectedCountry()] ?? 'your country');
  detectedCountryCode = computed(() => this.detectedCountry().toUpperCase());

  ngOnInit(): void {
    // Don't show welcome modal on premium platform (has free-trial-welcome instead)
    if (this.platformConfig.isPremiumPlatform) {
      return;
    }

    // Don't show modal for search engine crawlers/bots
    if (this.isBotUserAgent()) {
      console.log('[WelcomeModal] Bot detected - suppressing modal');
      return;
    }

    this.detectCountryFromCookie();

    const currentUrl = this.normalizeUrl(this.router.url);
    const hasConsent = this.readStoredConsent();
    const shouldOpen = !hasConsent && !this.isDisabledRoute(currentUrl);
    this.isOpen.set(shouldOpen);
    if (shouldOpen) this.lockScroll(); else this.unlockScroll();

    this.routerSub = this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe(ev => {
        const url = this.normalizeUrl(ev.urlAfterRedirects);
        const consent = this.readStoredConsent();
        const canShow = !consent && !this.isDisabledRoute(url);
        if (canShow && !this.isOpen()) {
          this.isOpen.set(true);
          this.lockScroll();
        } else if (!canShow && this.isOpen()) {
          this.isOpen.set(false);
          this.unlockScroll();
        }
      });
  }

  ngOnDestroy(): void {
    if (this.isOpen()) {
      this.unlockScroll();
    }
    if (this.routerSub) {
      this.routerSub.unsubscribe();
      this.routerSub = null;
    }
  }

  acceptAll(): void {
    this.saveConsent();
    this.isOpen.set(false);
    this.unlockScroll();
  }

  private detectCountryFromCookie(): void {
    const cookieCountry = this.readCookie('user_country');
    if (cookieCountry) {
      this.detectedCountry.set(cookieCountry.toUpperCase());
    }
  }

  private normalizeUrl(url: string): string {
    return (url || '').split('?')[0];
  }

  private isDisabledRoute(url: string): boolean {
    const path = this.normalizeUrl(url);
    return this.disabledRoutes.has(path);
  }

  private isBotUserAgent(): boolean {
    const win = this.document.defaultView;
    if (!win || !win.navigator) return false;
    
    const userAgent = win.navigator.userAgent || '';
    const botPattern = /bot|google|adsbot|mediapartners|bing|slurp|duckduckgo/i;
    return botPattern.test(userAgent);
  }

  private readStoredConsent(): boolean {
    try {
      const win = this.document.defaultView;
      if (!win) return false;
      const value = win.localStorage.getItem(this.localStorageKey);
      if (!value) return false;
      const parsed = JSON.parse(value);
      return Boolean(parsed?.accepted);
    } catch {
      return false;
    }
  }

  private saveConsent(): void {
    try {
      const win = this.document.defaultView;
      if (!win) return;
      const payload = {
        accepted: true,
        country: this.detectedCountryCode(),
        acceptedAt: new Date().toISOString(),
        consentType: 'cookies_and_localization'
      };
      win.localStorage.setItem(this.localStorageKey, JSON.stringify(payload));
    } catch {
      // Ignore persistence errors (storage disabled/private mode)
    }
  }

  private readCookie(name: string): string | null {
    if (!this.document) return null;
    const cookieString = this.document.cookie ?? '';
    const cookie = cookieString
      .split(';')
      .map(c => c.trim())
      .find(c => c.startsWith(`${name}=`));
    if (!cookie) return null;
    const [, value] = cookie.split('=');
    return decodeURIComponent(value || '').trim();
  }

  private lockScroll(): void {
    const body = this.document?.body;
    if (body) {
      body.style.overflow = 'hidden';
    }
  }

  private unlockScroll(): void {
    const body = this.document?.body;
    if (body) {
      body.style.overflow = '';
    }
  }
}
