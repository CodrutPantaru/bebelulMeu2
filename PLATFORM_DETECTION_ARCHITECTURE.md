# Visual Architecture - Platform Detection System

## System Diagram

```
                          Angular App (src/app)
                                  |
                ┌─────────────────┼─────────────────┐
                |                 |                 |
                v                 v                 v
            Browser          PWA Install         APK Install
          (Web Version)      (From Web)          (Native App)
                |                 |                 |
                |                 |                 |
        ┌───────┴─────────────┬───┴────────────┬───┴─────────┐
        |                     |                |               |
        v                     v                v               v
    Browser API        Service Worker    Capacitor           Native
    - DOM                - Cache API      Plugins          Android APIs
    - LocalStorage       - PWA APIs      - Camera          - Camera
    - Geolocation        - Push API      - Geolocation     - Sensors
    - Camera (limited)   - Background    - Notifications   - Notifications
                           Sync          - Storage          - Storage
                                        - Permissions     
                                                                |
                                                                |
                        ┌───────────────────────────────┬───────┴─────┬───────────────┐
                        |                               |             |               |
                        v                               v             v               v
                 PlatformService                  Payment Systems
                 ─────────────────                 ──────────────
                 • isNativeApp()      ┌────────────────────────────────────────┐
                 • isPWA()            │ Web/PWA: Stripe Payment Gateway        │
                 • isAndroid()        │                                        │
                 • displayName()      │ Native: Google Play Billing (IAP)     │
                 • getFeatures()      └────────────────────────────────────────┘
                 • logDebugInfo()
                        |
                        |
        ┌───────────────┼───────────────┐
        |               |               |
        v               v               v
    Components    Services         Features
    ───────────   ────────────     ────────
    Settings     UpgradeComponent   Payment
    (shows info) (routes payment)   Routing
    PlatformDebug AuthService       Feature
    (beautiful UI) StorageService   Detection
```

## Data Flow

```
1. App Initialization
   ───────────────────
   App Starts
       |
       v
   PlatformService Constructor
       |
       ├─ Detect Platform (Capacitor check)
       ├─ Detect PWA (media query + events)
       ├─ Identify Specific Platform (Android/iOS/Web)
       └─ Setup Signal with Results
       
2. Component Usage
   ─────────────────
   Component Injects PlatformService
       |
       ├─ Access platform signals (isPWA, isNativeApp, etc.)
       ├─ Get features list (canUseGooglePlayBilling, etc.)
       └─ Route business logic accordingly
       
3. Settings Page Display
   ─────────────────────
   SettingsComponent loads
       |
       v
   PlatformDebugComponent renders
       |
       ├─ Shows platform info
       ├─ Shows available features
       ├─ Provides debug button
       └─ Shows install prompt (if applicable)
```

## Component Hierarchy

```
AppComponent
    |
    ├─ SettingsComponent
    |   └─ PlatformDebugComponent ← Shows platform info here!
    |
    ├─ UpgradeComponent
    |   └─ Uses PlatformService to route payments
    |
    ├─ MeasurementsComponent
    |   └─ Could use camera (native only)
    |
    └─ ... other components
```

## Platform Detection Decision Tree

```
START
  |
  v
Is running in Capacitor?
  |
  ├─ YES → isNativeApp = true
  |  |
  |  v
  |  Get platform type from Capacitor
  |  |
  |  ├─ 'android' → isAndroid = true
  |  ├─ 'ios' → isIOS = true
  |  └─ Other → isWeb = true
  |
  ├─ NO → isNativeApp = false
  |  |
  |  v
  |  Check for PWA installation
  |  |
  |  ├─ display-mode: standalone? → isPWA = true
  |  ├─ display-mode: fullscreen? → isPWA = true
  |  ├─ appinstalled event? → isPWA = true
  |  └─ No → isPWA = false
  |
  v
Return PlatformInfo object
  |
  v
Signals updated
  |
  v
Components render based on signals
```

## Signal Reactivity

```
PlatformService Signals
─────────────────────────

platform ← Source (updated by detectPlatform())
   |
   ├─ isPWA ← Computed from platform
   ├─ isNativeApp ← Computed from platform
   ├─ isAndroid ← Computed from platform
   ├─ isIOS ← Computed from platform
   ├─ isWeb ← Computed from platform
   ├─ displayName ← Computed from platform
   └─ canUseNativePlugins ← Computed from platform
   
Component uses signals:
   @Component {
     platform = this.platformService.platform;
     isPWA = this.platformService.isPWA;
     // Signals are reactive - template updates automatically!
   }
```

## Feature Availability Matrix

```
                 WEB  PWA  NATIVE
Stripe           ✅   ✅    ❌
GooglePlay       ❌   ❌    ✅
Camera           ⚠️   ✅    ✅
Geolocation      ✅   ✅    ✅
Notifications    ❌   ✅    ✅
Offline          ❌   ✅    ✅
Background       ❌   ✅    ✅
Storage (large)  ❌   ✅    ✅
Native Speed     ❌   ❌    ✅
Install Icon     ❌   ✅    ✅


Features Object:
{
  canUseGooglePlayBilling: [false, false, true]
  canUseStripeBilling: [true, true, false]
  canAccessCamera: [false, true, true]
  supportsOfflineMode: [false, true, true]
  ... etc
}
```

