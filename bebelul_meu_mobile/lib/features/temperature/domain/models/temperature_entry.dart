enum TemperatureUnit {
  celsius,
  fahrenheit,
  kelvin;

  static TemperatureUnit fromValue(String value) {
    return TemperatureUnit.values.firstWhere(
      (item) => item.name == value,
      orElse: () => TemperatureUnit.celsius,
    );
  }
}

class TemperatureEntry {
  const TemperatureEntry({
    required this.id,
    required this.childId,
    required this.valueCelsius,
    required this.occurredAt,
    this.originalUnit = TemperatureUnit.celsius,
    this.notes,
  });

  final String id;
  final String childId;
  final double valueCelsius;
  final DateTime occurredAt;
  final TemperatureUnit originalUnit;
  final String? notes;

  TemperatureEntry copyWith({
    String? id,
    String? childId,
    double? valueCelsius,
    DateTime? occurredAt,
    TemperatureUnit? originalUnit,
    String? notes,
  }) {
    return TemperatureEntry(
      id: id ?? this.id,
      childId: childId ?? this.childId,
      valueCelsius: valueCelsius ?? this.valueCelsius,
      occurredAt: occurredAt ?? this.occurredAt,
      originalUnit: originalUnit ?? this.originalUnit,
      notes: notes ?? this.notes,
    );
  }

  factory TemperatureEntry.fromMap(Map<String, dynamic> map) {
    return TemperatureEntry(
      id: map['id'] as String,
      childId: map['childId'] as String,
      valueCelsius: (map['valueCelsius'] as num).toDouble(),
      occurredAt: DateTime.parse(map['occurredAt'] as String),
      originalUnit: TemperatureUnit.fromValue(
        (map['originalUnit'] as String?) ?? TemperatureUnit.celsius.name,
      ),
      notes: map['notes'] as String?,
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'childId': childId,
      'valueCelsius': valueCelsius,
      'occurredAt': occurredAt.toIso8601String(),
      'originalUnit': originalUnit.name,
      'notes': notes,
    };
  }
}
