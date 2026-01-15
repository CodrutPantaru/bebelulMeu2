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

// Legacy export - defaults to Romanian
export const DEFAULT_USEFUL_NUMBERS = DEFAULT_USEFUL_NUMBERS_RO;
