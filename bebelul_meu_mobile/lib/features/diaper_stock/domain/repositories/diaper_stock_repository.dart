import 'package:bebelul_meu_mobile/features/diaper_stock/domain/models/diaper_stock_item.dart';

abstract class DiaperStockRepository {
  Future<List<DiaperStockItem>> getItems();

  Future<void> saveItems(List<DiaperStockItem> items);
}
