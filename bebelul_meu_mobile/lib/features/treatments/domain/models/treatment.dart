enum TreatmentStatus {
  active,
  completed,
  paused,
  cancelled,
  healed;

  static TreatmentStatus fromValue(String value) {
    return TreatmentStatus.values.firstWhere(
      (item) => item.name == value,
      orElse: () => TreatmentStatus.active,
    );
  }
}

enum TreatmentFrequency {
  once,
  daily,
  twiceDaily,
  threeTimesDaily,
  fourTimesDaily,
  every6h,
  every8h,
  every12h,
  weekly,
  custom,
  asNeeded;

  static TreatmentFrequency fromValue(String value) {
    return switch (value) {
      'once' => TreatmentFrequency.once,
      'daily' => TreatmentFrequency.daily,
      'twice-daily' => TreatmentFrequency.twiceDaily,
      'three-times-daily' => TreatmentFrequency.threeTimesDaily,
      'four-times-daily' => TreatmentFrequency.fourTimesDaily,
      'every-6h' => TreatmentFrequency.every6h,
      'every-8h' => TreatmentFrequency.every8h,
      'every-12h' => TreatmentFrequency.every12h,
      'weekly' => TreatmentFrequency.weekly,
      'custom' => TreatmentFrequency.custom,
      'as-needed' => TreatmentFrequency.asNeeded,
      _ => TreatmentFrequency.daily,
    };
  }

  String toStorageValue() {
    return switch (this) {
      TreatmentFrequency.once => 'once',
      TreatmentFrequency.daily => 'daily',
      TreatmentFrequency.twiceDaily => 'twice-daily',
      TreatmentFrequency.threeTimesDaily => 'three-times-daily',
      TreatmentFrequency.fourTimesDaily => 'four-times-daily',
      TreatmentFrequency.every6h => 'every-6h',
      TreatmentFrequency.every8h => 'every-8h',
      TreatmentFrequency.every12h => 'every-12h',
      TreatmentFrequency.weekly => 'weekly',
      TreatmentFrequency.custom => 'custom',
      TreatmentFrequency.asNeeded => 'as-needed',
    };
  }
}

class Treatment {
  const Treatment({
    required this.id,
    required this.childId,
    required this.medicineName,
    required this.dosage,
    required this.frequency,
    required this.startDate,
    required this.status,
    required this.createdAt,
    required this.lastModified,
    this.customMinutes,
    this.condition,
    this.endDate,
    this.durationDays,
    this.notes,
    this.medicineUnit,
  });

  final String id;
  final String childId;
  final String medicineName;
  final String dosage;
  final TreatmentFrequency frequency;
  final String startDate;
  final TreatmentStatus status;
  final String createdAt;
  final String lastModified;
  final int? customMinutes;
  final String? condition;
  final String? endDate;
  final int? durationDays;
  final String? notes;
  final String? medicineUnit;

  Treatment copyWith({
    String? id,
    String? childId,
    String? medicineName,
    String? dosage,
    TreatmentFrequency? frequency,
    String? startDate,
    TreatmentStatus? status,
    String? createdAt,
    String? lastModified,
    int? customMinutes,
    String? condition,
    String? endDate,
    int? durationDays,
    String? notes,
    String? medicineUnit,
  }) {
    return Treatment(
      id: id ?? this.id,
      childId: childId ?? this.childId,
      medicineName: medicineName ?? this.medicineName,
      dosage: dosage ?? this.dosage,
      frequency: frequency ?? this.frequency,
      startDate: startDate ?? this.startDate,
      status: status ?? this.status,
      createdAt: createdAt ?? this.createdAt,
      lastModified: lastModified ?? this.lastModified,
      customMinutes: customMinutes ?? this.customMinutes,
      condition: condition ?? this.condition,
      endDate: endDate ?? this.endDate,
      durationDays: durationDays ?? this.durationDays,
      notes: notes ?? this.notes,
      medicineUnit: medicineUnit ?? this.medicineUnit,
    );
  }

  factory Treatment.fromMap(Map<String, dynamic> map) {
    return Treatment(
      id: map['id'] as String,
      childId: map['childId'] as String,
      medicineName: map['medicineName'] as String,
      dosage: map['dosage'] as String,
      frequency: TreatmentFrequency.fromValue(map['frequency'] as String),
      startDate: map['startDate'] as String,
      status: TreatmentStatus.fromValue(map['status'] as String),
      createdAt: map['createdAt'] as String,
      lastModified: map['lastModified'] as String,
      customMinutes: map['customMinutes'] as int?,
      condition: map['condition'] as String?,
      endDate: map['endDate'] as String?,
      durationDays: map['durationDays'] as int?,
      notes: map['notes'] as String?,
      medicineUnit: map['medicineUnit'] as String?,
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'childId': childId,
      'medicineName': medicineName,
      'dosage': dosage,
      'frequency': frequency.toStorageValue(),
      'startDate': startDate,
      'status': status.name,
      'createdAt': createdAt,
      'lastModified': lastModified,
      'customMinutes': customMinutes,
      'condition': condition,
      'endDate': endDate,
      'durationDays': durationDays,
      'notes': notes,
      'medicineUnit': medicineUnit,
    };
  }
}

class TreatmentDose {
  const TreatmentDose({
    required this.id,
    required this.treatmentId,
    required this.childId,
    required this.takenAt,
    required this.dosage,
    required this.skipped,
    required this.createdAt,
    this.notes,
  });

  final String id;
  final String treatmentId;
  final String childId;
  final String takenAt;
  final String dosage;
  final bool skipped;
  final String createdAt;
  final String? notes;

  TreatmentDose copyWith({
    String? id,
    String? treatmentId,
    String? childId,
    String? takenAt,
    String? dosage,
    bool? skipped,
    String? createdAt,
    String? notes,
  }) {
    return TreatmentDose(
      id: id ?? this.id,
      treatmentId: treatmentId ?? this.treatmentId,
      childId: childId ?? this.childId,
      takenAt: takenAt ?? this.takenAt,
      dosage: dosage ?? this.dosage,
      skipped: skipped ?? this.skipped,
      createdAt: createdAt ?? this.createdAt,
      notes: notes ?? this.notes,
    );
  }

  factory TreatmentDose.fromMap(Map<String, dynamic> map) {
    return TreatmentDose(
      id: map['id'] as String,
      treatmentId: map['treatmentId'] as String,
      childId: map['childId'] as String,
      takenAt: map['takenAt'] as String,
      dosage: map['dosage'] as String,
      skipped: map['skipped'] as bool? ?? false,
      createdAt: map['createdAt'] as String,
      notes: map['notes'] as String?,
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'treatmentId': treatmentId,
      'childId': childId,
      'takenAt': takenAt,
      'dosage': dosage,
      'skipped': skipped,
      'createdAt': createdAt,
      'notes': notes,
    };
  }
}
