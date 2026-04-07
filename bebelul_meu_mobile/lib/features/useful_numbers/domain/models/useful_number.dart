enum UsefulNumberCategory {
  medical,
  emergency,
  support,
  other,
}

enum UsefulNumberAccent {
  red,
  purple,
  blue,
  amber,
  green,
  pink,
}

class UsefulNumber {
  const UsefulNumber({
    required this.id,
    required this.title,
    required this.number,
    required this.category,
    required this.accent,
    required this.isCustom,
    this.createdAt,
  });

  final String id;
  final String title;
  final String number;
  final UsefulNumberCategory category;
  final UsefulNumberAccent accent;
  final bool isCustom;
  final DateTime? createdAt;

  UsefulNumber copyWith({
    String? id,
    String? title,
    String? number,
    UsefulNumberCategory? category,
    UsefulNumberAccent? accent,
    bool? isCustom,
    DateTime? createdAt,
    bool clearCreatedAt = false,
  }) {
    return UsefulNumber(
      id: id ?? this.id,
      title: title ?? this.title,
      number: number ?? this.number,
      category: category ?? this.category,
      accent: accent ?? this.accent,
      isCustom: isCustom ?? this.isCustom,
      createdAt: clearCreatedAt ? null : createdAt ?? this.createdAt,
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'title': title,
      'number': number,
      'category': category.name,
      'accent': accent.name,
      'isCustom': isCustom,
      'createdAt': createdAt?.toIso8601String(),
    };
  }

  factory UsefulNumber.fromMap(Map<String, dynamic> map) {
    return UsefulNumber(
      id: map['id'] as String,
      title: map['title'] as String,
      number: map['number'] as String,
      category: UsefulNumberCategory.values.byName(
        map['category'] as String? ?? UsefulNumberCategory.other.name,
      ),
      accent: UsefulNumberAccent.values.byName(
        map['accent'] as String? ?? UsefulNumberAccent.blue.name,
      ),
      isCustom: map['isCustom'] as bool? ?? false,
      createdAt: map['createdAt'] == null
          ? null
          : DateTime.tryParse(map['createdAt'] as String),
    );
  }
}
