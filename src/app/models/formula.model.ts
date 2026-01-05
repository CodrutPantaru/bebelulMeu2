export interface FormulaStock {
  id: string;
  brand: string;
  variant?: string; // ex: 1,2,3,4
  numberOfPackages?: number; // număr cutii
  packageGrams?: number; // grame per cutie
  doseMl: number; // ml per biberoan/porție
  stockCount: number; // număr porții rămase (DEPRECATED - now calculated)
  consumedPortions?: number; // porții consumate din total
  avgDailyUsage: number; // porții/zi
  lastRestockDate: string; // ISO
  notes?: string;
  lastModified: string; // ISO
  usedBy?: string[]; // IDs of children assigned to this formula lot
}
