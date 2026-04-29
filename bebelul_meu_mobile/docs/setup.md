# Setup

## Prerequisites

- Flutter SDK in `PATH`
- Android Studio or Android command-line SDK
- Java 17
- Android release keystore for production builds

## Local Development

Run from `bebelul_meu_mobile`:

```bash
flutter pub get
flutter run
```

## Verification

```bash
flutter analyze
flutter test
```

## Android Release Build

Create `android/key.properties` from `android/key.properties.example` or set the Android signing environment variables documented in `README.md`.

Then run:

```bash
flutter build appbundle --release
```

## Current Native Scope

- Dashboard and vaccines follow the new supplied design.
- App theme supports system, light, dark, and selectable palette variants.
- Remaining feature pages still reuse the existing migrated Flutter layouts until they are restyled with the shared components.
