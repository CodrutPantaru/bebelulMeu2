export interface FormulaStock {
  id: string;
  brand: string;
  variant?: string; // ex: 1,2,3,4
  packageGrams?: number; // grame per cutie
  doseMl: number; // ml per biberoan/porție
  stockCount: number; // număr porții rămase
  avgDailyUsage: number; // porții/zi
  lastRestockDate: string; // ISO
  notes?: string;
  lastModified: string; // ISO
}
