import 'package:bebelul_meu_mobile/features/formula/domain/models/formula_lot.dart';

final seedFormulaLots = [
  FormulaLot(
    id: 'formula-matei',
    brand: 'Aptamil',
    variant: '1',
    numberOfPackages: 2,
    packageGrams: 800,
    doseMl: 150,
    stockCount: 34,
    avgDailyUsage: 6,
    consumedPortions: 12,
    lastRestockDate: DateTime(2026, 4, 5, 9),
    notes: 'Cutia deschisa in weekend.',
    lastModified: DateTime(2026, 4, 6, 11),
    usedBy: ['matei'],
  ),
  FormulaLot(
    id: 'formula-luca',
    brand: 'Nan Optipro',
    variant: '1',
    numberOfPackages: 1,
    packageGrams: 800,
    doseMl: 120,
    stockCount: 18,
    avgDailyUsage: 7,
    consumedPortions: 20,
    lastRestockDate: DateTime(2026, 4, 4, 18, 30),
    notes: 'Mai trebuie comandata o cutie.',
    lastModified: DateTime(2026, 4, 6, 8, 15),
    usedBy: ['luca'],
  ),
];
