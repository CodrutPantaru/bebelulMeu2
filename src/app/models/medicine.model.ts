export type MedicineStatus = 'active' | 'expired' | 'discarded';
export type MedicineUnit = 'ml' | 'comprimate' | 'capsule' | 'plicuri' | 'doze' | 'picaturi';

export interface Medicine {
  id: string;
  name: string;
  producer: string;
  dosage: number; // Doza in unitatile specificate
  openedAt: string; // ISO date
  shelfLifeDays: number;
  quantity: number; // Current stock
  initialQuantity: number; // Initial stock when opened
  unit: MedicineUnit; // Unit of measurement
  notes?: string;
  status: MedicineStatus;
  lastModified: string;
  price: number; // 0 = Free
  drMaxUrl?: string; // Afiliat link
}
