import 'dart:convert';

import 'package:bebelul_meu_mobile/core/storage/app_storage_keys.dart';
import 'package:bebelul_meu_mobile/core/storage/key_value_store.dart';
import 'package:bebelul_meu_mobile/features/useful_numbers/domain/models/useful_number.dart';
import 'package:bebelul_meu_mobile/features/useful_numbers/domain/repositories/useful_number_repository.dart';

class LocalUsefulNumberRepository implements UsefulNumberRepository {
  LocalUsefulNumberRepository(this._store);

  final KeyValueStore _store;

  @override
  Future<List<UsefulNumber>> getUsefulNumbers() async {
    final raw = await _store.readString(AppStorageKeys.usefulNumbers);
    if (raw == null || raw.isEmpty) {
      return const [];
    }

    final decoded = jsonDecode(raw) as List<dynamic>;
    return decoded
        .cast<Map<String, dynamic>>()
        .map(UsefulNumber.fromMap)
        .toList(growable: false);
  }

  @override
  Future<void> saveUsefulNumbers(List<UsefulNumber> items) {
    final payload = items.map((item) => item.toMap()).toList(growable: false);
    return _store.writeString(
        AppStorageKeys.usefulNumbers, jsonEncode(payload));
  }
}
