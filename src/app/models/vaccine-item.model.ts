export interface VaccineItem {
  id: string;
  childId: string;
  name: string;
  ageInMonths: number;
  diseases: string;
  administration: string;
  sideEffects: string[];
  location: string;
  painLevel: number;
  dueDate: Date;
  isOptional?: boolean;
}
