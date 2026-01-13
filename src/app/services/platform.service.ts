import { Injectable, computed, signal, effect } from '@angular/core';
import { Capacitor } from '@capacitor/core';

export interface PlatformInfo {
  isPWA: boolean;
  isNativeApp: boolean;
  isAndroid: boolean;
  isIOS: boolean;
  isWeb: boolean;
  displayName: string;
  canUseNativePlugins: boolean;
  installPromptAvailable: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class PlatformService {
  private platformSignal = signal<PlatformInfo>({
    isPWA: false,
    isNativeApp: false,
    isAndroid: false,
    isIOS: false,
    isWeb: false,
    displayName: 'Unknown',
    canUseNativePlugins: false,
    installPromptAvailable: false,
  });

  platform = this.platformSignal.asReadonly();

  // Computed signals for easy access
  isPWA = computed(() => this.platformSignal().isPWA);
  isNativeApp = computed(() => this.platformSignal().isNativeApp);
  isAndroid = computed(() => this.platformSignal().isAndroid);
  isIOS = computed(() => this.platformSignal().isIOS);
  isWeb = computed(() => this.platformSignal().isWeb);
  displayName = computed(() => this.platformSignal().displayName);
  canUseNativePlugins = computed(() => this.platformSignal().canUseNativePlugins);
  installPromptAvailable = computed(() => this.platformSignal().installPromptAvailable);

  constructor() {
    this.detectPlatform();
    this.setupPWAListeners();
  }

  private detectPlatform() {
    // Check if running in Capacitor (native app)
    const isNativeApp = Capacitor.isNativePlatform();
    const platform = Capacitor.getPlatform();

    // Check if running as PWA
    const isPWA = this.isPWAInstalled();

    // Determine specific platform
    const isAndroid = platform === 'android';
    const isIOS = platform === 'ios';
    const isWeb = platform === 'web';

    // Can only use native plugins if running as native app
    const canUseNativePlugins = isNativeApp;

    // Determine display name
    let displayName = 'Unknown';
    if (isNativeApp) {
      displayName = isAndroid ? 'Native Android App' : isIOS ? 'Native iOS App' : 'Native App';
    } else if (isPWA) {
      displayName = 'Progressive Web App (PWA)';
    } else {
      displayName = 'Web Browser';
    }

    this.platformSignal.set({
      isPWA,
      isNativeApp,
      isAndroid,
      isIOS,
      isWeb,
      displayName,
      canUseNativePlugins,
      installPromptAvailable: false, // Will be updated by setupPWAListeners
    });
  }

  private isPWAInstalled(): boolean {
    // Check multiple indicators
    const isDisplayStandalone = window.matchMedia('(display-mode: standalone)').matches;
    const isDisplayFullscreen = window.matchMedia('(display-mode: fullscreen)').matches;
    const isDisplayMinimalUI = window.matchMedia('(display-mode: minimal-ui)').matches;
    const hasStartUrl = !!navigator.serviceWorker;

    return isDisplayStandalone || isDisplayFullscreen || isDisplayMinimalUI;
  }

  private setupPWAListeners() {
    // Listen for beforeinstallprompt event (PWA install prompt available)
    let deferredPrompt: any = null;

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;

      // Update platform info to show install prompt is available
      this.platformSignal.update(p => ({
        ...p,
        installPromptAvailable: true,
      }));

      // Store for later use
      sessionStorage.setItem('pwaInstallPrompt', JSON.stringify(deferredPrompt));
    });

    // Detect when app is installed
    window.addEventListener('appinstalled', () => {
      console.log('PWA installed');
      this.platformSignal.update(p => ({
        ...p,
        isPWA: true,
        installPromptAvailable: false,
      }));
    });

    // Detect display mode changes (orientation, fullscreen, etc.)
    window.matchMedia('(display-mode: standalone)').addEventListener('change', (e) => {
      this.detectPlatform();
    });
  }

  /**
   * Trigger PWA installation prompt
   * Only works if beforeinstallprompt event fired
   */
  async installPWA(): Promise<boolean> {
    const promptStr = sessionStorage.getItem('pwaInstallPrompt');
    if (!promptStr) return false;

    try {
      const deferredPrompt = JSON.parse(promptStr);
      if (deferredPrompt && deferredPrompt.prompt) {
        await deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;

        if (outcome === 'accepted') {
          console.log('PWA installation accepted');
          sessionStorage.removeItem('pwaInstallPrompt');
          this.platformSignal.update(p => ({
            ...p,
            isPWA: true,
            installPromptAvailable: false,
          }));
          return true;
        }
      }
    } catch (err) {
      console.error('Error installing PWA:', err);
    }

    return false;
  }

  /**
   * Get platform-specific features
   */
  getFeatures() {
    const platform = this.platformSignal();
    
    return {
      canUseGooglePlayBilling: platform.isAndroid && platform.isNativeApp,
      canUseAppStoreBilling: platform.isIOS && platform.isNativeApp,
      canUseStripeBilling: platform.isWeb || platform.isPWA || !platform.isNativeApp,
      canAccessDeviceStorage: platform.isNativeApp,
      canAccessCamera: platform.isNativeApp || this.hasCameraPermission(),
      canAccessLocation: platform.isNativeApp || this.hasLocationPermission(),
      canUsePushNotifications: platform.isNativeApp || ('serviceWorker' in navigator),
      supportsOfflineMode: 'serviceWorker' in navigator || platform.isNativeApp,
    };
  }

  private hasCameraPermission(): boolean {
    return 'mediaDevices' in navigator && 'getUserMedia' in navigator.mediaDevices;
  }

  private hasLocationPermission(): boolean {
    return 'geolocation' in navigator;
  }

  /**
   * Log platform info for debugging
   */
  logPlatformInfo() {
    const info = this.platformSignal();
    console.group('Platform Information');
    console.log('Display Name:', info.displayName);
    console.log('Is PWA:', info.isPWA);
    console.log('Is Native App:', info.isNativeApp);
    console.log('Is Android:', info.isAndroid);
    console.log('Is iOS:', info.isIOS);
    console.log('Is Web:', info.isWeb);
    console.log('Can Use Native Plugins:', info.canUseNativePlugins);
    console.log('Install Prompt Available:', info.installPromptAvailable);
    console.log('Features:', this.getFeatures());
    console.log('User Agent:', navigator.userAgent);
    console.groupEnd();
  }
}
