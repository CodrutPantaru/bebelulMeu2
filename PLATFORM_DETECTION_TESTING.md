# Platform Detection - Testing Guide

## Quick Test

### Fastest Way to Test Platform Detection

**Go to Settings page and look at the purple Platform Information card!**

That's it. No need to check console, code, or anything else. The UI tells you exactly which platform you're using.

## Three Test Scenarios

### Test 1: Web Browser Version

```
Goal: Verify web browser detection works

Steps:
1. npm start
2. Open http://localhost:4200
3. Go to Settings
4. Look at Platform Information card

Expected Result:
┌────────────────────────────┐
│ 🌐 Web                     │
├────────────────────────────┤
│ Display: Web Browser       │
│ Native: ❌ No              │
│ PWA: ❌ No                 │
│ Plugins: ❌ Not Available  │
├────────────────────────────┤
│ Features:                  │
│ ❌ Google Play Billing     │
│ ✅ Stripe Billing          │
│ ❌ Camera                  │
│ ❌ Push Notifications      │
│ ❌ Offline Mode            │
└────────────────────────────┘

Console Log:
✓ Platform Information
  ├─ Display Name: Web Browser
  ├─ Is PWA: false
  ├─ Is Native App: false
  ├─ Can Use Native Plugins: false
  └─ ...
```

### Test 2: PWA Version

```
Goal: Verify PWA detection works

Steps:
1. npm run build
2. npx http-server dist/bebelulMeu2/browser
3. Open http://localhost:8080 in browser
4. Look for "Install app" prompt (bottom banner in Chrome)
5. Click "Install"
6. Open app from home screen
7. Go to Settings

Expected Result:
┌────────────────────────────┐
│ 💻 PWA                     │
├────────────────────────────┤
│ Display: PWA               │
│ Native: ❌ No              │
│ PWA: ✅ Yes                │
│ Plugins: ❌ Not Available  │
├────────────────────────────┤
│ Features:                  │
│ ❌ Google Play Billing     │
│ ✅ Stripe Billing          │
│ ⚠️ Camera                  │
│ ✅ Push Notifications      │
│ ✅ Offline Mode            │
└────────────────────────────┘

Key Difference from Web:
- NO address bar
- NO browser back button
- Looks like native app
- Platform info shows "PWA: ✅ Yes"
```

### Test 3: Native Android Version

```
Goal: Verify native app detection works

Steps:
1. npm run build
2. npx cap sync android
3. cd android
4. ./gradlew.bat assembleDebug installDebug --no-daemon
5. adb shell "am start -n com.bebelulmeu/.MainActivity"
6. Go to Settings

Expected Result:
┌────────────────────────────┐
│ 📱 Native                  │
│ 🤖 Android                 │
├────────────────────────────┤
│ Display: Native Android    │
│ Native: ✅ Yes             │
│ PWA: ❌ No                 │
│ Plugins: ✅ Available      │
├────────────────────────────┤
│ Features:                  │
│ ✅ Google Play Billing     │
│ ❌ Stripe Billing          │
│ ✅ Camera                  │
│ ✅ Push Notifications      │
│ ✅ Offline Mode            │
└────────────────────────────┘

Key Differences from Web/PWA:
- Full native Android UI
- Capacitor plugins available
- Better performance
- Google Play Billing possible
```

## Detailed Feature Testing

### 1. Google Play Billing Detection

```typescript
// Test: Google Play Billing should ONLY be available on native Android

const features = this.platformService.getFeatures();

// Test Cases:
✓ Web Browser:       canUseGooglePlayBilling = false
✓ PWA:              canUseGooglePlayBilling = false  
✓ Native Android:   canUseGooglePlayBilling = true
✓ Native iOS:       canUseGooglePlayBilling = false
```

Test Code:
```typescript
it('should detect Google Play Billing availability', () => {
  // When native Android
  if (this.platformService.isNativeApp() && 
      this.platformService.isAndroid()) {
    expect(this.platformService.getFeatures().canUseGooglePlayBilling).toBe(true);
  }
  
  // When not native or not Android
  else {
    expect(this.platformService.getFeatures().canUseGooglePlayBilling).toBe(false);
  }
});
```

### 2. Stripe Billing Detection

