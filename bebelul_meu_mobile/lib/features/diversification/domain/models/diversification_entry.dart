enum FoodStage {
  stage1,
  stage2,
  stage3,
  stage4;

  static FoodStage fromValue(String value) {
    return FoodStage.values.firstWhere(
      (item) => item.name == value,
      orElse: () => FoodStage.stage1,
    );
  }
}

class DiversificationFoodEntry {
  const DiversificationFoodEntry({
    required this.id,
    required this.childId,
    required this.name,
    required this.category,
    required this.stage,
    required this.introducedAt,
    required this.liked,
    required this.rejected,
    required this.lastModified,
    this.allergens = const [],
    this.notes,
    this.lastTried,
  });

  final String id;
  final String childId;
  final String name;
  final String category;
  final FoodStage stage;
  final DateTime introducedAt;
  final List<String> allergens;
  final String? notes;
  final bool liked;
  final bool rejected;
  final DateTime? lastTried;
  final DateTime lastModified;

  DiversificationFoodEntry copyWith({
    String? id,
    String? childId,
    String? name,
    String? category,
    FoodStage? stage,
    DateTime? introducedAt,
    List<String>? allergens,
    String? notes,
    bool clearNotes = false,
    bool? liked,
    bool? rejected,
    DateTime? lastTried,
    bool clearLastTried = false,
    DateTime? lastModified,
  }) {
    return DiversificationFoodEntry(
      id: id ?? this.id,
      childId: childId ?? this.childId,
      name: name ?? this.name,
      category: category ?? this.category,
      stage: stage ?? this.stage,
      introducedAt: introducedAt ?? this.introducedAt,
      allergens: allergens ?? this.allergens,
      notes: clearNotes ? null : (notes ?? this.notes),
      liked: liked ?? this.liked,
      rejected: rejected ?? this.rejected,
      lastTried: clearLastTried ? null : (lastTried ?? this.lastTried),
      lastModified: lastModified ?? this.lastModified,
    );
  }

  factory DiversificationFoodEntry.fromMap(Map<String, dynamic> map) {
    return DiversificationFoodEntry(
      id: map['id'] as String,
      childId: map['childId'] as String,
      name: map['name'] as String,
      category: map['category'] as String,
      stage: FoodStage.fromValue(map['stage'] as String),
      introducedAt: DateTime.parse(map['introducedAt'] as String),
      allergens: (map['allergens'] as List<dynamic>? ?? const [])
          .map((item) => item.toString())
          .toList(growable: false),
      notes: map['notes'] as String?,
      liked: map['liked'] as bool? ?? false,
      rejected: map['rejected'] as bool? ?? false,
      lastTried: map['lastTried'] == null
          ? null
          : DateTime.parse(map['lastTried'] as String),
      lastModified: DateTime.parse(map['lastModified'] as String),
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'childId': childId,
      'name': name,
      'category': category,
      'stage': stage.name,
      'introducedAt': introducedAt.toIso8601String(),
      'allergens': allergens,
      'notes': notes,
      'liked': liked,
      'rejected': rejected,
      'lastTried': lastTried?.toIso8601String(),
      'lastModified': lastModified.toIso8601String(),
    };
  }
}

class DiversificationRecord {
  const DiversificationRecord({
    required this.childId,
    required this.lastModified,
    this.startedAt,
  });

  final String childId;
  final DateTime? startedAt;
  final DateTime lastModified;

  DiversificationRecord copyWith({
    String? childId,
    DateTime? startedAt,
    bool clearStartedAt = false,
    DateTime? lastModified,
  }) {
    return DiversificationRecord(
      childId: childId ?? this.childId,
      startedAt: clearStartedAt ? null : (startedAt ?? this.startedAt),
      lastModified: lastModified ?? this.lastModified,
    );
  }

  factory DiversificationRecord.fromMap(Map<String, dynamic> map) {
    return DiversificationRecord(
      childId: map['childId'] as String,
      startedAt: map['startedAt'] == null
          ? null
          : DateTime.parse(map['startedAt'] as String),
      lastModified: DateTime.parse(map['lastModified'] as String),
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'childId': childId,
      'startedAt': startedAt?.toIso8601String(),
      'lastModified': lastModified.toIso8601String(),
    };
  }
}
