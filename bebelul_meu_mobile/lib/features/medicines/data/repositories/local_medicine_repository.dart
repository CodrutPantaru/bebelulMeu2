import 'dart:convert';

import 'package:bebelul_meu_mobile/core/storage/app_storage_keys.dart';
import 'package:bebelul_meu_mobile/core/storage/key_value_store.dart';
import 'package:bebelul_meu_mobile/features/medicines/domain/models/medicine.dart';
import 'package:bebelul_meu_mobile/features/medicines/domain/repositories/medicine_repository.dart';

class LocalMedicineRepository implements MedicineRepository {
  LocalMedicineRepository(this._store);

  final KeyValueStore _store;

  @override
  Future<List<Medicine>> getMedicines() async {
    final raw = await _store.readString(AppStorageKeys.medicines);
    if (raw == null || raw.isEmpty) {
      return const [];
    }

    final decoded = jsonDecode(raw) as List<dynamic>;
    return decoded
        .cast<Map<String, dynamic>>()
        .map(Medicine.fromMap)
        .toList(growable: false);
  }

  @override
  Future<void> saveMedicines(List<Medicine> items) {
    return _store.writeString(
      AppStorageKeys.medicines,
      jsonEncode(items.map((item) => item.toMap()).toList(growable: false)),
    );
  }
}
