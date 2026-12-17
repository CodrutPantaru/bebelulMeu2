export interface SleepEntry {
  id: string;
  childId: string;
  date: string; // Local date the sleep started, YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  startAt?: string; // ISO instants for new entries, including overnight sessions
  endAt?: string;
  duration: number; // minutes
  notes?: string;
  quality?: 'excellent' | 'good' | 'fair' | 'poor' | 'very-poor';
  createdAt?: string;
}

export interface DailySleepSummary {
  date: string;
  totalMinutes: number;
  totalHours: number;
  entries: SleepEntry[];
  quality: number; // average quality score (0-5)
}

export const SLEEP_QUALITY_LABELS: { [key: string]: string } = {
  excellent: '⭐⭐⭐⭐⭐ Excelent',
  good: '⭐⭐⭐⭐ Bun',
  fair: '⭐⭐⭐ Acceptabil',
  poor: '⭐⭐ Prost',
  'very-poor': '⭐ Foarte prost'
};

export const RECOMMENDED_SLEEP_HOURS: { [key: number]: { min: number; max: number } } = {
  0: { min: 16, max: 17 },   // 0 months
  1: { min: 15, max: 17 },   // 1 month
  2: { min: 15, max: 17 },   // 2 months
  3: { min: 15, max: 17 },   // 3 months
  4: { min: 14, max: 17 },   // 4 months
  5: { min: 13, max: 16 },   // 5 months
  6: { min: 13, max: 16 },   // 6-8 months
  9: { min: 12, max: 15 },   // 9-11 months
  12: { min: 11, max: 14 },  // 12-23 months
  24: { min: 11, max: 14 },  // 2-3 years
  36: { min: 10, max: 13 },  // 3-4 years
  48: { min: 9, max: 12 },   // 4-5 years
  60: { min: 8, max: 11 }    // 5-6 years
};

export function getRecommendedSleep(ageMonths: number | null): { min: number; max: number } | null {
  if (!ageMonths) return null;
  
  if (ageMonths <= 0) return RECOMMENDED_SLEEP_HOURS[0];
  if (ageMonths <= 1) return RECOMMENDED_SLEEP_HOURS[1];
  if (ageMonths <= 3) return RECOMMENDED_SLEEP_HOURS[3];
  if (ageMonths <= 5) return RECOMMENDED_SLEEP_HOURS[5];
  if (ageMonths <= 8) return RECOMMENDED_SLEEP_HOURS[6];
  if (ageMonths <= 11) return RECOMMENDED_SLEEP_HOURS[9];
  if (ageMonths <= 23) return RECOMMENDED_SLEEP_HOURS[12];
  if (ageMonths <= 35) return RECOMMENDED_SLEEP_HOURS[24];
  if (ageMonths <= 47) return RECOMMENDED_SLEEP_HOURS[36];
  if (ageMonths <= 59) return RECOMMENDED_SLEEP_HOURS[48];
  return RECOMMENDED_SLEEP_HOURS[60];
}
