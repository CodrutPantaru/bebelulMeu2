import 'package:bebelul_meu_mobile/features/children/domain/models/child.dart';

final seedChildren = [
  Child(
    id: 'matei',
    name: 'Matei',
    birthDate: DateTime(2025, 8, 12),
    sex: ChildSex.male,
    country: ChildCountryCode.ro,
    createdAt: DateTime(2025, 8, 12, 9),
    lastModified: DateTime(2026, 4, 6, 10, 30),
  ),
  Child(
    id: 'maria',
    name: 'Maria',
    birthDate: DateTime(2025, 4, 2),
    sex: ChildSex.female,
    country: ChildCountryCode.ro,
    createdAt: DateTime(2025, 4, 2, 8, 45),
    lastModified: DateTime(2026, 4, 5, 19, 10),
  ),
  Child(
    id: 'luca',
    name: 'Luca',
    birthDate: DateTime(2026, 1, 10),
    sex: ChildSex.male,
    country: ChildCountryCode.ro,
    createdAt: DateTime(2026, 1, 10, 11, 15),
    lastModified: DateTime(2026, 4, 4, 14, 0),
  ),
];
