import 'dart:convert';

import 'package:bebelul_meu_mobile/core/storage/app_storage_keys.dart';
import 'package:bebelul_meu_mobile/core/storage/key_value_store.dart';
import 'package:bebelul_meu_mobile/features/diversification/domain/models/diversification_entry.dart';
import 'package:bebelul_meu_mobile/features/diversification/domain/repositories/diversification_repository.dart';

class LocalDiversificationRepository implements DiversificationRepository {
  LocalDiversificationRepository(this._store);

  final KeyValueStore _store;

  @override
  Future<List<DiversificationFoodEntry>> getFoods() async {
    final raw = await _store.readString(AppStorageKeys.diversificationFoods);
    if (raw == null || raw.isEmpty) {
      return const [];
    }

    final decoded = jsonDecode(raw) as List<dynamic>;
    return decoded
        .cast<Map<String, dynamic>>()
        .map(DiversificationFoodEntry.fromMap)
        .toList(growable: false);
  }

  @override
  Future<List<DiversificationRecord>> getRecords() async {
    final raw = await _store.readString(AppStorageKeys.diversificationRecords);
    if (raw == null || raw.isEmpty) {
      return const [];
    }

    final decoded = jsonDecode(raw) as List<dynamic>;
    return decoded
        .cast<Map<String, dynamic>>()
        .map(DiversificationRecord.fromMap)
        .toList(growable: false);
  }

  @override
  Future<void> saveFoods(List<DiversificationFoodEntry> items) {
    final payload = items.map((item) => item.toMap()).toList(growable: false);
    return _store.writeString(
      AppStorageKeys.diversificationFoods,
      jsonEncode(payload),
    );
  }

  @override
  Future<void> saveRecords(List<DiversificationRecord> items) {
    final payload = items.map((item) => item.toMap()).toList(growable: false);
    return _store.writeString(
      AppStorageKeys.diversificationRecords,
      jsonEncode(payload),
    );
  }
}
