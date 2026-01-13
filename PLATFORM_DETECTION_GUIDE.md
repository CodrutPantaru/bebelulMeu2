# Platform Detection Guide - PWA vs Native App vs Web Browser

## Overview

The app now detects which environment it's running in:
- **Native Android App** (via Capacitor): Can use native plugins, Google Play Billing
- **PWA (Progressive Web App)**: Can use service workers, offline mode, still web-based
- **Web Browser**: Standard browser experience, full Stripe support

## Visual Indicator

On the **Settings page**, you'll see a colorful card showing:
- 📱 **Native** (red) - Running as native Android app via Capacitor
- 💻 **PWA** (cyan) - Installed as Progressive Web App
- 🌐 **Web** (yellow) - Standard web browser
- 🤖 **Android** (green) - Android platform
- 🍎 **iOS** (gray) - iOS platform (future support)

## Usage in Code

### Basic Detection

```typescript
import { PlatformService } from '../../services/platform.service';

export class MyComponent {
  private platformService = inject(PlatformService);

  // Signal properties - automatically update
  platform = this.platformService.platform;
  isPWA = this.platformService.isPWA;
  isNativeApp = this.platformService.isNativeApp;
  isAndroid = this.platformService.isAndroid;

  // Display name
  displayName = this.platformService.displayName; // "Native Android App", "PWA", etc.
}
```

### In Templates

```html
<!-- Show different content based on platform -->
@if (isNativeApp()) {
  <p>You're using the native Android app!</p>
} @else if (isPWA()) {
  <p>You're using the PWA - you can install it on home screen.</p>
} @else {
  <p>You're using the web browser version.</p>
}
```

### Get Available Features

```typescript
export class UpgradeComponent {
  private platformService = inject(PlatformService);

  ngOnInit() {
    const features = this.platformService.getFeatures();
    
    if (features.canUseGooglePlayBilling) {
      // Show Google Play Billing option
    } else if (features.canUseStripeBilling) {
      // Show Stripe checkout option
    }
  }
}
```

## Feature Detection

The `getFeatures()` method returns:

```typescript
{
  canUseGooglePlayBilling: boolean,      // Android native only
  canUseAppStoreBilling: boolean,        // iOS native only
  canUseStripeBilling: boolean,          // Web & PWA
  canAccessDeviceStorage: boolean,       // Native only
  canAccessCamera: boolean,              // Native + modern browsers
  canAccessLocation: boolean,            // Native + browsers with permission
  canUsePushNotifications: boolean,      // Native + PWA
  supportsOfflineMode: boolean,          // Native + PWA
}
```

## Practical Examples

### Example 1: Different Payment Methods

```typescript
async upgradeUser(plan: Plan) {
  const features = this.platformService.getFeatures();

  if (features.canUseGooglePlayBilling) {
    // Use Google Play Billing for Android
    await this.inAppPurchaseService.purchase(plan.googlePlayId);
  } else if (features.canUseStripeBilling) {
    // Use Stripe for web/PWA
    await this.stripeService.startCheckout(plan.priceId);
  }
}
```

### Example 2: Camera Access

```typescript
async takeMeasurementPhoto() {
  if (!this.platformService.getFeatures().canAccessCamera) {
    this.toast.show('Camera not available on this platform');
    return;
  }

  // Proceed with camera
  const photo = await Camera.getPhoto({ resultType: CameraResultType.Uri });
}
```

### Example 3: Install PWA Prompt

```typescript
@Component({
  template: `
    <button *ngIf="platformService.installPromptAvailable()"
            (click)="installApp()">
      📥 Install App
    </button>
  `
})
export class AppComponent {
  platformService = inject(PlatformService);

  async installApp() {
    const success = await this.platformService.installPWA();
    if (success) {
      console.log('Installation initiated');
    }
  }
}
```

## Debug Information

The service automatically logs detailed platform information. Open **Browser Console** or **Logcat** to see:

