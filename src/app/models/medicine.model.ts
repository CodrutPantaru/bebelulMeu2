export type MedicineStatus = 'active' | 'expired' | 'discarded';

export interface Medicine {
  id: string;
  name: string;
  producer: string;
  dosage: string;
  openedAt: string; // ISO date
  shelfLifeDays: number;
  notes?: string;
  status: MedicineStatus;
  lastModified: string;
  price: number; // 0 = Free
  drMaxUrl?: string; // Afiliat link
}
