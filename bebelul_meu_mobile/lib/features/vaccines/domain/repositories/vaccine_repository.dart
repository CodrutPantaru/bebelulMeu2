import 'package:bebelul_meu_mobile/features/vaccines/domain/models/vaccine_entry.dart';

abstract class VaccineRepository {
  Future<List<VaccineEntry>> getVaccines();

  Future<void> saveVaccines(List<VaccineEntry> items);
}
