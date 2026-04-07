import 'package:bebelul_meu_mobile/features/vaccines/domain/models/vaccine_entry.dart';

class VaccineSeedTemplate {
  const VaccineSeedTemplate({
    required this.id,
    required this.name,
    required this.ageInMonths,
    required this.diseases,
    required this.administration,
    required this.sideEffects,
    required this.location,
    required this.painLevel,
    this.isOptional = false,
  });

  final String id;
  final String name;
  final int ageInMonths;
  final String diseases;
  final VaccineAdministration administration;
  final List<String> sideEffects;
  final VaccineLocation location;
  final int painLevel;
  final bool isOptional;
}

const vaccineSeedTemplates = [
  VaccineSeedTemplate(
    id: 'hep-b-birth',
    name: 'Hep B',
    ageInMonths: 0,
    diseases: 'Hepatita B',
    administration: VaccineAdministration.injection,
    sideEffects: ['roseata locala', 'agitatie usoara'],
    location: VaccineLocation.hospital,
    painLevel: 3,
  ),
  VaccineSeedTemplate(
    id: 'bcg',
    name: 'BCG',
    ageInMonths: 0,
    diseases: 'Tuberculoza',
    administration: VaccineAdministration.injection,
    sideEffects: ['sensibilitate locala'],
    location: VaccineLocation.hospital,
    painLevel: 4,
  ),
  VaccineSeedTemplate(
    id: 'hexa-2m',
    name: 'Hexavalent',
    ageInMonths: 2,
    diseases: 'Difterie, tetanos, pertussis, polio, Hib, Hep B',
    administration: VaccineAdministration.injection,
    sideEffects: ['febra usoara', 'somnolenta'],
    location: VaccineLocation.familyDoctor,
    painLevel: 4,
  ),
  VaccineSeedTemplate(
    id: 'pneumo-2m',
    name: 'Pneumococic',
    ageInMonths: 2,
    diseases: 'Pneumococ',
    administration: VaccineAdministration.injection,
    sideEffects: ['roseata locala', 'iritabilitate'],
    location: VaccineLocation.familyDoctor,
    painLevel: 4,
  ),
  VaccineSeedTemplate(
    id: 'rota-2m',
    name: 'Rotavirus',
    ageInMonths: 2,
    diseases: 'Rotavirus',
    administration: VaccineAdministration.oral,
    sideEffects: ['scaune mai moi'],
    location: VaccineLocation.familyDoctor,
    painLevel: 1,
  ),
  VaccineSeedTemplate(
    id: 'hexa-4m',
    name: 'Hexavalent rapel',
    ageInMonths: 4,
    diseases: 'Rapel DTPa, polio, Hib, Hep B',
    administration: VaccineAdministration.injection,
    sideEffects: ['febra usoara'],
    location: VaccineLocation.familyDoctor,
    painLevel: 4,
  ),
  VaccineSeedTemplate(
    id: 'pneumo-4m',
    name: 'Pneumococic rapel',
    ageInMonths: 4,
    diseases: 'Pneumococ',
    administration: VaccineAdministration.injection,
    sideEffects: ['disconfort local'],
    location: VaccineLocation.familyDoctor,
    painLevel: 4,
  ),
  VaccineSeedTemplate(
    id: 'mmr-12m',
    name: 'ROR',
    ageInMonths: 12,
    diseases: 'Rujeola, oreion, rubeola',
    administration: VaccineAdministration.injection,
    sideEffects: ['febra la 7-10 zile'],
    location: VaccineLocation.familyDoctor,
    painLevel: 3,
  ),
  VaccineSeedTemplate(
    id: 'varicela',
    name: 'Varicela',
    ageInMonths: 12,
    diseases: 'Varicela',
    administration: VaccineAdministration.injection,
    sideEffects: ['sensibilitate locala'],
    location: VaccineLocation.privateClinic,
    painLevel: 3,
    isOptional: true,
  ),
  VaccineSeedTemplate(
    id: 'meningo',
    name: 'Meningococ',
    ageInMonths: 13,
    diseases: 'Meningococ',
    administration: VaccineAdministration.injection,
    sideEffects: ['febra usoara'],
    location: VaccineLocation.privateClinic,
    painLevel: 3,
    isOptional: true,
  ),
];
