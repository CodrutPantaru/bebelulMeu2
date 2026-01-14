import { Injectable, NgZone } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Keyboard, KeyboardResize } from '@capacitor/keyboard';

@Injectable({
  providedIn: 'root'
})
export class CapacitorService {
  constructor(private ngZone: NgZone) {}

  async initializeApp(): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      // Configure keyboard
      await this.configureKeyboard();
      
      // Set app to fullscreen mode
      await this.configureDisplay();
      
      // Handle safe area
      this.applySafeArea();
    }
  }

  private async configureKeyboard(): Promise<void> {
    try {
      // Hide keyboard accessory bar (iPad)
      await Keyboard.setAccessoryBarVisible({ isVisible: false });
      
      // Resize page when keyboard appears
      await Keyboard.setResizeMode({ mode: KeyboardResize.Native });
    } catch (error) {
      console.warn('Keyboard configuration not available:', error);
    }
  }

  private async configureDisplay(): Promise<void> {
    try {
      const { StatusBar, Style } = await import('@capacitor/status-bar');

      if (StatusBar) {
        // Set status bar style and color
        await StatusBar.setStyle({ style: Style.Light });
        await StatusBar.setBackgroundColor({ color: '#3b82f6' });
        
        // Don't overlay - let safe area handle spacing
        await StatusBar.setOverlaysWebView({ overlay: false });
        
        // Show status bar
        await StatusBar.show();
      }
    } catch (error) {
      console.warn('Display configuration not available:', error);
    }
  }

  private applySafeArea(): void {
    this.ngZone.runOutsideAngular(() => {
      // Ensure viewport-fit=cover is respected
      const viewport = document.querySelector('meta[name="viewport"]');
      if (viewport) {
        const content = viewport.getAttribute('content') || '';
        if (!content.includes('viewport-fit=cover')) {
          viewport.setAttribute('content', 
            'width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no, maximum-scale=1, interactive-widget=resizes-content'
          );
        }
      }

      // Add safe area CSS variables
      const root = document.documentElement;
      const safeAreaTop = getComputedStyle(root).getPropertyValue('--safe-area-inset-top') || '0px';
      const safeAreaBottom = getComputedStyle(root).getPropertyValue('--safe-area-inset-bottom') || '0px';
      const safeAreaLeft = getComputedStyle(root).getPropertyValue('--safe-area-inset-left') || '0px';
      const safeAreaRight = getComputedStyle(root).getPropertyValue('--safe-area-inset-right') || '0px';

      root.style.setProperty('--safe-area-inset-top', safeAreaTop);
      root.style.setProperty('--safe-area-inset-bottom', safeAreaBottom);
      root.style.setProperty('--safe-area-inset-left', safeAreaLeft);
      root.style.setProperty('--safe-area-inset-right', safeAreaRight);
    });
  }
}
