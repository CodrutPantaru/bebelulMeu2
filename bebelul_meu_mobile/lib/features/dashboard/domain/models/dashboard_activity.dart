enum FeedingType {
  breastmilk,
  pumped,
  formula;

  static FeedingType fromValue(String value) {
    return FeedingType.values.firstWhere(
      (item) => item.name == value,
      orElse: () => FeedingType.breastmilk,
    );
  }
}

enum DiaperChangeType {
  wet,
  poop,
  dry;

  static DiaperChangeType fromValue(String value) {
    return DiaperChangeType.values.firstWhere(
      (item) => item.name == value,
      orElse: () => DiaperChangeType.wet,
    );
  }
}

class FeedingEntry {
  const FeedingEntry({
    required this.id,
    required this.childId,
    required this.type,
    required this.occurredAt,
    this.volumeMl,
    this.preparedVolumeMl,
    this.preparedPortions,
    this.formulaLotId,
    this.consumedFromStock = false,
    this.leftBreastSeconds,
    this.rightBreastSeconds,
    this.notes,
  });

  final String id;
  final String childId;
  final FeedingType type;
  final DateTime occurredAt;
  final int? volumeMl;
  final int? preparedVolumeMl;
  final int? preparedPortions;
  final String? formulaLotId;
  final bool consumedFromStock;
  final int? leftBreastSeconds;
  final int? rightBreastSeconds;
  final String? notes;

  FeedingEntry copyWith({
    String? id,
    String? childId,
    FeedingType? type,
    DateTime? occurredAt,
    int? volumeMl,
    int? preparedVolumeMl,
    int? preparedPortions,
    String? formulaLotId,
    bool? consumedFromStock,
    int? leftBreastSeconds,
    int? rightBreastSeconds,
    String? notes,
  }) {
    return FeedingEntry(
      id: id ?? this.id,
      childId: childId ?? this.childId,
      type: type ?? this.type,
      occurredAt: occurredAt ?? this.occurredAt,
      volumeMl: volumeMl ?? this.volumeMl,
      preparedVolumeMl: preparedVolumeMl ?? this.preparedVolumeMl,
      preparedPortions: preparedPortions ?? this.preparedPortions,
      formulaLotId: formulaLotId ?? this.formulaLotId,
      consumedFromStock: consumedFromStock ?? this.consumedFromStock,
      leftBreastSeconds: leftBreastSeconds ?? this.leftBreastSeconds,
      rightBreastSeconds: rightBreastSeconds ?? this.rightBreastSeconds,
      notes: notes ?? this.notes,
    );
  }

  factory FeedingEntry.fromMap(Map<String, dynamic> map) {
    return FeedingEntry(
      id: map['id'] as String,
      childId: map['childId'] as String,
      type: FeedingType.fromValue(map['type'] as String),
      occurredAt: DateTime.parse(map['occurredAt'] as String),
      volumeMl: map['volumeMl'] as int?,
      preparedVolumeMl: map['preparedVolumeMl'] as int?,
      preparedPortions: map['preparedPortions'] as int?,
      formulaLotId: map['formulaLotId'] as String?,
      consumedFromStock: map['consumedFromStock'] as bool? ?? false,
      leftBreastSeconds: map['leftBreastSeconds'] as int?,
      rightBreastSeconds: map['rightBreastSeconds'] as int?,
      notes: map['notes'] as String?,
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'childId': childId,
      'type': type.name,
      'occurredAt': occurredAt.toIso8601String(),
      'volumeMl': volumeMl,
      'preparedVolumeMl': preparedVolumeMl,
      'preparedPortions': preparedPortions,
      'formulaLotId': formulaLotId,
      'consumedFromStock': consumedFromStock,
      'leftBreastSeconds': leftBreastSeconds,
      'rightBreastSeconds': rightBreastSeconds,
      'notes': notes,
    };
  }
}

class DiaperChangeEntry {
  const DiaperChangeEntry({
    required this.id,
    required this.childId,
    required this.type,
    required this.occurredAt,
    this.diaperStockId,
    this.consumedFromStock = false,
    this.notes,
  });

  final String id;
  final String childId;
  final DiaperChangeType type;
  final DateTime occurredAt;
  final String? diaperStockId;
  final bool consumedFromStock;
  final String? notes;

  DiaperChangeEntry copyWith({
    String? id,
    String? childId,
    DiaperChangeType? type,
    DateTime? occurredAt,
    String? diaperStockId,
    bool? consumedFromStock,
    String? notes,
  }) {
    return DiaperChangeEntry(
      id: id ?? this.id,
      childId: childId ?? this.childId,
      type: type ?? this.type,
      occurredAt: occurredAt ?? this.occurredAt,
      diaperStockId: diaperStockId ?? this.diaperStockId,
      consumedFromStock: consumedFromStock ?? this.consumedFromStock,
      notes: notes ?? this.notes,
    );
  }

  factory DiaperChangeEntry.fromMap(Map<String, dynamic> map) {
    return DiaperChangeEntry(
      id: map['id'] as String,
      childId: map['childId'] as String,
      type: DiaperChangeType.fromValue(map['type'] as String),
      occurredAt: DateTime.parse(map['occurredAt'] as String),
      diaperStockId: map['diaperStockId'] as String?,
      consumedFromStock: map['consumedFromStock'] as bool? ?? false,
      notes: map['notes'] as String?,
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'childId': childId,
      'type': type.name,
      'occurredAt': occurredAt.toIso8601String(),
      'diaperStockId': diaperStockId,
      'consumedFromStock': consumedFromStock,
      'notes': notes,
    };
  }
}

class SleepEntry {
  const SleepEntry({
    required this.id,
    required this.childId,
    required this.startAt,
    this.endAt,
    this.notes,
  });

  final String id;
  final String childId;
  final DateTime startAt;
  final DateTime? endAt;
  final String? notes;

  bool get isActive => endAt == null;

  Duration get duration => (endAt ?? DateTime.now()).difference(startAt);

  SleepEntry copyWith({
    String? id,
    String? childId,
    DateTime? startAt,
    DateTime? endAt,
    String? notes,
  }) {
    return SleepEntry(
      id: id ?? this.id,
      childId: childId ?? this.childId,
      startAt: startAt ?? this.startAt,
      endAt: endAt ?? this.endAt,
      notes: notes ?? this.notes,
    );
  }

  factory SleepEntry.fromMap(Map<String, dynamic> map) {
    return SleepEntry(
      id: map['id'] as String,
      childId: map['childId'] as String,
      startAt: DateTime.parse(map['startAt'] as String),
      endAt:
          map['endAt'] == null ? null : DateTime.parse(map['endAt'] as String),
      notes: map['notes'] as String?,
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'childId': childId,
      'startAt': startAt.toIso8601String(),
      'endAt': endAt?.toIso8601String(),
      'notes': notes,
    };
  }
}
