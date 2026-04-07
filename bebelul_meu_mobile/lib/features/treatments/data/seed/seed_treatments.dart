import 'package:bebelul_meu_mobile/features/treatments/domain/models/treatment.dart';

final seedTreatments = [
  Treatment(
    id: 'treat-matei-ibuprofen',
    childId: 'matei',
    medicineName: 'Ibuprofen',
    dosage: '5 ml',
    frequency: TreatmentFrequency.every8h,
    startDate:
        DateTime.now().subtract(const Duration(hours: 8)).toIso8601String(),
    status: TreatmentStatus.active,
    createdAt:
        DateTime.now().subtract(const Duration(days: 1)).toIso8601String(),
    lastModified: DateTime.now().toIso8601String(),
    condition: 'Febra usoara',
    notes: 'Dupa masa, daca temperatura creste.',
    medicineUnit: 'ml',
  ),
  Treatment(
    id: 'treat-maria-vitd',
    childId: 'maria',
    medicineName: 'Vitamina D',
    dosage: '1 doza',
    frequency: TreatmentFrequency.daily,
    startDate:
        DateTime.now().subtract(const Duration(days: 10)).toIso8601String(),
    status: TreatmentStatus.active,
    createdAt:
        DateTime.now().subtract(const Duration(days: 10)).toIso8601String(),
    lastModified: DateTime.now().toIso8601String(),
    condition: 'Supliment zilnic',
    medicineUnit: 'doze',
  ),
];

final seedTreatmentDoses = [
  TreatmentDose(
    id: 'dose-matei-1',
    treatmentId: 'treat-matei-ibuprofen',
    childId: 'matei',
    takenAt: DateTime.now()
        .subtract(const Duration(hours: 8, minutes: 20))
        .toIso8601String(),
    dosage: '5 ml',
    skipped: false,
    createdAt: DateTime.now()
        .subtract(const Duration(hours: 8, minutes: 20))
        .toIso8601String(),
  ),
  TreatmentDose(
    id: 'dose-maria-1',
    treatmentId: 'treat-maria-vitd',
    childId: 'maria',
    takenAt:
        DateTime.now().subtract(const Duration(hours: 23)).toIso8601String(),
    dosage: '1 doza',
    skipped: false,
    createdAt:
        DateTime.now().subtract(const Duration(hours: 23)).toIso8601String(),
  ),
];
