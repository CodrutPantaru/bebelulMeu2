# Native Migration Plan

## Decision

The native rewrite uses Flutter, not Kotlin-first Android.

Reasons:
- one design system covers Android now and iOS/web later if needed
- Material 3 theming makes light/dark and future palettes central instead of page-specific
- the repo already contains a functional Flutter migration with local repositories, seed data, backup, and feature pages
- Kotlin-only would require reimplementing the existing migrated features before visual work could start

## Production Architecture

- `lib/app`: bootstrap, dependency construction, app-wide theme mode
- `lib/core/theme`: extensible light/dark palettes and shared color tokens
- `lib/features/<feature>/domain`: immutable models and repository contracts
- `lib/features/<feature>/data`: local persistence and seed data
- `lib/features/<feature>/presentation`: native Flutter screens
- `android`: production Android package, manifest, release signing setup

## Migration Phases

### Phase 1: Native Foundation

Status: complete.

- Flutter app shell exists in `bebelul_meu_mobile`
- app state is centralized in `AppController`
- repositories use a shared key-value storage abstraction
- Android package id is `com.bebelulmeu.app`
- app label is `Bebelul Meu`

### Phase 2: Design System

Status: complete for migrated mobile screens.

- pastel visual language matching the supplied references
- dark mode via `ThemeMode.system`, `ThemeMode.light`, and `ThemeMode.dark`
- future palette support through `AppThemeVariant`
- reusable header, brand mark, baby avatar, cards, and bottom navigation
- reusable feature shell applied across secondary flows

### Phase 3: Dashboard/Landing

Status: updated to follow the Angular landing arrangement while keeping the Flutter color system.

- app header with logo, brand title, and profile avatar
- Angular-style child selector strip with selected child, sibling avatars, add child, and sleep state toggle
- child info card, daily summary, compact last activity actions, instrument grid, and resources entry
- `Astăzi` summary card
- quick actions for feeding, diaper, sleep, treatment dose when available, and temperature
- instrument grid
- Angular-style landing footer with medicine, diaper stock, formula, and retained history shortcut

### Phase 4: Vaccines

Status: complete for the supplied vaccine direction.

- page header and title block
- child profile card
- next-vaccine hero card
- compact stats
- vertical vaccine timeline
- note card
- existing add/edit/delete/complete logic retained

### Phase 5: Angular Route Parity

Status: implemented in Flutter for all Angular route families that exist in the repo.

- shared brand header, ambient background, and title system applied to feeding, formula, measurements, sleep, temperature, diapers, diversification, teething, development, treatments, reports, settings, child profiles, backup, useful numbers, and vaccines
- dashboard tool navigation maps to native Flutter screens
- quick-add interactions for feeding, diaper, sleep, and temperature are retained
- quick feeding now includes breastfeeding timer, left/right breast switching, estimated milk volume, pumped milk, formula portions, lot assignment, and optional stock deduction
- quick diaper changes now include change type, notes, active diaper lot assignment, and optional stock deduction
- quick treatment dose now records the dose and can deduct the matching medicine inventory item
- local repositories, seed data, backup/export, and Google Drive sync hooks are retained
- auth/login/register/forgot/reset flows are present as native screens with local session persistence and a repository boundary for Supabase
- upgrade/trial/status flow is present as a native PRO screen
- settings hub now exposes config, backup, children, resources, support, useful numbers, changelog, about, privacy, terms, medical disclaimer, and editorial policy
- resources/articles load the Angular JSON article corpus from Flutter assets and provide search, topics, and article detail rendering
- timeline provides a consolidated history across feedings, diapers, sleep, temperature, measurements, vaccines, treatments, teeth, diversification, and development
- medicine inventory is native and persisted locally
- diaper stock inventory is native and persisted locally

### Phase 6: Stock-Aware Core Flows

Status: implemented for the main daily flows.

- formula feedings persist prepared volume, consumed volume, prepared portions, formula lot id, and stock-consumption state
- deleting a formula feeding restores consumed portions to the linked formula lot
- diaper changes persist linked diaper stock id and stock-consumption state
- deleting a diaper change restores one diaper to the linked lot when stock was consumed
- treatment doses deduct the matching medicine inventory item by parsed dosage amount when stock consumption is enabled
- dashboard footer now follows the Angular landing footer pattern while keeping `Istoric`

### Phase 7: Native Notifications

Status: implemented.

- Android local notifications use `flutter_local_notifications` with Android 13 notification permission request
- scheduled notification support is configured with boot receiver and Gradle desugaring
- feeding reminders are scheduled from the latest feeding and configured breastfeeding interval
- treatment reminders are scheduled from active treatment frequency and the configured pre-dose offset
- vaccine reminders are scheduled one week before and on the due date for upcoming vaccines
- inventory reminders are scheduled for low/critical medicines, diaper stock, and formula lots
- config screen exposes permission request and test notification actions

### Phase 8: Angular Audit

Status: captured and used for parity checks.

- Angular localhost route audit saved under `build/angular-reference/route-audit.json`
- mobile screenshots saved under `build/angular-reference/*.png`
- guarded PRO routes were read from Angular source because unauthenticated localhost redirects them to `/login`

## Route Parity Matrix

| Angular route family | Flutter implementation |
| --- | --- |
| `/` landing/dashboard | `DashboardPage` |
| `/login`, `/forgot-password`, `/reset-password` | `AuthPage`, `PasswordRecoveryPage`, `ResetPasswordPage` |
| `/upgrade` | `UpgradePage` |
| `/settings`, `/config` | `SettingsHubPage`, `ConfigPage` |
| `/data-backup` | `BackupPage` |
| `/privacy`, `/terms`, `/about`, `/contact`, `/medical-disclaimer`, `/politica-editoriala`, `/changelog` | `StaticInfoPage` variants |
| `/resources`, `/resources/topic/:topic`, `/resources/:slug` | `ResourcesPage`, topic filter, `ArticleDetailPage` |
| `/timeline` | `TimelinePage` |
| `/measurements` | `MeasurementsPage` |
| `/temperature` | `TemperaturePage` |
| `/diaper-history` | `DiaperHistoryPage` |
| `/diapers` | `DiaperStockPage` |
| `/sleeping` | `SleepPage` |
| `/meds` | `MedicinesPage` |
| `/formula` | `FormulaPage` |
| `/reports` | `ReportsPage` |
| `/diversificare` | `DiversificationPage` |
| `/feeding` | `FeedingPage` |
| `/teething` | `TeethingPage` |
| `/development` | `DevelopmentPage` |
| `/treatments` | `TreatmentsPage` |

Product follow-ups that require production accounts or store-console data:
- Play Store privacy/data-safety copy
- Supabase auth and Stripe/PRO backend wiring when production credentials and mobile redirect URLs are finalized

## Release Checklist

1. Install Flutter SDK.
2. Run `flutter pub get`.
3. Copy `android/key.properties.example` to `android/key.properties`.
4. Point `storeFile` to the release keystore or set `ANDROID_KEYSTORE_FILE`.
5. Run `flutter analyze`.
6. Run `flutter test`.
7. Run `flutter build appbundle --release`.
8. Test the generated AAB on an Android device through internal testing.

## Verified In This Workspace

- `flutter analyze`: pass
- `flutter test`: pass
- `flutter build appbundle --release`: pass
- `flutter build apk --release`: pass
- release APK installed and launched on `emulator-5554`
- dashboard/footer smoke-tested with adb/UIAutomator after the Angular layout update
- Android notification permissions and scheduled-notification boot receivers verified with `dumpsys package`
- crash log checked after launch and navigation: no crash entries
