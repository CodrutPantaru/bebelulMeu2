import 'package:bebelul_meu_mobile/features/dashboard/domain/models/dashboard_activity.dart';

abstract class DashboardActivityRepository {
  Future<List<FeedingEntry>> getFeedings();
  Future<void> saveFeedings(List<FeedingEntry> items);

  Future<List<DiaperChangeEntry>> getDiaperChanges();
  Future<void> saveDiaperChanges(List<DiaperChangeEntry> items);

  Future<List<SleepEntry>> getSleepEntries();
  Future<void> saveSleepEntries(List<SleepEntry> items);
}
