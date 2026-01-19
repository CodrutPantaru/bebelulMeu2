export interface UsefulNumber {
  id: string;
  title: string;
  number: string;
  category: 'medical' | 'emergency' | 'support' | 'other';
  colorClass: 'red' | 'purple' | 'blue' | 'amber' | 'green' | 'pink';
  isCustom: boolean;
  createdAt?: string;
}

// Romanian emergency numbers
export const DEFAULT_USEFUL_NUMBERS_RO: UsefulNumber[] = [
  {
    id: '1',
    title: 'Urgențe Medicale',
    number: '112',
    category: 'emergency',
    colorClass: 'red',
    isCustom: false
  },
  {
    id: '2',
    title: 'Intoxicații / Otrăviri',
    number: '021-9421',
    category: 'emergency',
    colorClass: 'purple',
    isCustom: false
  },
  {
    id: '3',
    title: 'Linie Verde Sănătate',
    number: '0800-800-100',
    category: 'medical',
    colorClass: 'blue',
    isCustom: false
  },
  {
    id: '4',
    title: 'Terapie Comportamentală',
    number: '021-3167450',
    category: 'support',
    colorClass: 'amber',
    isCustom: false
  },
  {
    id: '5',
    title: 'Peditel',
    number: '1791',
    category: 'support',
    colorClass: 'green',
    isCustom: false
  },
  {
    id: '6',
    title: 'ALOPEdi',
    number: '0364917',
    category: 'medical',
    colorClass: 'blue',
    isCustom: false
  },
  {
    id: '7',
    title: 'TOXAPEL',
    number: '0212106183 / 0212106282',
    category: 'emergency',
    colorClass: 'red',
    isCustom: false
  },
  {
    id: '8',
    title: 'Linia Alaptare',
    number: '0725278277',
    category: 'support',
    colorClass: 'pink',
    isCustom: false
  },
  {
    id: '9',
    title: 'Deprehub',
    number: '0374456420',
    category: 'support',
    colorClass: 'amber',
    isCustom: false
  }
];

// UK/US emergency numbers
export const DEFAULT_USEFUL_NUMBERS_EN: UsefulNumber[] = [
  {
    id: '1',
    title: 'Emergency Services (UK)',
    number: '999',
    category: 'emergency',
    colorClass: 'red',
    isCustom: false
  },
  {
    id: '2',
    title: 'Emergency Services (US)',
    number: '911',
    category: 'emergency',
    colorClass: 'red',
    isCustom: false
  },
  {
    id: '3',
    title: 'NHS 111 (UK)',
    number: '111',
    category: 'medical',
    colorClass: 'blue',
    isCustom: false
  },
  {
    id: '4',
    title: 'Poison Control (US)',
    number: '1-800-222-1222',
    category: 'emergency',
    colorClass: 'purple',
    isCustom: false
  },
  {
    id: '5',
    title: 'National Breastfeeding Helpline (UK)',
    number: '0300 100 0212',
    category: 'support',
    colorClass: 'pink',
    isCustom: false
  },
  {
    id: '6',
    title: 'La Leche League (US)',
    number: '1-877-452-5324',
    category: 'support',
    colorClass: 'pink',
    isCustom: false
  },
  {
    id: '7',
    title: 'Family Lives (UK)',
    number: '0808 800 2222',
    category: 'support',
    colorClass: 'green',
    isCustom: false
  },
  {
    id: '8',
    title: 'Childhelp (US)',
    number: '1-800-422-4453',
    category: 'support',
    colorClass: 'green',
    isCustom: false
  }
];

// Italian emergency numbers
export const DEFAULT_USEFUL_NUMBERS_IT: UsefulNumber[] = [
  {
    id: '1',
    title: 'Emergenza Sanitaria',
    number: '112',
    category: 'emergency',
    colorClass: 'red',
    isCustom: false
  },
  {
    id: '2',
    title: 'Ambulanza',
    number: '118',
    category: 'emergency',
    colorClass: 'red',
    isCustom: false
  },
  {
    id: '3',
    title: 'Centro Antiveleni Milano',
    number: '02 66101029',
    category: 'emergency',
    colorClass: 'purple',
    isCustom: false
  },
  {
    id: '4',
    title: 'Centro Antiveleni Roma',
    number: '06 3054343',
    category: 'emergency',
    colorClass: 'purple',
    isCustom: false
  },
  {
    id: '5',
    title: 'Telefono Azzurro',
    number: '19696',
    category: 'support',
    colorClass: 'blue',
    isCustom: false
  },
  {
    id: '6',
    title: 'La Leche League Italia',
    number: '02 45487477',
    category: 'support',
    colorClass: 'pink',
    isCustom: false
  },
  {
    id: '7',
    title: 'Guardia Medica',
    number: '116117',
    category: 'medical',
    colorClass: 'blue',
    isCustom: false
  },
  {
    id: '8',
    title: 'Aiuto Infanzia',
    number: '114',
    category: 'support',
    colorClass: 'green',
    isCustom: false
  }
];

