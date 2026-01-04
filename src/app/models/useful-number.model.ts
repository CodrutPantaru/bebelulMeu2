export interface UsefulNumber {
  id: string;
  title: string;
  number: string;
  category: 'medical' | 'emergency' | 'support' | 'other';
  colorClass: 'red' | 'purple' | 'blue' | 'amber' | 'green' | 'pink';
  isCustom: boolean;
  createdAt?: string;
}

export const DEFAULT_USEFUL_NUMBERS: UsefulNumber[] = [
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
