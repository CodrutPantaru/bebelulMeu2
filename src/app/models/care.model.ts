export type FamilyRole =
  | 'mother'
  | 'father'
  | 'partner'
  | 'grandmother'
  | 'grandfather'
  | 'nanny'
  | 'other';

export interface FamilyMember {
  id: string;
  name: string;
  role: FamilyRole;
  phone?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CareSummarySnapshot {
  from: string;
  to: string;
  feedingCount: number;
  totalMilkMl: number;
  sleepCount: number;
  sleepMinutes: number;
  diaperCount: number;
  wetDiaperCount: number;
  stoolDiaperCount: number;
  doseCount: number;
  temperatureCount: number;
  latestTemperatureC?: number;
  latestTemperatureAt?: string;
  lastFeedingAt?: string;
  lastSleepEndedAt?: string;
  lastDiaperAt?: string;
  lastDoseAt?: string;
}

export interface ShiftHandoff {
  id: string;
  childId: string;
  fromMemberId?: string;
  toMemberId?: string;
  note?: string;
  priorities: string[];
  summary: CareSummarySnapshot;
  createdAt: string;
}

export type PediatricVisitStatus = 'planned' | 'completed';

export interface PediatricVisit {
  id: string;
  childId: string;
  scheduledAt: string;
  doctorName?: string;
  clinic?: string;
  reason: string;
  symptoms?: string;
  questions: string[];
  preparationNotes?: string;
  outcome?: string;
  recommendations?: string;
  nextVisitAt?: string;
  status: PediatricVisitStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PediatricSnapshot {
  summary: CareSummarySnapshot;
  latestWeightGrams?: number;
  latestWeightAt?: string;
  latestHeightCm?: number;
  latestHeightAt?: string;
  latestHeadCircumferenceCm?: number;
  latestHeadCircumferenceAt?: string;
  activeTreatments: string[];
}
