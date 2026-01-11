export interface Measurement {
  id: string;
  childId: string;
  type: 'height' | 'weight' | 'headCircumference';
  value: number; // cm for height/head, g for weight (grams)
  date: Date;
  notes?: string;
  percentile?: number; // WHO percentile (3, 5, 10, 25, 50, 75, 90, 95, 97)
  ageInMonths: number;
}

export interface MeasurementCategory {
  type: 'height' | 'weight' | 'headCircumference';
  label: string;
  unit: string;
  icon: string;
}

export const MEASUREMENT_CATEGORIES: MeasurementCategory[] = [
  { type: 'height', label: 'Înălțime', unit: 'cm', icon: '📏' },
  { type: 'weight', label: 'Greutate', unit: 'g', icon: '⚖️' },
  { type: 'headCircumference', label: 'Circumferința Cap', unit: 'cm', icon: '👶' }
];
