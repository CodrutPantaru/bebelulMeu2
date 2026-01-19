import { Injectable, Renderer2, RendererFactory2, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

/**
 * Google AdSense Integration Service
 * Manages AdSense script loading and ad display
 */
@Injectable({
  providedIn: 'root'
})
export class AdSenseService {
  private renderer: Renderer2;
  private platformId = inject(PLATFORM_ID);
  private scriptLoaded = false;
  private adClient = ''; // Set via setAdClient() in main.ts

  constructor(private rendererFactory: RendererFactory2) {
    this.renderer = rendererFactory.createRenderer(null, null);
  }

  /**
   * Load AdSense script once
   */
  loadAdSenseScript(): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) {
      return Promise.resolve();
    }

    if (this.scriptLoaded) {
      return Promise.resolve();
    }

    return new Promise((resolve, reject) => {
      try {
        // Check if script already exists
        const existingScript = document.querySelector('script[src*="adsbygoogle"]');
        if (existingScript) {
          this.scriptLoaded = true;
          resolve();
          return;
        }

        // Create and append AdSense script
        const script = this.renderer.createElement('script');
        script.async = true;
        script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${this.adClient}`;
        script.crossOrigin = 'anonymous';
        
        script.onload = () => {
          this.scriptLoaded = true;
          resolve();
        };
        
        script.onerror = (error: any) => {
          console.error('Failed to load AdSense script:', error);
          reject(error);
        };

        this.renderer.appendChild(document.head, script);
      } catch (error) {
        console.error('Error loading AdSense script:', error);
        reject(error);
      }
    });
  }

  /**
   * Push ad to AdSense queue
   */
  pushAd(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    try {
      ((window as any).adsbygoogle = (window as any).adsbygoogle || []).push({});
    } catch (error) {
      console.error('AdSense push error:', error);
    }
  }

  /**
   * Set AdSense client ID
   */
  setAdClient(clientId: string): void {
    this.adClient = clientId;
  }

  /**
   * Get AdSense client ID
   */
  getAdClient(): string {
    return this.adClient;
  }
}
