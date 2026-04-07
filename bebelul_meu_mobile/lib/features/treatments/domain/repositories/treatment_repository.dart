import 'package:bebelul_meu_mobile/features/treatments/domain/models/treatment.dart';

abstract class TreatmentRepository {
  Future<List<Treatment>> getTreatments();
  Future<void> saveTreatments(List<Treatment> treatments);

  Future<List<TreatmentDose>> getDoses();
  Future<void> saveDoses(List<TreatmentDose> doses);
}
