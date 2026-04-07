enum ToothType { incisor, canine, molar }

enum ToothPosition { upper, lower }

enum ToothSide { left, right, center }

class ToothDefinition {
  const ToothDefinition({
    required this.id,
    required this.name,
    required this.number,
    required this.type,
    required this.position,
    required this.side,
    required this.typicalAgeMonths,
  });

  final String id;
  final String name;
  final int number;
  final ToothType type;
  final ToothPosition position;
  final ToothSide side;
  final int typicalAgeMonths;
}

class ChildToothEntry {
  const ChildToothEntry({
    required this.id,
    required this.childId,
    required this.toothId,
    required this.isEmerged,
    required this.createdAt,
    required this.lastModified,
    this.emergedAt,
    this.notes,
  });

  final String id;
  final String childId;
  final String toothId;
  final DateTime? emergedAt;
  final String? notes;
  final bool isEmerged;
  final DateTime createdAt;
  final DateTime lastModified;

  ChildToothEntry copyWith({
    String? id,
    String? childId,
    String? toothId,
    DateTime? emergedAt,
    bool clearEmergedAt = false,
    String? notes,
    bool clearNotes = false,
    bool? isEmerged,
    DateTime? createdAt,
    DateTime? lastModified,
  }) {
    return ChildToothEntry(
      id: id ?? this.id,
      childId: childId ?? this.childId,
      toothId: toothId ?? this.toothId,
      emergedAt: clearEmergedAt ? null : (emergedAt ?? this.emergedAt),
      notes: clearNotes ? null : (notes ?? this.notes),
      isEmerged: isEmerged ?? this.isEmerged,
      createdAt: createdAt ?? this.createdAt,
      lastModified: lastModified ?? this.lastModified,
    );
  }

  factory ChildToothEntry.fromMap(Map<String, dynamic> map) {
    return ChildToothEntry(
      id: map['id'] as String,
      childId: map['childId'] as String,
      toothId: map['toothId'] as String,
      emergedAt: map['emergedAt'] == null
          ? null
          : DateTime.parse(map['emergedAt'] as String),
      notes: map['notes'] as String?,
      isEmerged: map['isEmerged'] as bool? ?? false,
      createdAt: DateTime.parse(map['createdAt'] as String),
      lastModified: DateTime.parse(map['lastModified'] as String),
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'childId': childId,
      'toothId': toothId,
      'emergedAt': emergedAt?.toIso8601String(),
      'notes': notes,
      'isEmerged': isEmerged,
      'createdAt': createdAt.toIso8601String(),
      'lastModified': lastModified.toIso8601String(),
    };
  }
}

const primaryTeeth = [
  ToothDefinition(
      id: 't1',
      name: 'Incisiv central superior dreapta',
      number: 1,
      type: ToothType.incisor,
      position: ToothPosition.upper,
      side: ToothSide.right,
      typicalAgeMonths: 10),
  ToothDefinition(
      id: 't2',
      name: 'Incisiv central superior stanga',
      number: 2,
      type: ToothType.incisor,
      position: ToothPosition.upper,
      side: ToothSide.left,
      typicalAgeMonths: 10),
  ToothDefinition(
      id: 't3',
      name: 'Incisiv lateral superior dreapta',
      number: 3,
      type: ToothType.incisor,
      position: ToothPosition.upper,
      side: ToothSide.right,
      typicalAgeMonths: 11),
  ToothDefinition(
      id: 't4',
      name: 'Incisiv lateral superior stanga',
      number: 4,
      type: ToothType.incisor,
      position: ToothPosition.upper,
      side: ToothSide.left,
      typicalAgeMonths: 11),
  ToothDefinition(
      id: 't5',
      name: 'Canin superior dreapta',
      number: 5,
      type: ToothType.canine,
      position: ToothPosition.upper,
      side: ToothSide.right,
      typicalAgeMonths: 19),
  ToothDefinition(
      id: 't6',
      name: 'Canin superior stanga',
      number: 6,
      type: ToothType.canine,
      position: ToothPosition.upper,
      side: ToothSide.left,
      typicalAgeMonths: 19),
  ToothDefinition(
      id: 't7',
      name: 'Molar superior dreapta',
      number: 7,
      type: ToothType.molar,
      position: ToothPosition.upper,
      side: ToothSide.right,
      typicalAgeMonths: 16),
  ToothDefinition(
      id: 't8',
      name: 'Molar superior stanga',
      number: 8,
      type: ToothType.molar,
      position: ToothPosition.upper,
      side: ToothSide.left,
      typicalAgeMonths: 16),
  ToothDefinition(
      id: 't9',
      name: 'Al doilea molar superior dreapta',
      number: 9,
      type: ToothType.molar,
      position: ToothPosition.upper,
      side: ToothSide.right,
      typicalAgeMonths: 29),
  ToothDefinition(
      id: 't10',
      name: 'Al doilea molar superior stanga',
      number: 10,
      type: ToothType.molar,
      position: ToothPosition.upper,
      side: ToothSide.left,
      typicalAgeMonths: 29),
  ToothDefinition(
      id: 't11',
      name: 'Incisiv central inferior dreapta',
      number: 11,
      type: ToothType.incisor,
      position: ToothPosition.lower,
      side: ToothSide.right,
      typicalAgeMonths: 8),
  ToothDefinition(
      id: 't12',
      name: 'Incisiv central inferior stanga',
      number: 12,
      type: ToothType.incisor,
      position: ToothPosition.lower,
      side: ToothSide.left,
      typicalAgeMonths: 8),
  ToothDefinition(
      id: 't13',
      name: 'Incisiv lateral inferior dreapta',
      number: 13,
      type: ToothType.incisor,
      position: ToothPosition.lower,
      side: ToothSide.right,
      typicalAgeMonths: 13),
  ToothDefinition(
      id: 't14',
      name: 'Incisiv lateral inferior stanga',
      number: 14,
      type: ToothType.incisor,
      position: ToothPosition.lower,
      side: ToothSide.left,
      typicalAgeMonths: 13),
  ToothDefinition(
      id: 't15',
      name: 'Canin inferior dreapta',
      number: 15,
      type: ToothType.canine,
      position: ToothPosition.lower,
      side: ToothSide.right,
      typicalAgeMonths: 20),
  ToothDefinition(
      id: 't16',
      name: 'Canin inferior stanga',
      number: 16,
      type: ToothType.canine,
      position: ToothPosition.lower,
      side: ToothSide.left,
      typicalAgeMonths: 20),
  ToothDefinition(
      id: 't17',
      name: 'Molar inferior dreapta',
      number: 17,
      type: ToothType.molar,
      position: ToothPosition.lower,
      side: ToothSide.right,
      typicalAgeMonths: 16),
  ToothDefinition(
      id: 't18',
      name: 'Molar inferior stanga',
      number: 18,
      type: ToothType.molar,
      position: ToothPosition.lower,
      side: ToothSide.left,
      typicalAgeMonths: 16),
  ToothDefinition(
      id: 't19',
      name: 'Al doilea molar inferior dreapta',
      number: 19,
      type: ToothType.molar,
      position: ToothPosition.lower,
      side: ToothSide.right,
      typicalAgeMonths: 27),
  ToothDefinition(
      id: 't20',
      name: 'Al doilea molar inferior stanga',
      number: 20,
      type: ToothType.molar,
      position: ToothPosition.lower,
      side: ToothSide.left,
      typicalAgeMonths: 27),
];
