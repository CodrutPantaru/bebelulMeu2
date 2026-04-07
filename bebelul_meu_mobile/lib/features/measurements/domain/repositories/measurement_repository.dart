import 'package:bebelul_meu_mobile/features/measurements/domain/models/measurement.dart';

abstract class MeasurementRepository {
  Future<List<Measurement>> getAllMeasurements();
  Future<List<Measurement>> getMeasurementsByChild(String childId);
  Future<void> saveMeasurements(List<Measurement> measurements);
}
