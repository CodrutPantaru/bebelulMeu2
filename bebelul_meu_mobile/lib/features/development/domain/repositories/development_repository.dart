import 'package:bebelul_meu_mobile/features/development/domain/models/development_entry.dart';

abstract class DevelopmentRepository {
  Future<List<ChildMilestoneEntry>> getMilestones();

  Future<void> saveMilestones(List<ChildMilestoneEntry> items);
}
