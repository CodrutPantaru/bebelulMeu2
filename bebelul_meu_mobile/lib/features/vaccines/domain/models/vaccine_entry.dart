enum VaccineAdministration {
  injection,
  oral;

  static VaccineAdministration fromValue(String value) {
    return VaccineAdministration.values.firstWhere(
      (item) => item.name == value,
      orElse: () => VaccineAdministration.injection,
    );
  }
}

enum VaccineLocation {
  familyDoctor,
  privateClinic,
  hospital,
  pediatricsOffice;

  static VaccineLocation fromValue(String value) {
    return VaccineLocation.values.firstWhere(
      (item) => item.name == value,
      orElse: () => VaccineLocation.familyDoctor,
    );
  }
}

class VaccineEntry {
  const VaccineEntry({
    required this.id,
    required this.childId,
    required this.name,
    required this.ageInMonths,
    required this.diseases,
    required this.administration,
    required this.sideEffects,
    required this.location,
    required this.painLevel,
    required this.dueDate,
    required this.createdAt,
    required this.lastModified,
    this.isOptional = false,
    this.completedAt,
    this.notes,
  });

  final String id;
  final String childId;
  final String name;
  final int ageInMonths;
  final String diseases;
  final VaccineAdministration administration;
  final List<String> sideEffects;
  final VaccineLocation location;
  final int painLevel;
  final DateTime dueDate;
  final String createdAt;
  final String lastModified;
  final bool isOptional;
  final DateTime? completedAt;
  final String? notes;

  bool get isDone => completedAt != null;

  VaccineEntry copyWith({
    String? id,
    String? childId,
    String? name,
    int? ageInMonths,
    String? diseases,
    VaccineAdministration? administration,
    List<String>? sideEffects,
    VaccineLocation? location,
    int? painLevel,
    DateTime? dueDate,
    String? createdAt,
    String? lastModified,
    bool? isOptional,
    DateTime? completedAt,
    bool clearCompletedAt = false,
    String? notes,
    bool clearNotes = false,
  }) {
    return VaccineEntry(
      id: id ?? this.id,
      childId: childId ?? this.childId,
      name: name ?? this.name,
      ageInMonths: ageInMonths ?? this.ageInMonths,
      diseases: diseases ?? this.diseases,
      administration: administration ?? this.administration,
      sideEffects: sideEffects ?? this.sideEffects,
      location: location ?? this.location,
      painLevel: painLevel ?? this.painLevel,
      dueDate: dueDate ?? this.dueDate,
      createdAt: createdAt ?? this.createdAt,
      lastModified: lastModified ?? this.lastModified,
      isOptional: isOptional ?? this.isOptional,
      completedAt: clearCompletedAt ? null : (completedAt ?? this.completedAt),
      notes: clearNotes ? null : (notes ?? this.notes),
    );
  }

  factory VaccineEntry.fromMap(Map<String, dynamic> map) {
    final rawSideEffects = (map['sideEffects'] as List<dynamic>? ?? const [])
        .map((item) => item.toString())
        .toList(growable: false);

    return VaccineEntry(
      id: map['id'] as String,
      childId: map['childId'] as String,
      name: map['name'] as String,
      ageInMonths: (map['ageInMonths'] as num?)?.toInt() ?? 0,
      diseases: map['diseases'] as String? ?? '',
      administration: VaccineAdministration.fromValue(
        map['administration'] as String? ?? 'injection',
      ),
      sideEffects: rawSideEffects,
      location: VaccineLocation.fromValue(
        map['location'] as String? ?? 'familyDoctor',
      ),
      painLevel: (map['painLevel'] as num?)?.toInt() ?? 3,
      dueDate: DateTime.parse(map['dueDate'] as String),
      createdAt: map['createdAt'] as String,
      lastModified: map['lastModified'] as String,
      isOptional: map['isOptional'] as bool? ?? false,
      completedAt: map['completedAt'] == null
          ? null
          : DateTime.parse(map['completedAt'] as String),
      notes: map['notes'] as String?,
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'childId': childId,
      'name': name,
      'ageInMonths': ageInMonths,
      'diseases': diseases,
      'administration': administration.name,
      'sideEffects': sideEffects,
      'location': location.name,
      'painLevel': painLevel,
      'dueDate': dueDate.toIso8601String(),
      'createdAt': createdAt,
      'lastModified': lastModified,
      'isOptional': isOptional,
      'completedAt': completedAt?.toIso8601String(),
      'notes': notes,
    };
  }
}
