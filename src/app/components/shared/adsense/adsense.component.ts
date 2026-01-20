import { Component, Input, OnInit, AfterViewInit, PLATFORM_ID, inject } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { AdSenseService } from '../../../services/adsense.service';

/**
 * Google AdSense Component
 * Displays Google AdSense ads with automatic loading
 * 
 * Usage:
 * <app-adsense 
 *   adSlot="1234567890" 
 *   adFormat="auto" 
 *   display="block"
 *   [fullWidthResponsive]="true">
 * </app-adsense>
 */
@Component({
  selector: 'app-adsense',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="ad-wrapper" [class.dark]="isDark">
      @if (showPlaceholder) {
        <div class="ad-loading">
          <div class="ad-label">{{ label }}</div>
          <div class="ad-info">Loading advertisement...</div>
        </div>
      }
      <ins class="adsbygoogle"
           [style.display]="display"
           [attr.data-ad-client]="adClient"
           [attr.data-ad-slot]="adSlot"
           [attr.data-ad-format]="adFormat"
           [attr.data-full-width-responsive]="fullWidthResponsive">
      </ins>
    </div>
  `,
  styles: [`
    .ad-wrapper {
      margin: 16px 0;
      min-height: 100px;
      display: flex;
      flex-direction: column;
      align-items: center;
      position: relative;
      max-height:100px;

    }

    .ad-loading {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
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
      z-index: 0;
    }

    .ad-wrapper.dark .ad-loading {
      border-color: #475569;
      background: #1e293b;
      color: #64748b;
    }

    .ad-label {
      text-transform: uppercase;
      font-size: 12px;
      letter-spacing: 1px;
    }

    .ad-info {
      font-size: 11px;
      opacity: 0.7;
    }

    .adsbygoogle {
      position: relative;
      z-index: 1;
    }

    /* Hide placeholder when ad loads */
    .ad-wrapper:has(.adsbygoogle[data-ad-status="filled"]) .ad-loading {
      display: none;
    }
  `]
})
export class AdSenseComponent implements OnInit, AfterViewInit {
  @Input() adSlot: string = ''; // Your AdSense ad slot ID
  @Input() adFormat: string = 'auto'; // 'auto', 'rectangle', 'vertical', 'horizontal'
  @Input() display: string = 'block'; // 'block', 'inline-block'
  @Input() fullWidthResponsive: boolean = true;
  @Input() isDark: boolean = false;
  @Input() label: string = 'Advertisement';
  @Input() showPlaceholder: boolean = true; // Show loading placeholder

  private adSenseService = inject(AdSenseService);
  private platformId = inject(PLATFORM_ID);
  
  adClient: string = '';

  ngOnInit(): void {
    this.adClient = this.adSenseService.getAdClient();
    
    if (!this.adClient) {
      console.warn('AdSense client ID not set. Call AdSenseService.setAdClient() in app initialization.');
    }
  }

  async ngAfterViewInit(): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) {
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