// French emergency numbers
export const DEFAULT_USEFUL_NUMBERS_FR: UsefulNumber[] = [
  {
    id: '1',
    title: 'Urgences Médicales',
    number: '15',
    category: 'emergency',
    colorClass: 'red',
    isCustom: false
  },
  {
    id: '2',
    title: 'Urgences Européennes',
    number: '112',
    category: 'emergency',
    colorClass: 'red',
    isCustom: false
  },
  {
    id: '3',
    title: 'Centre Antipoison Paris',
    number: '01 40 05 48 48',
    category: 'emergency',
    colorClass: 'purple',
    isCustom: false
  },
  {
    id: '4',
    title: 'SOS Médecins',
    number: '36 24',
    category: 'medical',
    colorClass: 'blue',
    isCustom: false
  },
  {
    id: '5',
    title: 'La Leche League France',
    number: '01 39 58 45 84',
    category: 'support',
    colorClass: 'pink',
    isCustom: false
  },
  {
    id: '6',
    title: 'Allô Parents Bébé',
    number: '0800 00 34 56',
    category: 'support',
    colorClass: 'green',
    isCustom: false
  },
  {
    id: '7',
    title: 'Enfance en Danger',
    number: '119',
    category: 'support',
    colorClass: 'amber',
    isCustom: false
  }
];

// Spanish emergency numbers
export const DEFAULT_USEFUL_NUMBERS_ES: UsefulNumber[] = [
  {
    id: '1',
    title: 'Emergencias',
    number: '112',
    category: 'emergency',
    colorClass: 'red',
    isCustom: false
  },
  {
    id: '2',
    title: 'Urgencias Sanitarias',
    number: '061',
    category: 'emergency',
    colorClass: 'red',
    isCustom: false
  },
  {
    id: '3',
    title: 'Instituto Nacional de Toxicología',
    number: '91 562 04 20',
    category: 'emergency',
    colorClass: 'purple',
    isCustom: false
  },
  {
    id: '4',
    title: 'Servicio de Intoxicaciones',
    number: '915 620 420',
    category: 'emergency',
    colorClass: 'purple',
    isCustom: false
  },
  {
    id: '5',
    title: 'La Liga de la Leche',
    number: '639 104 978',
    category: 'support',
    colorClass: 'pink',
    isCustom: false
  },
  {
    id: '6',
    title: 'Teléfono ANAR de Ayuda',
    number: '900 20 20 10',
    category: 'support',
    colorClass: 'green',
    isCustom: false
  },
  {
    id: '7',
    title: 'Salud Responde',
    number: '902 505 060',
    category: 'medical',
    colorClass: 'blue',
    isCustom: false
  }
];

// German emergency numbers
export const DEFAULT_USEFUL_NUMBERS_DE: UsefulNumber[] = [
  {
    id: '1',
    title: 'Notruf',
    number: '112',
    category: 'emergency',
    colorClass: 'red',
    isCustom: false
  },
  {
    id: '2',
    title: 'Ärztlicher Bereitschaftsdienst',
    number: '116 117',
    category: 'medical',
    colorClass: 'blue',
    isCustom: false
  },
  {
    id: '3',
    title: 'Giftnotruf Berlin',
    number: '030 19240',
    category: 'emergency',
    colorClass: 'purple',
    isCustom: false
  },
  {
    id: '4',
    title: 'Giftnotruf München',
    number: '089 19240',
    category: 'emergency',
    colorClass: 'purple',
    isCustom: false
  },
  {
    id: '5',
    title: 'La Leche League Deutschland',
    number: '0800 4468667',
    category: 'support',
    colorClass: 'pink',
    isCustom: false
  },
  {
    id: '6',
    title: 'Elterntelefon',
    number: '0800 111 0 550',
    category: 'support',
    colorClass: 'green',
    isCustom: false
  },
  {
    id: '7',
    title: 'Kinder- und Jugendtelefon',
    number: '116 111',
    category: 'support',
    colorClass: 'amber',
    isCustom: false
  }
];

