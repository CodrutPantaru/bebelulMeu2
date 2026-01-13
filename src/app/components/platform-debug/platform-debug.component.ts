import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PlatformService } from '../../services/platform.service';

@Component({
  selector: 'app-platform-debug',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="platform-debug-card">
      <div class="platform-header">
        <h3>{{ platform()?.displayName }}</h3>
        <div class="badge-group">
          <span *ngIf="platform()?.isNativeApp" class="badge badge-native">📱 Native</span>
          <span *ngIf="platform()?.isPWA" class="badge badge-pwa">💻 PWA</span>
          <span *ngIf="platform()?.isWeb && !platform()?.isPWA" class="badge badge-web">🌐 Web</span>
          <span *ngIf="platform()?.isAndroid" class="badge badge-android">🤖 Android</span>
          <span *ngIf="platform()?.isIOS" class="badge badge-ios">🍎 iOS</span>
        </div>
      </div>

      <div class="platform-details">
        <div class="detail-row">
          <span class="label">Native App:</span>
          <span class="value">{{ platform()?.isNativeApp ? '✅ Yes' : '❌ No' }}</span>
        </div>
        <div class="detail-row">
          <span class="label">PWA Installed:</span>
          <span class="value">{{ platform()?.isPWA ? '✅ Yes' : '❌ No' }}</span>
        </div>
        <div class="detail-row">
          <span class="label">Native Plugins:</span>
          <span class="value">{{ platform()?.canUseNativePlugins ? '✅ Available' : '❌ Not Available' }}</span>
        </div>
        <div class="detail-row">
          <span class="label">Install Prompt:</span>
          <span class="value">{{ platform()?.installPromptAvailable ? '✅ Available' : '❌ Not Available' }}</span>
        </div>
      </div>

      <div class="features-section">
        <h4>Available Features:</h4>
        <div class="features-grid">
          <div class="feature" [class.available]="features()?.canUseGooglePlayBilling">
            <span class="icon">{{ features()?.canUseGooglePlayBilling ? '✅' : '❌' }}</span>
            <span class="name">Google Play Billing</span>
          </div>
          <div class="feature" [class.available]="features()?.canUseAppStoreBilling">
            <span class="icon">{{ features()?.canUseAppStoreBilling ? '✅' : '❌' }}</span>
            <span class="name">App Store Billing</span>
          </div>
          <div class="feature" [class.available]="features()?.canUseStripeBilling">
            <span class="icon">{{ features()?.canUseStripeBilling ? '✅' : '❌' }}</span>
            <span class="name">Stripe Billing</span>
          </div>
          <div class="feature" [class.available]="features()?.canAccessDeviceStorage">
            <span class="icon">{{ features()?.canAccessDeviceStorage ? '✅' : '❌' }}</span>
            <span class="name">Device Storage</span>
          </div>
          <div class="feature" [class.available]="features()?.canAccessCamera">
            <span class="icon">{{ features()?.canAccessCamera ? '✅' : '❌' }}</span>
            <span class="name">Camera</span>
          </div>
          <div class="feature" [class.available]="features()?.canAccessLocation">
            <span class="icon">{{ features()?.canAccessLocation ? '✅' : '❌' }}</span>
            <span class="name">Location</span>
          </div>
          <div class="feature" [class.available]="features()?.canUsePushNotifications">
            <span class="icon">{{ features()?.canUsePushNotifications ? '✅' : '❌' }}</span>
            <span class="name">Push Notifications</span>
          </div>
          <div class="feature" [class.available]="features()?.supportsOfflineMode">
            <span class="icon">{{ features()?.supportsOfflineMode ? '✅' : '❌' }}</span>
            <span class="name">Offline Mode</span>
          </div>
        </div>
      </div>

      <div class="actions">
        <button *ngIf="platform()?.installPromptAvailable" 
                (click)="installPWA()"
                class="btn btn-primary">
          📥 Install App
        </button>
        <button (click)="logDebugInfo()" class="btn btn-secondary">
          🐛 Log Debug Info
        </button>
      </div>
    </div>
  `,
  styles: [`
    .platform-debug-card {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border-radius: 12px;
      padding: 16px;
      margin: 16px;
      color: white;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
    }

    .platform-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
      border-bottom: 2px solid rgba(255, 255, 255, 0.2);
      padding-bottom: 12px;
    }

    .platform-header h3 {
      margin: 0;
      font-size: 18px;
      font-weight: 600;
    }

    .badge-group {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .badge {
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
      white-space: nowrap;
    }

    .badge-native {
      background: #ff6b6b;
    }

    .badge-pwa {
      background: #4ecdc4;
    }

    .badge-web {
      background: #ffd93d;
      color: #333;
    }

    .badge-android {
      background: #6bcf7f;
    }

    .badge-ios {
      background: #95a5a6;
    }

    .platform-details {
      background: rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      padding: 12px;
      margin-bottom: 16px;
      backdrop-filter: blur(10px);
    }

    .detail-row {
      display: flex;
      justify-content: space-between;
      padding: 8px 0;
      font-size: 14px;
    }

    .detail-row .label {
      font-weight: 500;
    }

    .detail-row .value {
      font-family: monospace;
      font-weight: 600;
    }

    .features-section {
      margin-bottom: 16px;
    }

    .features-section h4 {
      margin: 0 0 12px 0;
      font-size: 14px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      opacity: 0.9;
    }

    .features-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
      gap: 8px;
    }

    .feature {
      background: rgba(255, 255, 255, 0.1);
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 8px;
      padding: 12px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      font-size: 12px;
      text-align: center;
      transition: all 0.2s;
      cursor: default;
    }

    .feature.available {
      background: rgba(107, 207, 127, 0.2);
      border-color: #6bcf7f;
    }

    .feature .icon {
      font-size: 18px;
    }

    .feature .name {
      font-weight: 500;
      word-break: break-word;
    }

    .actions {
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
    }

    .btn {
      padding: 10px 16px;
      border: none;
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
      font-size: 14px;
      transition: all 0.2s;
    }

    .btn-primary {
      background: #ff6b6b;
      color: white;
    }

    .btn-primary:hover {
      background: #ff5252;
      transform: translateY(-2px);
    }

    .btn-secondary {
      background: rgba(255, 255, 255, 0.2);
      color: white;
      border: 1px solid rgba(255, 255, 255, 0.4);
    }

    .btn-secondary:hover {
      background: rgba(255, 255, 255, 0.3);
      transform: translateY(-2px);
    }

    @media (max-width: 600px) {
      .platform-header {
        flex-direction: column;
        align-items: flex-start;
      }

      .badge-group {
        margin-top: 8px;
      }

      .features-grid {
        grid-template-columns: repeat(auto-fit, minmax(100px, 1fr));
      }
    }
  `]
})
export class PlatformDebugComponent implements OnInit {
  private platformService = inject(PlatformService);

  platform = this.platformService.platform;
  features = () => this.platformService.getFeatures();

  ngOnInit() {
    // Log platform info on init
    this.platformService.logPlatformInfo();
  }

  async installPWA() {
    const success = await this.platformService.installPWA();
    if (success) {
      console.log('PWA installation initiated');
    }
  }

  logDebugInfo() {
    this.platformService.logPlatformInfo();
  }
}