```typescript
// Test: Stripe Billing should work on Web + PWA, NOT native

const features = this.platformService.getFeatures();

// Test Cases:
✓ Web Browser:       canUseStripeBilling = true
✓ PWA:              canUseStripeBilling = true
✓ Native Android:   canUseStripeBilling = false
✓ Native iOS:       canUseStripeBilling = false
```

### 3. Camera Access Detection

```typescript
// Test: Camera should work on PWA + Native, limited on Web

const features = this.platformService.getFeatures();

// Test Cases:
⚠️ Web Browser:      canAccessCamera = false or true (if permissions)
✓ PWA:              canAccessCamera = true (after permission)
✓ Native Android:   canAccessCamera = true
✓ Native iOS:       canAccessCamera = true
```

### 4. Offline Support Detection

```typescript
// Test: Offline should work on PWA + Native, NOT on plain Web

const features = this.platformService.getFeatures();

// Test Cases:
✓ Web Browser:       supportsOfflineMode = false
✓ PWA:              supportsOfflineMode = true
✓ Native Android:   supportsOfflineMode = true
✓ Native iOS:       supportsOfflineMode = true
```

## Console Testing

### Method 1: Click "Log Debug Info" Button

1. Go to **Settings** page
2. Look for **Platform Information card** (purple)
3. Click **"🐛 Log Debug Info"** button
4. Open browser **Developer Tools (F12)**
5. Look for **"Platform Information"** group in Console
6. Expand to see all details

### Method 2: Manual Console Log

```typescript
// In any component
private platformService = inject(PlatformService);

ngOnInit() {
  this.platformService.logPlatformInfo();
  // Check browser console (F12) for output
}
```

### Expected Console Output

#### For Web Browser:
```
Platform Information
├─ Display Name: Web Browser
├─ Is PWA: false
├─ Is Native App: false
├─ Is Android: false
├─ Is iOS: false
├─ Is Web: true
├─ Can Use Native Plugins: false
├─ Install Prompt Available: false
├─ Features:
│  ├─ canUseGooglePlayBilling: false
│  ├─ canUseAppStoreBilling: false
│  ├─ canUseStripeBilling: true
│  ├─ canAccessDeviceStorage: false
│  ├─ canAccessCamera: (depends on permissions)
│  ├─ canAccessLocation: (depends on permissions)
│  ├─ canUsePushNotifications: false
│  └─ supportsOfflineMode: false
└─ User Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) ...
```

#### For PWA:
```
Platform Information
├─ Display Name: Progressive Web App (PWA)
├─ Is PWA: true
├─ Is Native App: false
├─ Is Android: false
├─ Is iOS: false
├─ Is Web: false
├─ Can Use Native Plugins: false
├─ Install Prompt Available: false
├─ Features:
│  ├─ canUseGooglePlayBilling: false
│  ├─ canUseAppStoreBilling: false
│  ├─ canUseStripeBilling: true
│  ├─ canAccessDeviceStorage: true
│  ├─ canAccessCamera: true
│  ├─ canAccessLocation: true
│  ├─ canUsePushNotifications: true
│  └─ supportsOfflineMode: true
└─ User Agent: Mozilla/5.0 (Linux; Android 15) ...
```

