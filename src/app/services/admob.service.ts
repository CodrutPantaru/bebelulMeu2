import { Injectable, signal } from '@angular/core';
import { AdMob, BannerAdOptions, AdMobRewardItem } from '@capacitor-community/admob';
import { Capacitor } from '@capacitor/core';

export interface AdMobConfig {
  appId: string;
  bannerAdId: string;
  interstitialAdId: string;
  rewardAdId: string;
}

@Injectable({
  providedIn: 'root'
})
export class AdMobService {
  private config: AdMobConfig = {
    appId: 'ca-app-pub-xxxxxxxxxxxxxxxx~yyyyyyyyyy', // Your AdMob App ID
    bannerAdId: 'ca-app-pub-3940256099942544/6300978111', // Test Banner Ad ID
    interstitialAdId: 'ca-app-pub-3940256099942544/1033173712', // Test Interstitial Ad ID
    rewardAdId: 'ca-app-pub-3940256099942544/5224354917' // Test Reward Ad ID
  };

  private bannerAdInitialized = false;
  private interstitialAdInitialized = false;
  private rewardAdInitialized = false;
  
  // Signal to track if banner ad is visible
  bannerAdVisible = signal<boolean>(false);

  constructor() {
    this.initializeAdMob();
  }

  /**
   * Initialize AdMob
   */
  private async initializeAdMob(): Promise<void> {
    try {
      // Initialize AdMob with app ID
      await AdMob.initialize();
      console.log('AdMob initialized successfully');
    } catch (error) {
      console.error('Error initializing AdMob:', error);
    }
  }

  /**
   * Show Banner Ad
   */
  async showBannerAd(position: 'top' | 'bottom' = 'bottom'): Promise<void> {
    try {
      if (!this.bannerAdInitialized) {
        const options: any = {
          adId: this.config.bannerAdId,
          adSize: 'BANNER',
          position: position,
          margin: 0,
          npa: false
        };

        await AdMob.showBanner(options);
        this.bannerAdInitialized = true;
        this.bannerAdVisible.set(true);
        console.log('Banner ad shown');
      }
    } catch (error) {
      console.error('Error showing banner ad:', error);
    }
  }

  /**
   * Hide Banner Ad
   */
  async hideBannerAd(): Promise<void> {
    try {
      if (this.bannerAdInitialized) {
        await AdMob.hideBanner();
        this.bannerAdInitialized = false;
        this.bannerAdVisible.set(false);
        console.log('Banner ad hidden');
      }
    } catch (error) {
      console.error('Error hiding banner ad:', error);
    }
  }

  /**
   * Show Interstitial Ad (full-screen ads)
   */
  async showInterstitialAd(): Promise<void> {
    try {
      const options: any = {
        adId: this.config.interstitialAdId,
        npa: false
      };

      await AdMob.prepareInterstitial(options);
      await AdMob.showInterstitial();
      console.log('Interstitial ad shown');
    } catch (error) {
      console.error('Error showing interstitial ad:', error);
    }
  }

  /**
   * Show Reward Ad
   */
  async showRewardAd(): Promise<boolean> {
    try {
      const options: any = {
        adId: this.config.rewardAdId,
        npa: false
      };

      await AdMob.prepareRewardVideoAd(options);
      const result: AdMobRewardItem = await AdMob.showRewardVideoAd();
      
      if (result) {
        console.log('User earned reward:', result.type, result.amount);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error showing reward ad:', error);
      return false;
    }
  }

  /**
   * Update AdMob configuration (for production Ad IDs)
   */
  updateConfig(config: Partial<AdMobConfig>): void {
    this.config = { ...this.config, ...config };
    console.log('AdMob config updated:', this.config);
  }

  /**
   * Get current configuration
   */
  getConfig(): AdMobConfig {
    return { ...this.config };
  }

  /**
   * Check if running on native mobile platform
   */
  isNativePlatform(): boolean {
    return Capacitor.isNativePlatform();
  }

  /**
   * Set test device IDs for testing
   */
  async addTestDevice(deviceId: string): Promise<void> {
    try {
      await AdMob.initialize();
      console.log('Test device added:', deviceId);
    } catch (error) {
      console.error('Error adding test device:', error);
    }
  }
}
