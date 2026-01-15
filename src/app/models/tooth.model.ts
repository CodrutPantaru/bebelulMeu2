export interface Tooth {
  id: string;
  nameKey: string; // Translation key
  number: number; // Dental numbering (1-20 for primary teeth)
  type: 'incisor' | 'canine' | 'molar';
  position: 'upper' | 'lower';
  side: 'left' | 'right' | 'center';
  typicalAgeMonths: number; // Typical eruption age in months
}

export interface ChildTooth {
  id: string;
  childId: string;
  toothId: string;
  emergedAt?: string; // ISO date when tooth emerged
  notes?: string;
  isEmerged: boolean;
  createdAt: string;
  lastModified: string;
}

export const PRIMARY_TEETH: Tooth[] = [
  // Upper central incisors (front teeth)
  { id: 't1', nameKey: 'teething.names.t1', number: 1, type: 'incisor', position: 'upper', side: 'right', typicalAgeMonths: 10 },
  { id: 't2', nameKey: 'teething.names.t2', number: 2, type: 'incisor', position: 'upper', side: 'left', typicalAgeMonths: 10 },
  
  // Upper lateral incisors
  { id: 't3', nameKey: 'teething.names.t3', number: 3, type: 'incisor', position: 'upper', side: 'right', typicalAgeMonths: 11 },
  { id: 't4', nameKey: 'teething.names.t4', number: 4, type: 'incisor', position: 'upper', side: 'left', typicalAgeMonths: 11 },
  
  // Upper canines (pointed teeth)
  { id: 't5', nameKey: 'teething.names.t5', number: 5, type: 'canine', position: 'upper', side: 'right', typicalAgeMonths: 19 },
  { id: 't6', nameKey: 'teething.names.t6', number: 6, type: 'canine', position: 'upper', side: 'left', typicalAgeMonths: 19 },
  
  // Upper first molars (back grinding teeth)
  { id: 't7', nameKey: 'teething.names.t7', number: 7, type: 'molar', position: 'upper', side: 'right', typicalAgeMonths: 16 },
  { id: 't8', nameKey: 'teething.names.t8', number: 8, type: 'molar', position: 'upper', side: 'left', typicalAgeMonths: 16 },
  
  // Upper second molars (furthest back)
  { id: 't9', nameKey: 'teething.names.t9', number: 9, type: 'molar', position: 'upper', side: 'right', typicalAgeMonths: 29 },
  { id: 't10', nameKey: 'teething.names.t10', number: 10, type: 'molar', position: 'upper', side: 'left', typicalAgeMonths: 29 },
  
  // Lower central incisors (front teeth)
  { id: 't11', nameKey: 'teething.names.t11', number: 11, type: 'incisor', position: 'lower', side: 'right', typicalAgeMonths: 8 },
  { id: 't12', nameKey: 'teething.names.t12', number: 12, type: 'incisor', position: 'lower', side: 'left', typicalAgeMonths: 8 },
  
  // Lower lateral incisors
  { id: 't13', nameKey: 'teething.names.t13', number: 13, type: 'incisor', position: 'lower', side: 'right', typicalAgeMonths: 13 },
  { id: 't14', nameKey: 'teething.names.t14', number: 14, type: 'incisor', position: 'lower', side: 'left', typicalAgeMonths: 13 },
  
  // Lower canines (pointed teeth)
  { id: 't15', nameKey: 'teething.names.t15', number: 15, type: 'canine', position: 'lower', side: 'right', typicalAgeMonths: 20 },
  { id: 't16', nameKey: 'teething.names.t16', number: 16, type: 'canine', position: 'lower', side: 'left', typicalAgeMonths: 20 },
  
  // Lower first molars (back grinding teeth)
  { id: 't17', nameKey: 'teething.names.t17', number: 17, type: 'molar', position: 'lower', side: 'right', typicalAgeMonths: 16 },
  { id: 't18', nameKey: 'teething.names.t18', number: 18, type: 'molar', position: 'lower', side: 'left', typicalAgeMonths: 16 },
  
  // Lower second molars (furthest back)
  { id: 't19', nameKey: 'teething.names.t19', number: 19, type: 'molar', position: 'lower', side: 'right', typicalAgeMonths: 27 },
  { id: 't20', nameKey: 'teething.names.t20', number: 20, type: 'molar', position: 'lower', side: 'left', typicalAgeMonths: 27 },
];
