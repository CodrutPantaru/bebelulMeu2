import 'dart:convert';

import 'package:bebelul_meu_mobile/core/storage/app_storage_keys.dart';
import 'package:bebelul_meu_mobile/core/storage/key_value_store.dart';
import 'package:bebelul_meu_mobile/features/development/domain/models/development_entry.dart';
import 'package:bebelul_meu_mobile/features/development/domain/repositories/development_repository.dart';

class LocalDevelopmentRepository implements DevelopmentRepository {
  LocalDevelopmentRepository(this._store);

  final KeyValueStore _store;

  @override
  Future<List<ChildMilestoneEntry>> getMilestones() async {
    final raw = await _store.readString(AppStorageKeys.developments);
    if (raw == null || raw.isEmpty) {
      return const [];
    }

    final decoded = jsonDecode(raw) as List<dynamic>;
    return decoded
        .cast<Map<String, dynamic>>()
        .map(ChildMilestoneEntry.fromMap)
        .toList(growable: false);
  }

  @override
  Future<void> saveMilestones(List<ChildMilestoneEntry> items) {
    final payload = items.map((item) => item.toMap()).toList(growable: false);
    return _store.writeString(AppStorageKeys.developments, jsonEncode(payload));
  }
}
