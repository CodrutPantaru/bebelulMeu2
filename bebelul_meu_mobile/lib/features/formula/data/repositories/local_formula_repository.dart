import 'dart:convert';

import 'package:bebelul_meu_mobile/core/storage/app_storage_keys.dart';
import 'package:bebelul_meu_mobile/core/storage/key_value_store.dart';
import 'package:bebelul_meu_mobile/features/formula/domain/models/formula_lot.dart';
import 'package:bebelul_meu_mobile/features/formula/domain/repositories/formula_repository.dart';

class LocalFormulaRepository implements FormulaRepository {
  LocalFormulaRepository(this._store);

  final KeyValueStore _store;

  @override
  Future<List<FormulaLot>> getFormulaLots() async {
    final raw = await _store.readString(AppStorageKeys.formulas);
    if (raw == null || raw.isEmpty) {
      return const [];
    }

    final decoded = jsonDecode(raw) as List<dynamic>;
    return decoded
        .cast<Map<String, dynamic>>()
        .map(FormulaLot.fromMap)
        .toList(growable: false);
  }

  @override
  Future<void> saveFormulaLots(List<FormulaLot> items) {
    final payload = items.map((item) => item.toMap()).toList(growable: false);
    return _store.writeString(AppStorageKeys.formulas, jsonEncode(payload));
  }
}
