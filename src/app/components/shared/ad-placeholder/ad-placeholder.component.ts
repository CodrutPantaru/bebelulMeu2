import { Component, Input, OnInit, AfterViewInit, PLATFORM_ID, inject } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { AdSenseService } from '../../../services/adsense.service';

/**
 * Ad Placeholder Component with Google AdSense Integration
 * Displays real Google AdSense ads on miobebe.com
 * Falls back to placeholder if AdSense is not configured
 */
@Component({
  selector: 'app-ad-placeholder',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="ad-container" [class.dark]="isDark">
      @if (showPlaceholder && !adSlot) {
        <div class="ad-placeholder">
          <div class="ad-label">{{ label }}</div>
          <div class="ad-dimensions">{{ width }} x {{ height }}</div>
        </div>
      }
      @if (adSlot) {
        <div class="ad-loading" [class.hidden]="!showPlaceholder">
          <div class="ad-label">{{ label }}</div>
          <div class="ad-info">Loading...</div>
        </div>
        <ins class="adsbygoogle"
             [style.display]="display"
             [attr.data-ad-client]="adClient"
             [attr.data-ad-slot]="adSlot"
             [attr.data-ad-format]="adFormat"
             [attr.data-full-width-responsive]="fullWidthResponsive">
        </ins>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
    }

    .ad-container {
      margin: 16px 0 24px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      position: relative;
      min-height: 100px;
      max-height:100px;
    }

    /* Extra space on larger screens */
    @media (min-width: 768px) {
      .ad-container {
        margin: 24px 0 40px;
      }
    }

    .ad-container.dark {
      border-color: #475569;
      background: #1e293b;
    }

    .ad-placeholder,
    .ad-loading {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 24px;
      color: #94a3b8;
      font-size: 14px;
      font-weight: 600;
      border: 2px dashed #e2e8f0;
      border-radius: 8px;
      background: #f8fafc;
      width: 100%;
    }

    .ad-container.dark .ad-placeholder,
    .ad-container.dark .ad-loading {
      color: #64748b;
      border-color: #475569;
      background: #1e293b;
    }

    .ad-loading {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      z-index: 0;
    }

    .ad-loading.hidden {
      display: none;
    }

    .ad-label {
      text-transform: uppercase;
      font-size: 12px;
      letter-spacing: 1px;
    }

    .ad-dimensions,
    .ad-info {
      font-size: 11px;
      opacity: 0.7;
    }

    .adsbygoogle {
      position: relative;
      z-index: 1;
      width: 100%;
    }

    /* Hide loading when ad is filled */
    .ad-container:has(.adsbygoogle[data-ad-status="filled"]) .ad-loading {
      display: none;
    }
  `]
})
export class AdPlaceholderComponent implements OnInit, AfterViewInit {
  @Input() label: string = 'Advertisement';
  @Input() width: string = '300';
  @Input() height: string = '250';
  @Input() isDark: boolean = false;
  
  // AdSense specific inputs
  @Input() adSlot: string = ''; // Optional: AdSense ad slot ID
  @Input() adFormat: string = 'auto'; // 'auto', 'rectangle', 'vertical', 'horizontal'
  @Input() display: string = 'block'; // 'block', 'inline-block'
  @Input() fullWidthResponsive: boolean = true;
  @Input() showPlaceholder: boolean = true; // Show loading placeholder

  private adSenseService = inject(AdSenseService);
  private platformId = inject(PLATFORM_ID);
  
  adClient: string = '';

  ngOnInit(): void {
    if (this.adSlot) {
      this.adClient = this.adSenseService.getAdClient();
      
      if (!this.adClient) {
        console.warn('AdSense client ID not set. Set it in main.ts using AdSenseService.setAdClient()');
      }
    }
  }

  async ngAfterViewInit(): Promise<void> {
    if (!this.adSlot || !isPlatformBrowser(this.platformId)) {
      return;
    }

    try {
      // Load AdSense script first
      await this.adSenseService.loadAdSenseScript();
      
      // Small delay to ensure DOM is ready
      setTimeout(() => {
        this.adSenseService.pushAd();
      }, 100);
    } catch (error) {
      console.error('Failed to initialize AdSense:', error);
    }
  }
}
