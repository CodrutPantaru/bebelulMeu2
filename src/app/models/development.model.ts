export type DevelopmentCategory = 'motor-gross' | 'motor-fine' | 'language' | 'social-cognitive';

export interface Milestone {
  id: string;
  category: DevelopmentCategory;
  ageMonths: number;
}

export interface MilestoneTranslation {
  title: string;
  description: string;
  tips?: string[];
  source?: string;
}

export interface ChildMilestone {
  id: string;
  childId: string;
  milestoneId: string;
  isCompleted: boolean;
  completedAt?: string;
  notes?: string;
  createdAt: string;
  lastModified: string;
}

export interface DevelopmentProduct {
  id: string;
  icon: 'toys' | 'book' | 'music' | 'ball' | 'mirror';
  minAgeMonths: number;
  maxAgeMonths?: number;
  category: DevelopmentCategory[];
}

export interface DevelopmentProductTranslation {
  title: string;
  subtitle: string;
  searchQuery: string;
}

export interface CategoryTranslation {
  label: string;
  emoji: string;
}

export const DEVELOPMENT_CATEGORY_TYPES: DevelopmentCategory[] = [
  'motor-gross',
  'motor-fine',
  'language',
  'social-cognitive'
];

export const MILESTONES: Milestone[] = [
  // 0-12 months
  { id: 'mg_rm_0_2', category: 'motor-gross', ageMonths: 1 },
  { id: 'mg_rm_2', category: 'motor-gross', ageMonths: 2 },
  { id: 'mg_rm_3', category: 'motor-gross', ageMonths: 3 },
  { id: 'mg_rm_4_gross', category: 'motor-gross', ageMonths: 4 },
  { id: 'mf_rm_4_fine', category: 'motor-fine', ageMonths: 4 },
  { id: 'mg_rm_5', category: 'motor-gross', ageMonths: 5 },
  { id: 'mg_rm_6', category: 'motor-gross', ageMonths: 6 },
  { id: 'mg_rm_7', category: 'motor-gross', ageMonths: 7 },
  { id: 'mg_rm_9', category: 'motor-gross', ageMonths: 9 },
  { id: 'mf_rm_9', category: 'motor-fine', ageMonths: 9 },
  { id: 'mg_rm_12', category: 'motor-gross', ageMonths: 12 },
  { id: 'mf_rm_12', category: 'motor-fine', ageMonths: 12 },

  // 13-36 months
  { id: 'mg_rm_15', category: 'motor-gross', ageMonths: 15 },
  { id: 'mg_rm_18', category: 'motor-gross', ageMonths: 18 },
  { id: 'mg_rm_21', category: 'motor-gross', ageMonths: 21 },
  { id: 'mg_rm_24', category: 'motor-gross', ageMonths: 24 },
  { id: 'mg_rm_27', category: 'motor-gross', ageMonths: 27 },
  { id: 'mg_rm_30', category: 'motor-gross', ageMonths: 30 },
  { id: 'mg_rm_33', category: 'motor-gross', ageMonths: 33 },
  { id: 'mg_rm_36', category: 'motor-gross', ageMonths: 36 },

  { id: 'mf_rm_15', category: 'motor-fine', ageMonths: 15 },
  { id: 'mf_rm_18', category: 'motor-fine', ageMonths: 18 },
  { id: 'mf_rm_21', category: 'motor-fine', ageMonths: 21 },
  { id: 'mf_rm_24', category: 'motor-fine', ageMonths: 24 },
  { id: 'mf_rm_27', category: 'motor-fine', ageMonths: 27 },
  { id: 'mf_rm_30', category: 'motor-fine', ageMonths: 30 },
  { id: 'mf_rm_33', category: 'motor-fine', ageMonths: 33 },
  { id: 'mf_rm_36', category: 'motor-fine', ageMonths: 36 },

  { id: 'lang_rm_15', category: 'language', ageMonths: 15 },
  { id: 'lang_rm_18', category: 'language', ageMonths: 18 },
  { id: 'lang_rm_21', category: 'language', ageMonths: 21 },
  { id: 'lang_rm_24', category: 'language', ageMonths: 24 },
  { id: 'lang_rm_27', category: 'language', ageMonths: 27 },
  { id: 'lang_rm_30', category: 'language', ageMonths: 30 },
  { id: 'lang_rm_33', category: 'language', ageMonths: 33 },
  { id: 'lang_rm_36', category: 'language', ageMonths: 36 },

  { id: 'sc_rm_15', category: 'social-cognitive', ageMonths: 15 },
  { id: 'sc_rm_18', category: 'social-cognitive', ageMonths: 18 },
  { id: 'sc_rm_21', category: 'social-cognitive', ageMonths: 21 },
  { id: 'sc_rm_24', category: 'social-cognitive', ageMonths: 24 },
  { id: 'sc_rm_27', category: 'social-cognitive', ageMonths: 27 },
  { id: 'sc_rm_30', category: 'social-cognitive', ageMonths: 30 },
  { id: 'sc_rm_33', category: 'social-cognitive', ageMonths: 33 },
  { id: 'sc_rm_36', category: 'social-cognitive', ageMonths: 36 }
];

