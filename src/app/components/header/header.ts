import { CommonModule } from '@angular/common';
import { Component, inject, Input, signal, HostListener, ElementRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { PwaService } from '../../services/pwa.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { I18nService } from '../../services/i18n.service';
import { AuthService } from '../../services/auth.service';
import { StripeService } from '../../services/stripe.service';
import { ToastService } from '../../services/toast.service';
import { ModalService } from '../../services/modal.service';
import { TestDataService } from '../../services/test-data.service';
import { PlatformConfigService } from '../../services/platform-config.service';
import { ModalLayoutComponent } from '../../components/shared/modal-layout/modal-layout.component';
import { DarkModeService } from '../../services/dark-mode.service';
@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, ModalLayoutComponent, TranslateModule],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {
  @Input() title: string = '';
  @Input() subtitle: string = '';
  @Input() icon: string = '👶';
  @Input() logoSrc: string = '';
  @Input() showBack: boolean = false;
  @Input() backRoute: string = '/';
  @Input() breastfeedingDuration: string = '';
  @Input() isBreastfeedingActive: boolean = false;

  pwa = inject(PwaService);
  auth = inject(AuthService);
  testData = inject(TestDataService);
  i18n = inject(I18nService);
  platformConfig = inject(PlatformConfigService);
  private router = inject(Router);
  private stripe = inject(StripeService);
  private toast = inject(ToastService);
  private elementRef = inject(ElementRef);
  private darkModeService = inject(DarkModeService);
  modal = inject(ModalService);
  private translate = inject(TranslateService);
  menuOpen = signal(false);
  private ignoreNextClick = false;

  get isDarkMode(): boolean {
    return this.darkModeService.getDarkMode();
  }

  isLoggingOut = signal(false);
  langModel: string = 'ro';
  showNotificationBanner = signal(false);
  showIOSInstallBanner = signal(false);
  notificationPermission = signal<NotificationPermission>('default');
  isIOS = signal(false);
  isPWA = signal(false);

  feedback = { message: '', type: '', visible: false };

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    if (this.ignoreNextClick) {
      this.ignoreNextClick = false;
      return;
    }
    if (this.menuOpen()) {
      const clickedInside = this.elementRef.nativeElement.contains(event.target);
      if (!clickedInside) {
        this.closeMenu();
      }
    }
  }

  constructor() {
    // Set logo based on platform
    this.logoSrc = this.platformConfig.isAdSupportedPlatform
      ? 'assets/mioBebe/icon-192x192.png'
      : 'assets/icons/logo.jpg';

    // Effect removed - sync modal in AppComponent handles Drive connection flow

    // Detect iOS and PWA mode
    this.detectIOSAndPWA();

    // Check notification permission at startup
    this.checkNotificationStatus();

    // Keep dropdown model synced with global language signal and update defaults
  }

  async logout() {
    this.isLoggingOut.set(true);
    try {
      // Deconectare de la Supabase
      await this.auth.signOut();
      // Ensure logout is complete before navigating
      await new Promise((resolve) => setTimeout(resolve, 300));
      this.router.navigate(['/login'], { replaceUrl: true });
    } catch (err) {
      // Error handled silently
      console.error('Logout error:', err);
    } finally {
      this.isLoggingOut.set(false);
      this.closeMenu();
    }
  }

  async openPortal() {
    this.closeMenu();

    // Trial users should go to plan selection instead of the Stripe portal
    if (this.auth.isTrialActive() || this.auth.planStatus() === 'trialing') {
      this.router.navigate(['/upgrade'], { queryParams: { from: 'manage' } });
      return;
    }

    // Doar utilizatorii Pro cu subscripÈ›ie pot accesa portalul Stripe
    // (lifetime nu are nevoie, free/trial trebuie sÄƒ facÄƒ upgrade)
    if (!this.auth.isPro() || this.auth.planStatus() === 'lifetime') {
      return;
    }

    try {
      await this.stripe.openCustomerPortal();
    } catch (err) {
      this.modal.openError(
        this.translate.instant('modals.errors.paymentError'),
        this.translate.instant('modals.errors.portalOpenError')
      );
    } finally {
      this.menuOpen.set(false);
    }
  }

  toggleMenu() {
    this.menuOpen.update((v) => !v);
  }

  closeMenu() {
    this.menuOpen.set(false);
  }

  toggleDarkMode() {
    this.ignoreNextClick = true;
    this.darkModeService.toggleDarkMode();
    this.closeMenu();
  }

  goBack() {
    // Navigate back without drawer query params
    this.router.navigate([this.backRoute]);
  }

  private showFeedback(message: string, type: 'success' | 'error' | 'warning') {
    this.feedback = { message, type, visible: true };
    setTimeout(() => {
      this.feedback.visible = false;
    }, 4000);
  }

  // Detect if user is on iOS and if running as PWA
  private detectIOSAndPWA() {
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent);
    const isInStandaloneMode =
      'standalone' in window.navigator && (window.navigator as any).standalone;

    this.isIOS.set(isIOSDevice);
    this.isPWA.set(isInStandaloneMode || window.matchMedia('(display-mode: standalone)').matches);

    // Show iOS install banner if on iOS Safari and not in PWA mode
    const dismissed = localStorage.getItem('iosInstallBannerDismissed');
    if (isIOSDevice && !this.isPWA() && !dismissed) {
      // Delay showing banner
      setTimeout(() => {
        this.showIOSInstallBanner.set(true);
      }, 5000);
    }
  }

  dismissIOSInstallBanner() {
    this.showIOSInstallBanner.set(false);
    localStorage.setItem('iosInstallBannerDismissed', 'true');
  }

  // Check notification status
  private checkNotificationStatus() {
    if ('Notification' in window) {
      this.notificationPermission.set(Notification.permission);
      // Show banner if not granted and not dismissed
      const dismissed = localStorage.getItem('notificationBannerDismissed');
      if (Notification.permission === 'default' && !dismissed) {
        setTimeout(() => this.showNotificationBanner.set(true), 2000);
      } else if (Notification.permission === 'granted') {
        // Hide banner if permission is already granted
        this.showNotificationBanner.set(false);
      }
    }
  }

  // Request PWA Notifications Permission
  requestNotificationPermission() {
    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        this.showFeedback(this.translate.instant('toasts.success.notificationsEnabled'), 'success');
        this.showNotificationBanner.set(false);
      } else if (Notification.permission === 'default') {
        Notification.requestPermission().then((permission) => {
          this.notificationPermission.set(permission);
          if (permission === 'granted') {
            this.showFeedback(
              this.translate.instant('toasts.success.notificationsEnabled'),
              'success'
            );
            this.showNotificationBanner.set(false);
            // Also save to localStorage so banner doesn't reappear
            localStorage.setItem('notificationBannerDismissed', 'true');
          } else if (permission === 'denied') {
            this.showFeedback(this.translate.instant('toasts.error.notificationsDenied'), 'error');
            // Hide banner on explicit denial to avoid nagging
            this.showNotificationBanner.set(false);
          }
          this.closeMenu();
        });
      } else if (Notification.permission === 'denied') {
        this.showFeedback(this.translate.instant('toasts.error.notificationsDisabled'), 'error');
        this.showNotificationBanner.set(false);
      }
    } else {
      this.showFeedback(this.translate.instant('toasts.error.notificationsUnsupported'), 'error');
      this.showNotificationBanner.set(false);
    }
  }

  dismissNotificationBanner() {
    this.showNotificationBanner.set(false);
    localStorage.setItem('notificationBannerDismissed', 'true');
  }

  // Test Data Methods
  generateTestData() {
    this.testData.generateTestData();
    this.toast.show(this.translate.instant('alerts.testDataGenerated'), 'success');
    this.closeMenu();
  }

  enableTestDataMode() {
    this.testData.enableTestData();
    this.toast.show(this.translate.instant('alerts.testModeEnabled'), 'info');
    this.closeMenu();
  }

  disableTestDataMode() {
    this.testData.disableTestData();
    this.toast.show(this.translate.instant('alerts.testModeDisabled'), 'info');
    this.closeMenu();
  }

  async clearTestData() {
    const confirmed = await this.modal.openConfirm(
      this.translate.instant('common.confirm'),
      this.translate.instant('alerts.deleteTestData'),
      this.translate.instant('common.delete'),
      this.translate.instant('common.cancel')
    );

    if (confirmed) {
      this.testData.clearTestData();
      this.toast.show(this.translate.instant('alerts.testDataDeleted'), 'success');
      this.closeMenu();
    }
  }

  isTestDataEnabled = signal(false);

  ngOnInit() {
    this.isTestDataEnabled.set(this.testData.isTestDataEnabled());

    // Ensure saved language is applied on first load
    try {
      const raw = localStorage.getItem('app-language');
      const saved = raw ? raw.split('-')[0].toLowerCase() : null;
      if (saved && saved !== this.i18n.getLanguage()) {
        this.i18n.setLanguage(saved);
      }
    } catch {
      // ignore storage errors
    }

    // Sync langModel with current language
    this.langModel = this.i18n.getLanguage();

    // Initialize internationalized defaults only if inputs were not provided by parent
    // Use setTimeout to ensure translations are loaded
  }

  onLanguageChange(language: string) {
    this.i18n.setLanguage(language);
    this.closeMenu();
  }

  flagForLanguage(lang: string): string {
    const map: Record<string, string> = {
      ro: '🇷🇴',
      en: '🇬🇧',
      it: '🇮🇹',
      fr: '🇫🇷',
      es: '🇪🇸',
      de: '🇩🇪',
      nl: '🇳🇱',
      pl: '🇵🇱',
      pt: '🇵🇹',
    };
    return map[lang] || '🌐';
  }
}
