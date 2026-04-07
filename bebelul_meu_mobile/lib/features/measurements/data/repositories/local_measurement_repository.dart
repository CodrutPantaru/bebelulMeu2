import 'dart:convert';

import 'package:bebelul_meu_mobile/core/storage/app_storage_keys.dart';
import 'package:bebelul_meu_mobile/core/storage/key_value_store.dart';
import 'package:bebelul_meu_mobile/features/measurements/data/seed/seed_measurements.dart';
import 'package:bebelul_meu_mobile/features/measurements/domain/models/measurement.dart';
import 'package:bebelul_meu_mobile/features/measurements/domain/repositories/measurement_repository.dart';

class LocalMeasurementRepository implements MeasurementRepository {
  LocalMeasurementRepository(this._store);

  final KeyValueStore _store;

  @override
  Future<List<Measurement>> getAllMeasurements() async {
    final raw = await _store.readString(AppStorageKeys.measurements);
    if (raw == null || raw.isEmpty) {
      await saveMeasurements(seedMeasurements);
      return seedMeasurements;
    }

    final decoded = jsonDecode(raw) as List<dynamic>;
    return decoded
        .cast<Map<String, dynamic>>()
        .map(Measurement.fromMap)
        .toList(growable: false);
  }

  @override
  Future<List<Measurement>> getMeasurementsByChild(String childId) async {
    final items = await getAllMeasurements();
    return items
        .where((item) => item.childId == childId)
        .toList(growable: false);
  }

  @override
  Future<void> saveMeasurements(List<Measurement> measurements) {
    final payload =
        measurements.map((item) => item.toMap()).toList(growable: false);
    return _store.writeString(
      AppStorageKeys.measurements,
      jsonEncode(payload),
    );
  }
}
