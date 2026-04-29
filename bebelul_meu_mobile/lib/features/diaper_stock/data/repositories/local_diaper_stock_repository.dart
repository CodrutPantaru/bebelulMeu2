import 'dart:convert';

import 'package:bebelul_meu_mobile/core/storage/app_storage_keys.dart';
import 'package:bebelul_meu_mobile/core/storage/key_value_store.dart';
import 'package:bebelul_meu_mobile/features/diaper_stock/domain/models/diaper_stock_item.dart';
import 'package:bebelul_meu_mobile/features/diaper_stock/domain/repositories/diaper_stock_repository.dart';

class LocalDiaperStockRepository implements DiaperStockRepository {
  LocalDiaperStockRepository(this._store);

  final KeyValueStore _store;

  @override
  Future<List<DiaperStockItem>> getItems() async {
    final raw = await _store.readString(AppStorageKeys.diaperStock);
    if (raw == null || raw.isEmpty) {
      return const [];
    }

    final decoded = jsonDecode(raw) as List<dynamic>;
    return decoded
        .cast<Map<String, dynamic>>()
        .map(DiaperStockItem.fromMap)
        .toList(growable: false);
  }

  @override
  Future<void> saveItems(List<DiaperStockItem> items) {
    return _store.writeString(
      AppStorageKeys.diaperStock,
      jsonEncode(items.map((item) => item.toMap()).toList(growable: false)),
    );
  }
}
