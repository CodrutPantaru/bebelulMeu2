# Migration Plan

## Goal

Build a separate Flutter mobile app while keeping the Angular app as the source of truth during migration.

## Architecture

- `lib/app`: app bootstrap and high-level composition
- `lib/core`: theme, storage abstractions, shared utilities
- `lib/features/<feature>`: feature modules with domain, data, and presentation layers

## Migration order

### Phase 0: Foundation

- install Flutter SDK
- run `flutter create .` inside `bebelul_meu_mobile`
- add state management and persistence packages only after the app shell is stable
- decide on navigation, storage, and API client conventions

### Phase 1: Domain models

Source Angular files:
- `src/app/models/child.model.ts`
- `src/app/models/measurement.model.ts`
- `src/app/models/diaper.model.ts`
- `src/app/models/feeding.model.ts`
- `src/app/models/sleep.model.ts`
- `src/app/models/treatment.model.ts`

Deliverables:
- immutable Dart models
- enum mapping
- JSON serialization strategy

### Phase 2: Local storage

Source Angular files:
- `src/app/services/storage.service.ts`
- `src/app/services/measurement.service.ts`
- `src/app/services/diaper.service.ts`
- `src/app/services/feeding.service.ts`

Deliverables:
- local repositories per feature
- one storage abstraction around SharedPreferences, Hive, or Isar
- migration rules from current Angular storage keys

### Phase 3: Auth and sync

Source Angular files:
- `src/app/services/auth.service.ts`
- `src/app/services/supabase.service.ts`
- `src/app/services/google-drive.service.ts`

Deliverables:
- Supabase auth flow
- session persistence
- cloud sync strategy

### Phase 4: Screens

Recommended order:
1. child selection and dashboard
2. measurements
3. diapers
4. feeding
5. sleep
6. treatments
7. reports
8. settings

### Phase 5: Notifications and reports

Source Angular files:
- `src/app/services/timer-notification.service.ts`
- `src/app/services/report-pdf.service.ts`

Deliverables:
- local notifications
- timer handling
- PDF export
- charts

## Decisions to keep

- feature-first structure
- explicit models for each record type
- separate domain/data/presentation responsibilities

## Decisions to avoid

- one giant landing/dashboard file equivalent to Angular `landing.component.ts`
- direct storage access from widgets
- duplicated preference logic across screens
