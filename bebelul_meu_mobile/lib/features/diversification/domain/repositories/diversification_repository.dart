import 'package:bebelul_meu_mobile/features/diversification/domain/models/diversification_entry.dart';

abstract class DiversificationRepository {
  Future<List<DiversificationFoodEntry>> getFoods();

  Future<void> saveFoods(List<DiversificationFoodEntry> items);

  Future<List<DiversificationRecord>> getRecords();

  Future<void> saveRecords(List<DiversificationRecord> items);
}
