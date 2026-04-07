import 'package:bebelul_meu_mobile/features/formula/domain/models/formula_lot.dart';

abstract class FormulaRepository {
  Future<List<FormulaLot>> getFormulaLots();

  Future<void> saveFormulaLots(List<FormulaLot> items);
}
