import 'dart:convert';

import 'package:bebelul_meu_mobile/core/storage/app_storage_keys.dart';
import 'package:bebelul_meu_mobile/core/storage/key_value_store.dart';
import 'package:bebelul_meu_mobile/features/teething/domain/models/tooth_entry.dart';
import 'package:bebelul_meu_mobile/features/teething/domain/repositories/teething_repository.dart';

class LocalTeethingRepository implements TeethingRepository {
  LocalTeethingRepository(this._store);

  final KeyValueStore _store;

  @override
  Future<List<ChildToothEntry>> getChildTeeth() async {
    final raw = await _store.readString(AppStorageKeys.teething);
    if (raw == null || raw.isEmpty) {
      return const [];
    }

    final decoded = jsonDecode(raw) as List<dynamic>;
    return decoded
        .cast<Map<String, dynamic>>()
        .map(ChildToothEntry.fromMap)
        .toList(growable: false);
  }

  @override
  Future<void> saveChildTeeth(List<ChildToothEntry> items) {
    final payload = items.map((item) => item.toMap()).toList(growable: false);
    return _store.writeString(AppStorageKeys.teething, jsonEncode(payload));
  }
}
