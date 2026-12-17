export interface PumpSession {
  id: string; childId: string; timestamp: string; minutes: number;
  leftMl: number; rightMl: number; notes: string; updatedAt: string;
}
export interface MilkContainer {
  id: string; childId: string; label: string; expressedAt: string; expiresAt: string;
  location: 'fridge' | 'freezer' | 'thawed'; volumeMl: number; remainingMl: number;
  updatedAt: string;
}
export interface IllnessEpisode {
  id: string; childId: string; title: string; startedAt: string; endedAt: string;
  notes: string; updatedAt: string;
}
export interface SymptomEntry {
  id: string; childId: string; episodeId: string; timestamp: string;
  symptoms: string; fluidsMl: number; notes: string; updatedAt: string;
}
export interface MotherCheckIn {
  id: string; timestamp: string; mood: number; energy: number; sleepHours: number;
  pain: number; help: string; notes: string; updatedAt: string;
}
export interface ParentCareData {
  pumping: PumpSession[]; milk: MilkContainer[]; episodes: IllnessEpisode[];
  symptoms: SymptomEntry[]; mother: MotherCheckIn[];
}
