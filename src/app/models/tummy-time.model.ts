export interface TummyTimeEntry {
  id: string;
  childId: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  duration: number; // minutes
  notes?: string;
  createdAt: string;
}

export interface ActiveTummyTimeSession {
  childId: string;
  startTime: string; // ISO timestamp
  notes?: string;
}