export const DEVELOPMENT_PRODUCTS: DevelopmentProduct[] = [
  { id: 'activity_mat', icon: 'toys', minAgeMonths: 0, maxAgeMonths: 6, category: ['motor-gross', 'motor-fine', 'social-cognitive'] },
  { id: 'texture_books', icon: 'book', minAgeMonths: 0, maxAgeMonths: 12, category: ['motor-fine', 'social-cognitive'] },
  { id: 'rattle', icon: 'toys', minAgeMonths: 1, maxAgeMonths: 6, category: ['motor-fine', 'social-cognitive'] },
  { id: 'mobile', icon: 'music', minAgeMonths: 0, maxAgeMonths: 12, category: ['social-cognitive'] },
  { id: 'grip_toys', icon: 'toys', minAgeMonths: 4, maxAgeMonths: 12, category: ['motor-fine'] },
  { id: 'mirror', icon: 'mirror', minAgeMonths: 4, maxAgeMonths: 18, category: ['social-cognitive'] },
  { id: 'soft_balls', icon: 'ball', minAgeMonths: 4, maxAgeMonths: 12, category: ['motor-gross', 'motor-fine'] },
  { id: 'soft_blocks', icon: 'toys', minAgeMonths: 6, maxAgeMonths: 18, category: ['motor-fine', 'social-cognitive'] },
  { id: 'picture_books', icon: 'book', minAgeMonths: 6, maxAgeMonths: 18, category: ['language', 'social-cognitive'] },
  { id: 'push_toy', icon: 'toys', minAgeMonths: 6, maxAgeMonths: 18, category: ['motor-fine', 'social-cognitive'] },
  { id: 'pull_toys', icon: 'toys', minAgeMonths: 12, maxAgeMonths: 24, category: ['motor-gross'] },
  { id: 'board_books', icon: 'book', minAgeMonths: 12, maxAgeMonths: 36, category: ['language', 'social-cognitive'] },
  { id: 'puzzles', icon: 'toys', minAgeMonths: 12, maxAgeMonths: 24, category: ['motor-fine', 'social-cognitive'] },
  { id: 'songs', icon: 'music', minAgeMonths: 12, maxAgeMonths: 36, category: ['language'] },
  { id: 'tricycle', icon: 'toys', minAgeMonths: 24, maxAgeMonths: 36, category: ['motor-gross'] },
  { id: 'story_books', icon: 'book', minAgeMonths: 18, maxAgeMonths: 36, category: ['language', 'social-cognitive'] },
  { id: 'building_blocks', icon: 'toys', minAgeMonths: 18, maxAgeMonths: 36, category: ['motor-fine', 'social-cognitive'] },
  { id: 'musical_instruments', icon: 'music', minAgeMonths: 18, maxAgeMonths: 36, category: ['language', 'social-cognitive'] }
];
