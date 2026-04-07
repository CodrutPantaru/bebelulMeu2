import 'dart:convert';

import 'package:bebelul_meu_mobile/core/storage/app_storage_keys.dart';
import 'package:bebelul_meu_mobile/core/storage/key_value_store.dart';
import 'package:bebelul_meu_mobile/features/dashboard/data/seed/seed_dashboard_activity.dart';
import 'package:bebelul_meu_mobile/features/dashboard/domain/models/dashboard_activity.dart';
import 'package:bebelul_meu_mobile/features/dashboard/domain/repositories/dashboard_activity_repository.dart';

class LocalDashboardActivityRepository implements DashboardActivityRepository {
  LocalDashboardActivityRepository(this._store);

  final KeyValueStore _store;

  @override
  Future<List<FeedingEntry>> getFeedings() async {
    final raw = await _store.readString(AppStorageKeys.feedings);
    if (raw == null || raw.isEmpty) {
      await saveFeedings(seedFeedings);
      return seedFeedings;
    }

    final decoded = jsonDecode(raw) as List<dynamic>;
    return decoded
        .cast<Map<String, dynamic>>()
        .map(FeedingEntry.fromMap)
        .toList(growable: false);
  }

  @override
  Future<void> saveFeedings(List<FeedingEntry> items) {
    final payload = items.map((item) => item.toMap()).toList(growable: false);
    return _store.writeString(AppStorageKeys.feedings, jsonEncode(payload));
  }

  @override
  Future<List<DiaperChangeEntry>> getDiaperChanges() async {
    final raw = await _store.readString(AppStorageKeys.diaperChanges);
    if (raw == null || raw.isEmpty) {
      await saveDiaperChanges(seedDiaperChanges);
      return seedDiaperChanges;
    }

    final decoded = jsonDecode(raw) as List<dynamic>;
    return decoded
        .cast<Map<String, dynamic>>()
        .map(DiaperChangeEntry.fromMap)
        .toList(growable: false);
  }

  @override
  Future<void> saveDiaperChanges(List<DiaperChangeEntry> items) {
    final payload = items.map((item) => item.toMap()).toList(growable: false);
    return _store.writeString(
        AppStorageKeys.diaperChanges, jsonEncode(payload));
  }

  @override
  Future<List<SleepEntry>> getSleepEntries() async {
    final raw = await _store.readString(AppStorageKeys.sleeps);
    if (raw == null || raw.isEmpty) {
      await saveSleepEntries(seedSleepEntries);
      return seedSleepEntries;
    }

    final decoded = jsonDecode(raw) as List<dynamic>;
    return decoded
        .cast<Map<String, dynamic>>()
        .map(SleepEntry.fromMap)
        .toList(growable: false);
  }

  @override
  Future<void> saveSleepEntries(List<SleepEntry> items) {
    final payload = items.map((item) => item.toMap()).toList(growable: false);
    return _store.writeString(AppStorageKeys.sleeps, jsonEncode(payload));
  }
}
