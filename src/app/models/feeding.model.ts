export type FeedingType = 'breastmilk' | 'pumped' | 'formula';

export interface FeedingEntry {
  id: string;
  childId: string;
  volumeMl: number; // efectiv consumat
  preparedVolumeMl?: number; // cât a fost preparat (pentru formulă)
  preparedPortions?: number; // lingurițe folosite la preparare
  type: FeedingType;
  timestamp: string; // ISO string
  notes?: string;
  source?: 'bottle' | 'breast' | 'other';
  formulaLotId?: string; // Reference to formula lot used
}

export interface DailyFeedingTotal {
  date: string; // YYYY-MM-DD
  totalMl: number;
}

export function recommendedDailyIntake(ageMonths: number | null, weightKg: number | null): number {
  // ml/kg/day bands based on age; conservative lower ranges once solids start
  const age = ageMonths ?? 0;
  
  // If weight is missing, use age-appropriate median weight
  let w: number;
  if (weightKg !== null && weightKg > 0) {
    w = weightKg;
  } else {
    // Age-appropriate median weight fallbacks (in kg)
    if (age < 1) w = 3.5;        // 0-1 month: newborn ~3-4 kg
    else if (age < 2) w = 4.5;   // 1-2 months
    else if (age < 4) w = 5.5;   // 2-4 months
    else if (age < 6) w = 7;     // 4-6 months
    else if (age < 9) w = 8;     // 6-9 months
    else if (age < 12) w = 9;    // 9-12 months
    else if (age < 18) w = 10.5; // 12-18 months
    else if (age < 24) w = 12;   // 18-24 months
    else w = 13;                 // 2+ years
  }

  let mlPerKg: number;
  if (age < 1) mlPerKg = 150;       // 0-1 luna
  else if (age < 2) mlPerKg = 140;  // 1-2 luni
  else if (age < 4) mlPerKg = 130;  // 2-4 luni
  else if (age < 6) mlPerKg = 120;  // 4-6 luni
  else if (age < 9) mlPerKg = 110;  // 6-9 luni
  else if (age < 12) mlPerKg = 100; // 9-12 luni
  else if (age < 24) mlPerKg = 90;  // 12-24 luni
  else mlPerKg = 80;                // 2+ ani

  return Math.round(w * mlPerKg);
}
