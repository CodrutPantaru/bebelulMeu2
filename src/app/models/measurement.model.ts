export interface Measurement {
  id: string;
  childId: string;
  type: 'height' | 'weight' | 'headCircumference';
  value: number; // cm for height/head, g for weight (grams)
  date: Date;
  notes?: string;
  percentile?: number; // WHO percentile (0-100)
  zScore?: number; // WHO z-score
  interpretation?: 'severely-low' | 'low' | 'normal' | 'high' | 'severely-high';
  ageInMonths: number;
}

export interface MeasurementCategory {
  type: 'height' | 'weight' | 'headCircumference';
  labelKey: string; // Translation key
  unit: string;
  icon: string;
}

export const MEASUREMENT_CATEGORIES: MeasurementCategory[] = [
  { type: 'height', labelKey: 'measurements.categories.height', unit: 'cm', icon: '📏' },
  { type: 'weight', labelKey: 'measurements.categories.weight', unit: 'g', icon: '⚖️' },
  { type: 'headCircumference', labelKey: 'measurements.categories.headCircumference', unit: 'cm', icon: '👶' }
];