#### For Native Android:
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
└─ User Agent: Mozilla/5.0 (Linux; Android 15) ...
```

## Automated Test Suite

### Unit Tests Example

```typescript
describe('PlatformService', () => {
  let service: PlatformService;

  beforeEach(() => {
    service = TestBed.inject(PlatformService);
  });

  describe('Platform Detection', () => {
    it('should detect web browser correctly', () => {
      expect(service.isWeb()).toBeTruthy();
      expect(service.isNativeApp()).toBeFalsy();
      expect(service.isPWA()).toBeFalsy();
    });

    it('should provide correct display name for web', () => {
      expect(service.displayName()).toBe('Web Browser');
    });

    it('should have correct features for web', () => {
      const features = service.getFeatures();
      expect(features.canUseStripeBilling).toBe(true);
      expect(features.canUseGooglePlayBilling).toBe(false);
      expect(features.supportsOfflineMode).toBe(false);
    });
  });

  describe('Payment Routing', () => {
    it('should route to Stripe for web', () => {
      const features = service.getFeatures();
      expect(features.canUseStripeBilling).toBe(true);
      expect(features.canUseGooglePlayBilling).toBe(false);
    });
  });
});
```

## Manual Test Checklist

### Web Browser Testing
- [ ] Navigate to http://localhost:4200
- [ ] Go to Settings page
- [ ] Platform card shows "Web Browser" with 🌐 badge
- [ ] "Native App: ❌ No" shows correctly
- [ ] "PWA Installed: ❌ No" shows correctly
- [ ] Features list shows Google Play ❌ and Stripe ✅
- [ ] Click "Log Debug Info" - console shows correct data
- [ ] User agent shows "Windows" or "Mac" (not Android)

### PWA Testing
- [ ] npm run build
- [ ] Start local server with built files
- [ ] Browser shows install prompt
- [ ] Click install
- [ ] Launch from home screen
- [ ] NO address bar visible
- [ ] NO browser back button
- [ ] Go to Settings
- [ ] Platform card shows "PWA" with 💻 badge
- [ ] "PWA Installed: ✅ Yes" shows correctly
- [ ] Features show offline ✅ and push ✅
- [ ] Works offline (try turning off wifi/network)

### Native Android Testing
- [ ] npm run build
- [ ] npx cap sync android
- [ ] ./gradlew assembleDebug installDebug
- [ ] App installs on emulator
- [ ] Click app icon to open
- [ ] Full native Android UI (no web elements visible)
- [ ] Go to Settings
- [ ] Platform card shows "Native Android App" with 📱 badge
- [ ] "Native App: ✅ Yes" shows correctly
- [ ] "Native Plugins: ✅ Available" shows correctly
- [ ] Google Play Billing ✅ shown in features
- [ ] Stripe Billing ❌ shown in features

## Common Issues & Troubleshooting

### Issue: Platform Information Shows Wrong Value

**Solution:**
1. Hard refresh browser (Ctrl+Shift+R or Cmd+Shift+R)
2. Clear service worker cache
3. Check browser console for errors
4. Try incognito/private window

### Issue: PWA Install Prompt Doesn't Appear

**Conditions required for prompt:**
- [ ] HTTPS enabled (localhost is exception)
- [ ] Valid manifest.webmanifest file
- [ ] Service Worker registered
- [ ] User hasn't already installed
- [ ] Not in incognito/private mode
- [ ] App meets PWA criteria

**Fix:**
- Check browser console for service worker registration
- Verify manifest.webmanifest exists in public folder
- Try in non-incognito window
- Try different browser (Chrome, Firefox, Edge)

### Issue: Google Play Billing Shows False on Native

**Causes:**
- Not running as native app (check if using APK)
- Emulator doesn't have Play Services
- Capacitor not installed correctly

**Fix:**
- Verify APK is running: `adb shell getprop ro.serialno`
- Check emulator has Play Services installed
- Reinstall: `./gradlew clean assembleDebug installDebug`

## Performance Testing

### Check Platform Detection Performance

```typescript
// Measure platform detection time
const start = performance.now();
const platform = this.platformService.platform();
const end = performance.now();

console.log(`Platform detection: ${end - start}ms`);
// Should be < 1ms (near instant)
```

## Regression Testing

After any update, verify:

1. **Web Browser Detection**
   - Still detects as web browser
   - Stripe payment available
   - Google Play unavailable
   
2. **PWA Detection**
   - Still detects as PWA after install
   - Offline support working
   - All features available

3. **Native Android Detection**
   - Still detects as native
   - All native plugins available
   - Google Play available

4. **Settings Page**
   - Platform card displays correctly
   - All badges show properly
   - Features list accurate
   - Buttons functional

5. **Console Logging**
   - Debug button works
   - Console shows full information
   - No errors in output

## Continuous Integration Testing

```bash
# Add to CI/CD pipeline:
npm run build          # Builds app
npm run test           # Runs unit tests
npm run e2e            # Runs e2e tests including platform detection
npm run lint           # Lints code

# Platform-specific builds:
npm run build:dev      # Build for testing
npx cap sync android   # Sync for native testing
./gradlew test         # Android unit tests
```

