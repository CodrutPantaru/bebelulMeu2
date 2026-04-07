import 'package:bebelul_meu_mobile/features/dashboard/domain/models/dashboard_activity.dart';

final seedFeedings = [
  FeedingEntry(
    id: 'feed-matei-1',
    childId: 'matei',
    type: FeedingType.formula,
    occurredAt: DateTime.now().subtract(const Duration(minutes: 48)),
    volumeMl: 180,
  ),
  FeedingEntry(
    id: 'feed-maria-1',
    childId: 'maria',
    type: FeedingType.pumped,
    occurredAt: DateTime.now().subtract(const Duration(hours: 2, minutes: 10)),
    volumeMl: 150,
  ),
  FeedingEntry(
    id: 'feed-luca-1',
    childId: 'luca',
    type: FeedingType.breastmilk,
    occurredAt: DateTime.now().subtract(const Duration(hours: 1, minutes: 22)),
  ),
];

final seedDiaperChanges = [
  DiaperChangeEntry(
    id: 'diaper-matei-1',
    childId: 'matei',
    type: DiaperChangeType.wet,
    occurredAt: DateTime.now().subtract(const Duration(hours: 1, minutes: 6)),
  ),
  DiaperChangeEntry(
    id: 'diaper-maria-1',
    childId: 'maria',
    type: DiaperChangeType.poop,
    occurredAt: DateTime.now().subtract(const Duration(hours: 3, minutes: 14)),
  ),
];

final seedSleepEntries = [
  SleepEntry(
    id: 'sleep-matei-1',
    childId: 'matei',
    startAt: DateTime.now().subtract(const Duration(hours: 4, minutes: 5)),
    endAt: DateTime.now().subtract(const Duration(hours: 2, minutes: 55)),
  ),
  SleepEntry(
    id: 'sleep-maria-1',
    childId: 'maria',
    startAt: DateTime.now().subtract(const Duration(minutes: 33)),
  ),
];
