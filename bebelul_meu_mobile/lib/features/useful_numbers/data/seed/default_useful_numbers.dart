import 'package:bebelul_meu_mobile/features/useful_numbers/domain/models/useful_number.dart';

const defaultUsefulNumbers = <UsefulNumber>[
  UsefulNumber(
    id: 'default-112',
    title: 'Urgente Medicale',
    number: '112',
    category: UsefulNumberCategory.emergency,
    accent: UsefulNumberAccent.red,
    isCustom: false,
  ),
  UsefulNumber(
    id: 'default-intoxicatii',
    title: 'Intoxicatii / Otraviri',
    number: '021-9421',
    category: UsefulNumberCategory.emergency,
    accent: UsefulNumberAccent.purple,
    isCustom: false,
  ),
  UsefulNumber(
    id: 'default-sanatate',
    title: 'Linie Verde Sanatate',
    number: '0800-800-100',
    category: UsefulNumberCategory.medical,
    accent: UsefulNumberAccent.blue,
    isCustom: false,
  ),
  UsefulNumber(
    id: 'default-peditel',
    title: 'Peditel',
    number: '1791',
    category: UsefulNumberCategory.support,
    accent: UsefulNumberAccent.green,
    isCustom: false,
  ),
  UsefulNumber(
    id: 'default-alaptare',
    title: 'Linia Alaptare',
    number: '0725278277',
    category: UsefulNumberCategory.support,
    accent: UsefulNumberAccent.pink,
    isCustom: false,
  ),
];
