enum MedicineUnit {
  ml,
  tablets,
  capsules,
  sachets,
  doses,
  drops;

  static MedicineUnit fromValue(String value) {
    return MedicineUnit.values.firstWhere(
      (item) => item.name == value,
      orElse: () => MedicineUnit.ml,
    );
  }

  String get label {
    return switch (this) {
      MedicineUnit.ml => 'ml',
      MedicineUnit.tablets => 'comprimate',
      MedicineUnit.capsules => 'capsule',
      MedicineUnit.sachets => 'plicuri',
      MedicineUnit.doses => 'doze',
      MedicineUnit.drops => 'picaturi',
    };
  }
}

enum MedicineStatus {
  active,
  expired,
  discarded;

  static MedicineStatus fromValue(String value) {
    return MedicineStatus.values.firstWhere(
      (item) => item.name == value,
      orElse: () => MedicineStatus.active,
    );
  }
}

class Medicine {
  const Medicine({
    required this.id,
    required this.name,
    required this.quantity,
    required this.initialQuantity,
    required this.unit,
    required this.shelfLifeDays,
    required this.status,
    required this.createdAt,
    required this.lastModified,
    this.producer,
    this.dosage,
    this.openedAt,
    this.notes,
  });

  final String id;
  final String name;
  final String? producer;
  final double? dosage;
  final double quantity;
  final double initialQuantity;
  final MedicineUnit unit;
  final DateTime? openedAt;
  final int shelfLifeDays;
  final MedicineStatus status;
  final String? notes;
  final DateTime createdAt;
  final DateTime lastModified;

  DateTime? get expiresAt => openedAt?.add(Duration(days: shelfLifeDays));

  int? daysUntilExpiry(DateTime now) {
    final expiry = expiresAt;
    return expiry?.difference(DateTime(now.year, now.month, now.day)).inDays;
  }

  bool isLowStock() {
    if (initialQuantity <= 0) {
      return false;
    }
    return quantity <= initialQuantity * 0.2;
  }

  Medicine copyWith({
    String? id,
    String? name,
    String? producer,
    double? dosage,
    double? quantity,
    double? initialQuantity,
    MedicineUnit? unit,
    DateTime? openedAt,
    int? shelfLifeDays,
    MedicineStatus? status,
    String? notes,
    DateTime? createdAt,
    DateTime? lastModified,
    bool clearProducer = false,
    bool clearDosage = false,
    bool clearOpenedAt = false,
    bool clearNotes = false,
  }) {
    return Medicine(
      id: id ?? this.id,
      name: name ?? this.name,
      producer: clearProducer ? null : producer ?? this.producer,
      dosage: clearDosage ? null : dosage ?? this.dosage,
      quantity: quantity ?? this.quantity,
      initialQuantity: initialQuantity ?? this.initialQuantity,
      unit: unit ?? this.unit,
      openedAt: clearOpenedAt ? null : openedAt ?? this.openedAt,
      shelfLifeDays: shelfLifeDays ?? this.shelfLifeDays,
      status: status ?? this.status,
      notes: clearNotes ? null : notes ?? this.notes,
      createdAt: createdAt ?? this.createdAt,
      lastModified: lastModified ?? this.lastModified,
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'name': name,
      'producer': producer,
      'dosage': dosage,
      'quantity': quantity,
      'initialQuantity': initialQuantity,
      'unit': unit.name,
      'openedAt': openedAt?.toIso8601String(),
      'shelfLifeDays': shelfLifeDays,
      'status': status.name,
      'notes': notes,
      'createdAt': createdAt.toIso8601String(),
      'lastModified': lastModified.toIso8601String(),
    };
  }

  factory Medicine.fromMap(Map<String, dynamic> map) {
    final now = DateTime.now();
    return Medicine(
      id: map['id'] as String,
      name: map['name'] as String? ?? '',
      producer: map['producer'] as String?,
      dosage: (map['dosage'] as num?)?.toDouble(),
      quantity: (map['quantity'] as num?)?.toDouble() ?? 0,
      initialQuantity: (map['initialQuantity'] as num?)?.toDouble() ??
          (map['quantity'] as num?)?.toDouble() ??
          0,
      unit: MedicineUnit.fromValue(map['unit'] as String? ?? ''),
      openedAt: DateTime.tryParse(map['openedAt'] as String? ?? ''),
      shelfLifeDays: map['shelfLifeDays'] as int? ?? 30,
      status: MedicineStatus.fromValue(map['status'] as String? ?? ''),
      notes: map['notes'] as String?,
      createdAt: DateTime.tryParse(map['createdAt'] as String? ?? '') ?? now,
      lastModified:
          DateTime.tryParse(map['lastModified'] as String? ?? '') ?? now,
    );
  }
}
