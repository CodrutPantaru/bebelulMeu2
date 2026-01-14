import { Injectable } from '@angular/core';
import { signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';

@Injectable({
  providedIn: 'root'
})
export class AppInfoService {
  readonly isNative = signal(Capacitor.isNativePlatform());
  readonly platform = signal<'android' | 'ios' | 'web'>(this.getPlatform());
  readonly version = signal('1.0.2'); // From package.json

  private getPlatform(): 'android' | 'ios' | 'web' {
    if (!Capacitor.isNativePlatform()) {
      return 'web';
    }
    return Capacitor.getPlatform() as 'android' | 'ios';
  }

  getPlatformLabel(): string {
    const platform = this.platform();
    switch (platform) {
      case 'android':
        return '📱 Android App';
      case 'ios':
        return '🍎 iOS App';
      case 'web':
        return '🌐 Web App';
      default:
        return 'Web App';
    }
  }

  getVersionInfo(): string {
    return `v${this.version()}`;
  }

  getFullInfo(): string {
    return `${this.getPlatformLabel()} - ${this.getVersionInfo()}`;
  }
}
