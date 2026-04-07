import 'package:bebelul_meu_mobile/features/teething/domain/models/tooth_entry.dart';

abstract class TeethingRepository {
  Future<List<ChildToothEntry>> getChildTeeth();

  Future<void> saveChildTeeth(List<ChildToothEntry> items);
}
