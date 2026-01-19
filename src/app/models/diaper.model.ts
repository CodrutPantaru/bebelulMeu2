export type DiaperSize = 'newborn' | 'small' | 'medium' | 'large' | 'xlarge';
export type DiaperBrand = 'pampers' | 'pampers-premium' | 'huggies' | 'libero' | 'other';
export type DiaperStatus = 'ok' | 'low' | 'critical';

export interface Diaper {
  id: string;
  childId: string;
  size: DiaperSize;
  brand: DiaperBrand;
  customBrand?: string; // for 'other' brand type
  stockCount: number; // numărul de scutece rămase
  initialStock?: number; // stocul inițial de la ultima restocare (pentru calcul consum real)
  avgDailyUsage: number; // media de scutece pe zi (ex: 8, 6, 4)
  lastRestockDate: Date | string; // ISO string
  price?: number; // prețul per pachet/lot (în RON)
  notes?: string;
  usedBy?: string[]; // child IDs that use this lot
  lastModified: Date | string; // ISO string pentru sincronizare
}

export const DIAPER_SIZES: { labelKey: string; value: DiaperSize }[] = [
  { labelKey: 'diapers.sizes.newborn', value: 'newborn' },
  { labelKey: 'diapers.sizes.small', value: 'small' },
  { labelKey: 'diapers.sizes.medium', value: 'medium' },
  { labelKey: 'diapers.sizes.large', value: 'large' },
  { labelKey: 'diapers.sizes.xlarge', value: 'xlarge' }
];

export const DIAPER_BRANDS: { labelKey: string; value: DiaperBrand }[] = [
  { labelKey: 'diapers.brands.pampers', value: 'pampers' },
  { labelKey: 'diapers.brands.pampersPremium', value: 'pampers-premium' },
  { labelKey: 'diapers.brands.huggies', value: 'huggies' },
  { labelKey: 'diapers.brands.libero', value: 'libero' },
  { labelKey: 'diapers.brands.other', value: 'other' }
];
