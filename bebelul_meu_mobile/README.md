# Bebelul Meu Mobile

Native Flutter rewrite of the Bebelul Meu Angular PWA.

## Current Status

- Flutter app shell and feature-first architecture are in place.
- Dashboard, vaccines, and the migrated feature flows use the new pastel design system from the supplied references.
- Light, dark, system mode, and future palette variants are centralized in `lib/core/theme`.
- Android package id is `com.bebelulmeu.app`.
- Release signing is configured through `android/key.properties` or Android signing environment variables.

## Run Locally

```powershell
flutter pub get
flutter run
```

## Verify

```powershell
flutter analyze
flutter test
flutter build appbundle --release
```

Flutter was installed locally at `C:\Users\Codrut\dev\flutter`, and `C:\Users\Codrut\dev\flutter\bin` was added to the user `PATH`. Open a new terminal if `flutter` is not resolved in an existing shell.

## Release Artifacts

- `build/app/outputs/bundle/release/app-release.aab`
- `build/app/outputs/flutter-apk/app-release.apk`

## Release Signing

Create `android/key.properties` from `android/key.properties.example`:

```properties
storeFile=../release-keystore.jks
storePassword=...
keyAlias=bebelul-meu
keyPassword=...
```

Equivalent environment variables are also supported:

- `ANDROID_KEYSTORE_FILE`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

## Migration Plan

See `docs/migration_plan.md`.
