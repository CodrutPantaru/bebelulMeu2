export interface Temperature {
  id: string;
  childId: string;
  value: number; // Always stored in Celsius
  unit: 'C' | 'F' | 'K'; // Unit used for display/input
  date: Date;
  notes?: string;
}
