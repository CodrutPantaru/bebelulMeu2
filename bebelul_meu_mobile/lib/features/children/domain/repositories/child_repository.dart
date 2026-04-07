import 'package:bebelul_meu_mobile/features/children/domain/models/child.dart';

abstract class ChildRepository {
  Future<List<Child>> getChildren();
  Future<Child?> getChildById(String id);
  Future<String?> getActiveChildId();
  Future<void> saveChildren(List<Child> children);
  Future<void> setActiveChildId(String? childId);
}