```
Platform Information
├─ Display Name: Native Android App
├─ Is PWA: false
├─ Is Native App: true
├─ Is Android: true
├─ Is iOS: false
├─ Is Web: false
├─ Can Use Native Plugins: true
├─ Install Prompt Available: false
├─ Features:
│  ├─ canUseGooglePlayBilling: true
│  ├─ canUseAppStoreBilling: false
│  ├─ canUseStripeBilling: false
│  ├─ canAccessDeviceStorage: true
│  ├─ canAccessCamera: true
│  ├─ canAccessLocation: true
│  ├─ canUsePushNotifications: true
│  └─ supportsOfflineMode: true
└─ User Agent: Mozilla/5.0 (Linux; Android 15; Medium_Phone_API_35)...
```

## Implementation Details

### How Detection Works

1. **Native App Detection**
   - Uses `Capacitor.isNativePlatform()`
   - Checks if Capacitor plugins are available

2. **PWA Detection**
   - Checks `display-mode: standalone` (CSS media query)
   - Checks `display-mode: fullscreen` (full screen app)
   - Listens for `beforeinstallprompt` event
   - Detects when app is installed via `appinstalled` event

3. **Platform Detection**
   - `Capacitor.getPlatform()` returns: 'android', 'ios', 'web', 'electron'
   - Can differentiate between Android and iOS

4. **Feature Detection**
   - Checks for Service Worker availability
   - Tests for API support (Camera, Geolocation, etc.)
   - Analyzes available Capacitor plugins

### Signals vs Computed

All properties are Angular signals for reactivity:

```typescript
platform = this.platformService.platform; // ReadonlySignal
isPWA = this.platformService.isPWA;       // ComputedSignal
isNativeApp = this.platformService.isNativeApp; // ComputedSignal

// Updates automatically when platform changes
ngOnInit() {
  effect(() => {
    console.log('Platform changed to:', this.isPWA());
  });
}
```

## Handling Platform-Specific Logic

### Good Practice - Platform Abstraction

```typescript
// ❌ Bad - scattered platform checks
async uploadPhoto() {
  if (Capacitor.isNativePlatform()) {
    // Native logic
  } else {
    // Web logic
  }
}

// ✅ Good - use PlatformService abstraction
async uploadPhoto() {
  const service = this.getUploadService();
  await service.upload();
}

private getUploadService() {
  if (this.platformService.isNativeApp()) {
    return this.nativeUploadService;
  }
  return this.webUploadService;
}
```

## Settings Page - Platform Information Card

Users can see their platform info in **Settings → Platform Information**:

The card shows:
- **Platform type** with badges (Native, PWA, Web)
- **Platform details** (native vs PWA, Android vs iOS)
- **Available features** with checkmarks
- **Action buttons**:
  - 📥 "Install App" (only if not already installed)
  - 🐛 "Log Debug Info" (opens browser console logs)

## Configuration Detection

The platform info automatically routes payment systems:

| Platform | Detection | Payment Method | In-App Plugins |
|----------|-----------|----------------|----------------|
| **Native Android** | `isNativeApp() && isAndroid()` | Google Play Billing | ✅ Full |
| **Native iOS** | `isNativeApp() && isIOS()` | App Store IAP | ✅ Full |
| **PWA Installed** | `isPWA()` | Stripe | 🔒 Limited |
| **Web Browser** | `isWeb()` | Stripe | 🔒 Limited |

## Testing Different Platforms

### Test as Web Browser
- Open `http://localhost:4200` in browser
- No installation (not a PWA)
- Use Stripe payment
- Result: `displayName = "Web Browser"`

### Test as PWA
- Open `http://localhost:4200` in Chrome/Firefox
- Click "Install" prompt (or menu → Install app)
- Launch from home screen/app drawer
- Result: `displayName = "Progressive Web App (PWA)"`

### Test as Native Android
- Build with `npm run build && npx cap sync && ./gradlew installDebug`
- App runs via Capacitor native container
- Has access to native plugins
- Result: `displayName = "Native Android App"`

## Next Steps

Once you have this detection in place:

1. **Implement Google Play Billing** (Android native only)
2. **Implement App Store IAP** (iOS native only)
3. **Optimize PWA experience** (offline data, home screen, notifications)
4. **Route payments** based on platform detection
5. **Feature parity** - ensure all features work across all platforms

## Files

- **Service**: `src/app/services/platform.service.ts`
- **Debug Component**: `src/app/components/platform-debug/platform-debug.component.ts`
- **Settings Integration**: `src/app/components/settings/settings.component.ts`

