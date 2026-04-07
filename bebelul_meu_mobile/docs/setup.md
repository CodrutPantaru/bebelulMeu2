# Setup

This project was scaffolded manually because the current machine does not have Flutter installed.

## Once Flutter SDK is available

Run these commands from `bebelul_meu_mobile`:

```bash
flutter create . --platforms android,ios
flutter pub get
flutter analyze
flutter test
```

## Recommended next implementation step

1. add a storage package
2. implement `ChildRepository`
3. implement `MeasurementRepository`
4. create a simple dashboard backed by stored data

## Packages to decide later

- state management: Riverpod or Bloc
- local storage: Hive or Isar
- routing: go_router
- PDF generation: pdf
- charts: fl_chart
- notifications: flutter_local_notifications
