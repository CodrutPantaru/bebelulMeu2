export type TreatmentStatus = 'active' | 'completed' | 'paused' | 'cancelled' | 'healed';
export type TreatmentFrequency = 'once' | 'daily' | 'twice-daily' | 'three-times-daily' | 'four-times-daily' | 'every-6h' | 'every-8h' | 'every-12h' | 'weekly' | 'custom' | 'as-needed';

export interface Treatment {
  id: string;
  childId: string;
  condition?: string; // Afecțiune/boală: "Răceală", "Febră", etc.
  medicineName: string;
  medicineId?: string; // ID-ul medicamentului (relație cu Medicine)
  dosage: string; // "5ml", "1 comprimat", etc.
  frequency: TreatmentFrequency;
  customMinutes?: number; // For custom frequency only
  startDate: string; // ISO date
  endDate?: string; // ISO date - optional pentru tratamente pe termen lung
  durationDays?: number; // Alternative to endDate
  notes?: string;
  status: TreatmentStatus;
  createdAt: string;
  lastModified: string;
}

export interface TreatmentDose {
  id: string;
  treatmentId: string;
  childId: string;
  takenAt: string; // ISO datetime
  dosage: string;
  notes?: string;
  skipped: boolean; // true dacă doza a fost săriță
  createdAt: string;
}

export interface TreatmentSchedule {
  treatmentId: string;
  nextDoseTime: string; // ISO datetime
  remainingDoses?: number;
  daysRemaining?: number;
}