## Settings Page UI Layout

```
┌─────────────────────────────────────────────────────┐
│  Settings / Contul meu                              │
├─────────────────────────────────────────────────────┤
│                                                       │
│  ┌─────────────────────────────────────────────────┐ │
│  │ 👤 Contul tău                                   │ │
│  ├─────────────────────────────────────────────────┤ │
│  │ Email: user@example.com                         │ │
│  │ Type: PRO (or FREE, or TRIAL)                   │ │
│  │ [💳 Manage Subscription] or [⭐ Upgrade]        │ │
│  │ [🚪 Sign Out]                                   │ │
│  └─────────────────────────────────────────────────┘ │
│                                                       │
│  ┌─────────────────────────────────────────────────┐ │
│  │ ┌───────────────────────────────────────────┐   │ │
│  │ │ 📱 Native   💻 PWA   🤖 Android           │   │ │
│  │ ├───────────────────────────────────────────┤   │ │
│  │ │ Native Android App                        │   │ │
│  │ │ Native App: ✅ Yes                        │   │ │
│  │ │ PWA Installed: ❌ No                      │   │ │
│  │ │ Native Plugins: ✅ Available              │   │ │
│  │ ├───────────────────────────────────────────┤   │ │
│  │ │ Available Features:                       │   │ │
│  │ │ [✅ Google Play] [❌ Stripe] [✅ Camera]  │   │ │
│  │ │ [✅ Push] [✅ Offline] [✅ Storage]       │   │ │
│  │ ├───────────────────────────────────────────┤   │ │
│  │ │ [📥 Install App] [🐛 Debug Info]          │   │ │
│  │ └───────────────────────────────────────────┘   │ │
│  │ ← PLATFORM DEBUG COMPONENT RENDERS HERE ←       │ │
│  └─────────────────────────────────────────────────┘ │
│                                                       │
│  ┌─────────────────────────────────────────────────┐ │
│  │ ℹ️ Despre Aplicație                             │ │
│  ├─────────────────────────────────────────────────┤ │
│  │ Version: v1.0.2                                 │ │
│  │ [📚 Resources & Articles]                       │ │
│  │ [📝 Changelog]                                  │ │
│  │ [📋 Privacy Policy]                             │ │
│  └─────────────────────────────────────────────────┘ │
│                                                       │
│  ┌─────────────────────────────────────────────────┐ │
│  │ ⚠️ Delete Account (Danger Zone)                 │ │
│  ├─────────────────────────────────────────────────┤ │
│  │ [🗑️ Delete Permanently]                         │ │
│  └─────────────────────────────────────────────────┘ │
│                                                       │
└─────────────────────────────────────────────────────┘
         ↑
         └─ Platform Information card here!
            Beautiful purple gradient design
```

## Code Flow - Settings Page

```
SettingsComponent ngOnInit()
    |
    ├─ Inject PlatformService
    ├─ Get platform = this.platformService.platform
    |
    v
Template renders
    |
    ├─ <app-platform-debug></app-platform-debug>
    |   |
    |   v
    |   PlatformDebugComponent
    |   |
    |   ├─ Read platform() signal
    |   ├─ Read features() computed value
    |   ├─ Render platform info
    |   ├─ Show badges (Native, PWA, Android, etc.)
    |   ├─ Display feature grid
    |   ├─ Show install/debug buttons
    |   |
    |   v
    |   User sees:
    |   - Which platform they're using
    |   - What features are available
    |   - Can install PWA if eligible
    |   - Can see debug logs
    |
    v
User clicks "Log Debug Info"
    |
    v
platformService.logPlatformInfo()
    |
    v
Browser Console shows detailed logs
```

## Deployment Flow

```
Development
    |
    ├─ npm start
    |   └─ Web Browser Version
    |
    ├─ npm run build + manual PWA install
    |   └─ PWA Version
    |
    └─ npm run build + cap sync + gradlew
        └─ Native Android Version

All three versions:
    |
    ├─ Use same Angular code
    ├─ Detect platform at runtime
    ├─ Route features accordingly
    ├─ Same backend (Supabase)
    └─ Same database
```

## Why This Matters

```
┌──────────────────────────────────────────────┐
│ Single Angular App → Three Distribution       │
│ Channels                                      │
├──────────────────────────────────────────────┤
│                                              │
│ 🌐 Web Browser                              │
│ ├─ Direct URL (localhost:4200, website)    │
│ ├─ Always available                         │
│ └─ Payment: Stripe                          │
│                                              │
│ 💻 PWA (Progressive Web App)                │
│ ├─ Installable from browser                │
│ ├─ Home screen icon                        │
│ ├─ Offline support                         │
│ └─ Payment: Stripe                          │
│                                              │
│ 📱 Native Android App                       │
│ ├─ Google Play Store (future)              │
│ ├─ APK distribution                        │
│ ├─ Full native capabilities                │
│ └─ Payment: Google Play Billing            │
│                                              │
│ Platform Detection System enables all       │
│ three without code duplication!             │
│                                              │
└──────────────────────────────────────────────┘
```