// Dutch emergency numbers
export const DEFAULT_USEFUL_NUMBERS_NL: UsefulNumber[] = [
  {
    id: '1',
    title: 'Alarmnummer',
    number: '112',
    category: 'emergency',
    colorClass: 'red',
    isCustom: false
  },
  {
    id: '2',
    title: 'Huisartsenpost',
    number: '088 00 30 600',
    category: 'medical',
    colorClass: 'blue',
    isCustom: false
  },
  {
    id: '3',
    title: 'Nationaal Vergiftigingen Informatie Centrum',
    number: '030 274 88 88',
    category: 'emergency',
    colorClass: 'purple',
    isCustom: false
  },
  {
    id: '4',
    title: 'Borstvoedingslijn',
    number: '030 244 02 44',
    category: 'support',
    colorClass: 'pink',
    isCustom: false
  },
  {
    id: '5',
    title: 'Kindertelefoon',
    number: '0800 0432',
    category: 'support',
    colorClass: 'green',
    isCustom: false
  },
  {
    id: '6',
    title: 'Veilig Thuis',
    number: '0800 2000',
    category: 'support',
    colorClass: 'amber',
    isCustom: false
  }
];

// Polish emergency numbers
export const DEFAULT_USEFUL_NUMBERS_PL: UsefulNumber[] = [
  {
    id: '1',
    title: 'Numer Alarmowy',
    number: '112',
    category: 'emergency',
    colorClass: 'red',
    isCustom: false
  },
  {
    id: '2',
    title: 'Pogotowie Ratunkowe',
    number: '999',
    category: 'emergency',
    colorClass: 'red',
    isCustom: false
  },
  {
    id: '3',
    title: 'Centrum Informacji o Zatruciach',
    number: '22 619 66 54',
    category: 'emergency',
    colorClass: 'purple',
    isCustom: false
  },
  {
    id: '4',
    title: 'La Leche League Polska',
    number: '22 644 21 48',
    category: 'support',
    colorClass: 'pink',
    isCustom: false
  },
  {
    id: '5',
    title: 'Telefon Zaufania dla Dzieci i Młodzieży',
    number: '116 111',
    category: 'support',
    colorClass: 'green',
    isCustom: false
  },
  {
    id: '6',
    title: 'Telefon dla Rodziców i Nauczycieli',
    number: '800 100 100',
    category: 'support',
    colorClass: 'amber',
    isCustom: false
  },
  {
    id: '7',
    title: 'Niebieska Linia',
    number: '800 12 00 02',
    category: 'support',
    colorClass: 'blue',
    isCustom: false
  }
];

// Portuguese emergency numbers
export const DEFAULT_USEFUL_NUMBERS_PT: UsefulNumber[] = [
  {
    id: '1',
    title: 'Emergência',
    number: '112',
    category: 'emergency',
    colorClass: 'red',
    isCustom: false
  },
  {
    id: '2',
    title: 'INEM (Emergência Médica)',
    number: '112',
    category: 'emergency',
    colorClass: 'red',
    isCustom: false
  },
  {
    id: '3',
    title: 'Centro de Informação Antivenenos',
    number: '808 250 143',
    category: 'emergency',
    colorClass: 'purple',
    isCustom: false
  },
  {
    id: '4',
    title: 'Saúde 24',
    number: '808 24 24 24',
    category: 'medical',
    colorClass: 'blue',
    isCustom: false
  },
  {
    id: '5',
    title: 'La Leche League Portugal',
    number: '21 798 52 70',
    category: 'support',
    colorClass: 'pink',
    isCustom: false
  },
  {
    id: '6',
    title: 'SOS Criança',
    number: '116 111',
    category: 'support',
    colorClass: 'green',
    isCustom: false
  },
  {
    id: '7',
    title: 'Linha Nacional de Emergência Social',
    number: '144',
    category: 'support',
    colorClass: 'amber',
    isCustom: false
  }
];

// Legacy export - defaults to Romanian
export const DEFAULT_USEFUL_NUMBERS = DEFAULT_USEFUL_NUMBERS_RO;
