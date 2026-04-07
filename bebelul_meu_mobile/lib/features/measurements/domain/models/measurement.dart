enum MeasurementType {
  height,
  weight,
  headCircumference;

  static MeasurementType fromValue(String value) {
    return MeasurementType.values.firstWhere(
      (item) => item.name == value,
      orElse: () => MeasurementType.weight,
    );
  }
}

enum MeasurementInterpretation {
  severelyLow,
  low,
  normal,
  high,
  severelyHigh;

  static MeasurementInterpretation? fromNullable(String? value) {
    if (value == null || value.isEmpty) {
      return null;
    }

    return switch (value) {
      'severely-low' => MeasurementInterpretation.severelyLow,
      'low' => MeasurementInterpretation.low,
      'normal' => MeasurementInterpretation.normal,
      'high' => MeasurementInterpretation.high,
      'severely-high' => MeasurementInterpretation.severelyHigh,
      _ => null,
    };
  }

  String toStorageValue() {
    return switch (this) {
      MeasurementInterpretation.severelyLow => 'severely-low',
      MeasurementInterpretation.low => 'low',
      MeasurementInterpretation.normal => 'normal',
      MeasurementInterpretation.high => 'high',
      MeasurementInterpretation.severelyHigh => 'severely-high',
    };
  }
}

class Measurement {
  const Measurement({
    required this.id,
    required this.childId,
    required this.type,
    required this.value,
    required this.date,
    required this.ageInMonths,
    this.notes,
    this.percentile,
    this.zScore,
    this.interpretation,
  });

  final String id;
  final String childId;
  final MeasurementType type;
  final double value;
  final DateTime date;
  final String? notes;
  final double? percentile;
  final double? zScore;
  final MeasurementInterpretation? interpretation;
  final int ageInMonths;

  Measurement copyWith({
    String? id,
    String? childId,
    MeasurementType? type,
    double? value,
    DateTime? date,
    String? notes,
    double? percentile,
    double? zScore,
    MeasurementInterpretation? interpretation,
    int? ageInMonths,
  }) {
    return Measurement(
      id: id ?? this.id,
      childId: childId ?? this.childId,
      type: type ?? this.type,
      value: value ?? this.value,
      date: date ?? this.date,
      notes: notes ?? this.notes,
      percentile: percentile ?? this.percentile,
      zScore: zScore ?? this.zScore,
      interpretation: interpretation ?? this.interpretation,
      ageInMonths: ageInMonths ?? this.ageInMonths,
    );
  }

  factory Measurement.fromMap(Map<String, dynamic> map) {
    return Measurement(
      id: map['id'] as String,
      childId: map['childId'] as String,
      type: MeasurementType.fromValue(map['type'] as String),
      value: (map['value'] as num).toDouble(),
      date: map['date'] is String
          ? DateTime.parse(map['date'] as String)
          : map['date'] as DateTime,
      notes: map['notes'] as String?,
      percentile: (map['percentile'] as num?)?.toDouble(),
      zScore: (map['zScore'] as num?)?.toDouble(),
      interpretation: MeasurementInterpretation.fromNullable(
        map['interpretation'] as String?,
      ),
      ageInMonths: map['ageInMonths'] as int,
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'childId': childId,
      'type': type.name,
      'value': value,
      'date': date.toIso8601String(),
      'notes': notes,
      'percentile': percentile,
      'zScore': zScore,
      'interpretation': interpretation?.toStorageValue(),
      'ageInMonths': ageInMonths,
    };
  }
}
