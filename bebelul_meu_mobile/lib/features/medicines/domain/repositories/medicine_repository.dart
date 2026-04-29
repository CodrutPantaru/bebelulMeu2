import 'package:bebelul_meu_mobile/features/medicines/domain/models/medicine.dart';

abstract class MedicineRepository {
  Future<List<Medicine>> getMedicines();

  Future<void> saveMedicines(List<Medicine> items);
}
