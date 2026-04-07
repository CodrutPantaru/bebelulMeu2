import 'dart:convert';

import 'package:bebelul_meu_mobile/core/storage/app_storage_keys.dart';
import 'package:bebelul_meu_mobile/core/storage/key_value_store.dart';
import 'package:bebelul_meu_mobile/features/vaccines/domain/models/vaccine_entry.dart';
import 'package:bebelul_meu_mobile/features/vaccines/domain/repositories/vaccine_repository.dart';

class LocalVaccineRepository implements VaccineRepository {
  LocalVaccineRepository(this._store);

  final KeyValueStore _store;

  @override
  Future<List<VaccineEntry>> getVaccines() async {
    final raw = await _store.readString(AppStorageKeys.vaccines);
    if (raw == null || raw.isEmpty) {
      return const [];
    }

    final decoded = jsonDecode(raw) as List<dynamic>;
    return decoded
        .cast<Map<String, dynamic>>()
        .map(VaccineEntry.fromMap)
        .toList(growable: false);
  }

  @override
  Future<void> saveVaccines(List<VaccineEntry> items) {
    final payload = items.map((item) => item.toMap()).toList(growable: false);
    return _store.writeString(AppStorageKeys.vaccines, jsonEncode(payload));
  }
}
