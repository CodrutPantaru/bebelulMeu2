export type DiaperSize = 'newborn' | 'small' | 'medium' | 'large' | 'xlarge';
export type DiaperBrand = 'pampers' | 'pampers-premium' | 'huggies' | 'libero' | 'other';
export type DiaperStatus = 'ok' | 'low' | 'critical';

export interface Diaper {
  id: string;
  childId: string;
  size: DiaperSize;
  brand: DiaperBrand;
  stockCount: number; // numărul de scutece rămase
  initialStock?: number; // stocul inițial de la ultima restocare (pentru calcul consum real)
  avgDailyUsage: number; // media de scutece pe zi (ex: 8, 6, 4)
  lastRestockDate: Date | string; // ISO string
  price?: number; // prețul per pachet/lot (în RON)
  notes?: string;
  usedBy?: string[]; // child IDs that use this lot
  lastModified: Date | string; // ISO string pentru sincronizare
}

export const DIAPER_SIZES: { label: string; value: DiaperSize }[] = [
  { label: 'Newborn (0-5 kg)', value: 'newborn' },
  { label: 'Small (5-8 kg)', value: 'small' },
  { label: 'Medium (8-12 kg)', value: 'medium' },
  { label: 'Large (12-18 kg)', value: 'large' },
  { label: 'XLarge (18+ kg)', value: 'xlarge' }
];

export const DIAPER_BRANDS: { label: string; value: DiaperBrand }[] = [
  { label: 'Pampers', value: 'pampers' },
  { label: 'Pampers Premium Care', value: 'pampers-premium' },
  { label: 'Huggies', value: 'huggies' },
  { label: 'Libero', value: 'libero' },
  { label: 'Alt brand', value: 'other' }
];
