enum ChildSex {
  male,
  female;

  static ChildSex fromValue(String value) {
    return ChildSex.values.firstWhere(
      (item) => item.name == value,
      orElse: () => ChildSex.male,
    );
  }
}

enum ChildCountryCode {
  ro,
  en,
  it,
  fr,
  es,
  de,
  nl,
  pl,
  pt;

  static ChildCountryCode? fromNullable(String? value) {
    if (value == null || value.isEmpty) {
      return null;
    }

    for (final item in ChildCountryCode.values) {
      if (item.name == value) {
        return item;
      }
    }

    return null;
  }
}

class Child {
  const Child({
    required this.id,
    required this.name,
    required this.birthDate,
    required this.sex,
    required this.createdAt,
    required this.lastModified,
    this.country,
  });

  final String id;
  final String name;
  final DateTime birthDate;
  final ChildSex sex;
  final ChildCountryCode? country;
  final DateTime createdAt;
  final DateTime lastModified;

  Child copyWith({
    String? id,
    String? name,
    DateTime? birthDate,
    ChildSex? sex,
    ChildCountryCode? country,
    DateTime? createdAt,
    DateTime? lastModified,
  }) {
    return Child(
      id: id ?? this.id,
      name: name ?? this.name,
      birthDate: birthDate ?? this.birthDate,
      sex: sex ?? this.sex,
      country: country ?? this.country,
      createdAt: createdAt ?? this.createdAt,
      lastModified: lastModified ?? this.lastModified,
    );
  }

  factory Child.fromMap(Map<String, dynamic> map) {
    return Child(
      id: map['id'] as String,
      name: map['name'] as String,
      birthDate: DateTime.parse(map['birthDate'] as String),
      sex: ChildSex.fromValue(map['sex'] as String),
      country: ChildCountryCode.fromNullable(map['country'] as String?),
      createdAt: DateTime.parse(map['createdAt'] as String),
      lastModified: DateTime.parse(map['lastModified'] as String),
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'name': name,
      'birthDate': birthDate.toIso8601String(),
      'sex': sex.name,
      'country': country?.name,
      'createdAt': createdAt.toIso8601String(),
      'lastModified': lastModified.toIso8601String(),
    };
  }
}
