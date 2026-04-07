import 'dart:convert';

import 'package:bebelul_meu_mobile/core/storage/app_storage_keys.dart';
import 'package:bebelul_meu_mobile/core/storage/key_value_store.dart';
import 'package:bebelul_meu_mobile/features/temperature/data/seed/seed_temperatures.dart';
import 'package:bebelul_meu_mobile/features/temperature/domain/models/temperature_entry.dart';
import 'package:bebelul_meu_mobile/features/temperature/domain/repositories/temperature_repository.dart';

class LocalTemperatureRepository implements TemperatureRepository {
  LocalTemperatureRepository(this._store);

  final KeyValueStore _store;

  @override
  Future<List<TemperatureEntry>> getTemperatures() async {
    final raw = await _store.readString(AppStorageKeys.temperatures);
    if (raw == null || raw.isEmpty) {
      await saveTemperatures(seedTemperatures);
      return seedTemperatures;
    }

    final decoded = jsonDecode(raw) as List<dynamic>;
    return decoded
        .cast<Map<String, dynamic>>()
        .map(TemperatureEntry.fromMap)
        .toList(growable: false);
  }

  @override
  Future<void> saveTemperatures(List<TemperatureEntry> items) {
    final payload = items.map((item) => item.toMap()).toList(growable: false);
    return _store.writeString(AppStorageKeys.temperatures, jsonEncode(payload));
  }
}
