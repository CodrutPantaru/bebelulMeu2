import 'package:bebelul_meu_mobile/features/temperature/domain/models/temperature_entry.dart';

abstract class TemperatureRepository {
  Future<List<TemperatureEntry>> getTemperatures();

  Future<void> saveTemperatures(List<TemperatureEntry> items);
}
