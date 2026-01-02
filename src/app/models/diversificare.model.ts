export type FoodStage = 'stage1' | 'stage2' | 'stage3' | 'stage4'; // 4-6m, 6-8m, 8-12m, 12m+
export type FoodAllergen = 'gluten' | 'lactose' | 'nuts' | 'eggs' | 'fish' | 'soy' | 'sesame' | 'celery' | 'mustard' | 'none';
export type DiversificareReadiness = 'too-early' | 'ready' | 'started';

export interface FoodItem {
  id: string;
  childId: string;
  name: string; // ex: "Morcovi"
  category: string; // ex: "Legume"
  stage: FoodStage; // stadiul de introducere
  introducedAt: Date | string; // cand a fost introdusa
  allergens?: FoodAllergen[]; // alergeni potentiali
  notes?: string; // obs: cum reactioneaza copilul
  liked: boolean; // daca i-a placut
  rejected: boolean; // daca a refuzat-o
  lastTried?: Date | string; // ultima data incercata
  lastModified: Date | string; // pentru sincronizare
}

export interface ChildDiversificare {
  childId: string;
  startedAt?: Date | string; // data cand a fost inceput
  lastModified: Date | string; // pentru sincronizare
}

export interface DiversificareStatus {
  stage: FoodStage;
  ageMonths: number;
  foodsIntroduced: number;
  nextStageDate?: string;
  readiness: DiversificareReadiness;
  recommendedStartDate: string; // data recomandată de început (4+ luni)
}

export const FOOD_STAGES: { value: FoodStage; label: string; ageRange: string; description: string }[] = [
  {
    value: 'stage1',
    label: 'Etapa 1 (4-6 luni)',
    ageRange: '4-6 luni',
    description: 'Cereale, legume puree, fără sare, fără zahăr'
  },
  {
    value: 'stage2',
    label: 'Etapa 2 (6-8 luni)',
    ageRange: '6-8 luni',
    description: 'Fructe, carne magra, lactate'
  },
  {
    value: 'stage3',
    label: 'Etapa 3 (8-12 luni)',
    ageRange: '8-12 luni',
    description: 'Pește, ouă, legume și fructe mai diverse'
  },
  {
    value: 'stage4',
    label: 'Etapa 4 (12+ luni)',
    ageRange: '12+ luni',
    description: 'Mâncare familia, texturi mai complexe'
  }
];

export const FOOD_CATEGORIES: { label: string; emoji: string }[] = [
  { label: 'Cereale', emoji: '🌾' },
  { label: 'Legume', emoji: '🥦' },
  { label: 'Fructe', emoji: '🍎' },
  { label: 'Carne', emoji: '🍗' },
  { label: 'Pește', emoji: '🐟' },
  { label: 'Lactate', emoji: '🥛' },
  { label: 'Ouă', emoji: '🥚' },
  { label: 'Leguminoase', emoji: '🫘' }
];

export const RECOMMENDED_FOODS: { stage: FoodStage; category: string; foods: string[] }[] = [
  {
    stage: 'stage1',
    category: 'Cereale',
    foods: ['Orez', 'Porumb', 'Grâu integral', 'Ovăz']
  },
  {
    stage: 'stage1',
    category: 'Legume',
    foods: ['Morcovi', 'Dovlecei', 'Cartof dulce', 'Păstârnac']
  },
  {
    stage: 'stage2',
    category: 'Fructe',
    foods: ['Banan', 'Măr', 'Pere', 'Piersici']
  },
  {
    stage: 'stage2',
    category: 'Carne',
    foods: ['Pui', 'Vită', 'Miel']
  },
  {
    stage: 'stage3',
    category: 'Pește',
    foods: ['Somon', 'Cod', 'Nisetă']
  },
  {
    stage: 'stage3',
    category: 'Ouă',
    foods: ['Ou fiert', 'Ou scrambled']
  },
  {
    stage: 'stage4',
    category: 'Leguminoase',
    foods: ['Lintile', 'Mazăre', 'Fasole']
  },
  {
    stage: 'stage4',
    category: 'Lactate',
    foods: ['Brânză', 'Iaurt', 'Lapte de vacă']
  }
];
