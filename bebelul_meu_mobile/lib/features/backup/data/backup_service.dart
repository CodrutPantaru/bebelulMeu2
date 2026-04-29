import 'dart:convert';

import 'package:bebelul_meu_mobile/core/storage/key_value_store.dart';

class BackupService {
  BackupService(this._store);

  final KeyValueStore _store;

  static const _keys = <String>[
    'baby_app_data',
    'active_child_id',
    'measurements_by_child',
    'diaper_changes',
    'feedings_by_child',
    'treatments',
    'treatment_doses',
    'medicines',
    'formula_stock',
    'diaper_stock',
    'sleep_entries',
    'temperatures',
    'vaccines',
    'diversification_foods',
    'diversification_records',
    'child_teeth',
    'development_entries',
    'useful_numbers',
    'app_preferences',
    'auth_session',
  ];

  Future<String> exportBackupJson() async {
    final all = await _store.readAll();
    final payload = <String, Object?>{
      'version': 1,
      'exportedAt': DateTime.now().toIso8601String(),
      'data': {
        for (final key in _keys)
          if (all.containsKey(key)) key: all[key],
      },
    };
    return const JsonEncoder.withIndent('  ').convert(payload);
  }

  Future<void> importBackupJson(String rawJson) async {
    final decoded = jsonDecode(rawJson) as Map<String, dynamic>;
    final data = decoded['data'] as Map<String, dynamic>? ?? decoded;
    for (final key in _keys) {
      if (!data.containsKey(key)) {
        continue;
      }
      final value = data[key];
      if (value is String) {
        await _store.writeString(key, value);
      } else {
        await _store.writeString(key, jsonEncode(value));
      }
    }
  }
}
