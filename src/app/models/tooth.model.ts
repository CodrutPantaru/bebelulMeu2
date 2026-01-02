export interface Tooth {
  id: string;
  name: string;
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
  { id: 't1', name: 'Incisiv central din față (dreapta sus)', number: 1, type: 'incisor', position: 'upper', side: 'right', typicalAgeMonths: 10 },
  { id: 't2', name: 'Incisiv central din față (stânga sus)', number: 2, type: 'incisor', position: 'upper', side: 'left', typicalAgeMonths: 10 },
  
  // Upper lateral incisors
  { id: 't3', name: 'Incisiv lateral (dreapta sus)', number: 3, type: 'incisor', position: 'upper', side: 'right', typicalAgeMonths: 11 },
  { id: 't4', name: 'Incisiv lateral (stânga sus)', number: 4, type: 'incisor', position: 'upper', side: 'left', typicalAgeMonths: 11 },
  
  // Upper canines (pointed teeth)
  { id: 't5', name: 'Canin ascuțit (dreapta sus)', number: 5, type: 'canine', position: 'upper', side: 'right', typicalAgeMonths: 19 },
  { id: 't6', name: 'Canin ascuțit (stânga sus)', number: 6, type: 'canine', position: 'upper', side: 'left', typicalAgeMonths: 19 },
  
  // Upper first molars (back grinding teeth)
  { id: 't7', name: 'Primul molar de mestecat (dreapta sus)', number: 7, type: 'molar', position: 'upper', side: 'right', typicalAgeMonths: 16 },
  { id: 't8', name: 'Primul molar de mestecat (stânga sus)', number: 8, type: 'molar', position: 'upper', side: 'left', typicalAgeMonths: 16 },
  
  // Upper second molars (furthest back)
  { id: 't9', name: 'Al doilea molar din spate (dreapta sus)', number: 9, type: 'molar', position: 'upper', side: 'right', typicalAgeMonths: 29 },
  { id: 't10', name: 'Al doilea molar din spate (stânga sus)', number: 10, type: 'molar', position: 'upper', side: 'left', typicalAgeMonths: 29 },
  
  // Lower central incisors (front teeth)
  { id: 't11', name: 'Incisiv central din față (dreapta jos)', number: 11, type: 'incisor', position: 'lower', side: 'right', typicalAgeMonths: 8 },
  { id: 't12', name: 'Incisiv central din față (stânga jos)', number: 12, type: 'incisor', position: 'lower', side: 'left', typicalAgeMonths: 8 },
  
  // Lower lateral incisors
  { id: 't13', name: 'Incisiv lateral (dreapta jos)', number: 13, type: 'incisor', position: 'lower', side: 'right', typicalAgeMonths: 13 },
  { id: 't14', name: 'Incisiv lateral (stânga jos)', number: 14, type: 'incisor', position: 'lower', side: 'left', typicalAgeMonths: 13 },
  
  // Lower canines (pointed teeth)
  { id: 't15', name: 'Canin ascuțit (dreapta jos)', number: 15, type: 'canine', position: 'lower', side: 'right', typicalAgeMonths: 20 },
  { id: 't16', name: 'Canin ascuțit (stânga jos)', number: 16, type: 'canine', position: 'lower', side: 'left', typicalAgeMonths: 20 },
  
  // Lower first molars (back grinding teeth)
  { id: 't17', name: 'Primul molar de mestecat (dreapta jos)', number: 17, type: 'molar', position: 'lower', side: 'right', typicalAgeMonths: 16 },
  { id: 't18', name: 'Primul molar de mestecat (stânga jos)', number: 18, type: 'molar', position: 'lower', side: 'left', typicalAgeMonths: 16 },
  
  // Lower second molars (furthest back)
  { id: 't19', name: 'Al doilea molar din spate (dreapta jos)', number: 19, type: 'molar', position: 'lower', side: 'right', typicalAgeMonths: 27 },
  { id: 't20', name: 'Al doilea molar din spate (stânga jos)', number: 20, type: 'molar', position: 'lower', side: 'left', typicalAgeMonths: 27 },
];
