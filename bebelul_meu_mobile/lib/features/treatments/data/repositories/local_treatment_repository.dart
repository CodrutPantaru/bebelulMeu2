import 'dart:convert';

import 'package:bebelul_meu_mobile/core/storage/app_storage_keys.dart';
import 'package:bebelul_meu_mobile/core/storage/key_value_store.dart';
import 'package:bebelul_meu_mobile/features/treatments/data/seed/seed_treatments.dart';
import 'package:bebelul_meu_mobile/features/treatments/domain/models/treatment.dart';
import 'package:bebelul_meu_mobile/features/treatments/domain/repositories/treatment_repository.dart';

class LocalTreatmentRepository implements TreatmentRepository {
  LocalTreatmentRepository(this._store);

  final KeyValueStore _store;

  @override
  Future<List<Treatment>> getTreatments() async {
    final raw = await _store.readString(AppStorageKeys.treatments);
    if (raw == null || raw.isEmpty) {
      await saveTreatments(seedTreatments);
      return seedTreatments;
    }

    final decoded = jsonDecode(raw) as List<dynamic>;
    return decoded
        .cast<Map<String, dynamic>>()
        .map(Treatment.fromMap)
        .toList(growable: false);
  }

  @override
  Future<void> saveTreatments(List<Treatment> treatments) {
    final payload =
        treatments.map((item) => item.toMap()).toList(growable: false);
    return _store.writeString(AppStorageKeys.treatments, jsonEncode(payload));
  }

  @override
  Future<List<TreatmentDose>> getDoses() async {
    final raw = await _store.readString(AppStorageKeys.treatmentDoses);
    if (raw == null || raw.isEmpty) {
      await saveDoses(seedTreatmentDoses);
      return seedTreatmentDoses;
    }

    final decoded = jsonDecode(raw) as List<dynamic>;
    return decoded
        .cast<Map<String, dynamic>>()
        .map(TreatmentDose.fromMap)
        .toList(growable: false);
  }

  @override
  Future<void> saveDoses(List<TreatmentDose> doses) {
    final payload = doses.map((item) => item.toMap()).toList(growable: false);
    return _store.writeString(
        AppStorageKeys.treatmentDoses, jsonEncode(payload));
  }
}
