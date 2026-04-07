# Bebelul Meu Mobile

This folder contains the Flutter mobile rewrite of the existing Angular application.

Current status:
- manual scaffold created because the local machine does not have the Flutter SDK installed
- initial app shell added
- first domain models migrated from Angular
- repository contracts added for the first migrated features
- migration plan documented in `docs/migration_plan.md`

## Next steps

1. Install Flutter SDK and run `flutter create .`
2. Run `flutter pub get`
3. Add Android/iOS platform folders
4. Start migrating storage and auth before screen-by-screen UI work

## Why a separate project

The Angular app remains the reference implementation while the mobile app is rebuilt in a cleaner architecture:
- `lib/app` for app bootstrap
- `lib/core` for shared theme and infrastructure
- `lib/features` for feature-based modules

## Initial migration targets

- children
- measurements
- diapers
- feeding
- sleep
- treatments
- reports
