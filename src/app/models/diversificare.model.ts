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

export const FOOD_STAGES: { value: FoodStage; labelKey: string; ageRangeKey: string; descriptionKey: string }[] = [
  {
    value: 'stage1',
    labelKey: 'diversificare.stages.stage1.label',
    ageRangeKey: 'diversificare.stages.stage1.ageRange',
    descriptionKey: 'diversificare.stages.stage1.description'
  },
  {
    value: 'stage2',
    labelKey: 'diversificare.stages.stage2.label',
    ageRangeKey: 'diversificare.stages.stage2.ageRange',
    descriptionKey: 'diversificare.stages.stage2.description'
  },
  {
    value: 'stage3',
    labelKey: 'diversificare.stages.stage3.label',
    ageRangeKey: 'diversificare.stages.stage3.ageRange',
    descriptionKey: 'diversificare.stages.stage3.description'
  },
  {
    value: 'stage4',
    labelKey: 'diversificare.stages.stage4.label',
    ageRangeKey: 'diversificare.stages.stage4.ageRange',
    descriptionKey: 'diversificare.stages.stage4.description'
  }
];

export const FOOD_CATEGORIES: { labelKey: string; emoji: string }[] = [
  { labelKey: 'diversificare.categories.cereals', emoji: '🌾' },
  { labelKey: 'diversificare.categories.vegetables', emoji: '🥦' },
  { labelKey: 'diversificare.categories.fruits', emoji: '🍎' },
  { labelKey: 'diversificare.categories.meat', emoji: '🍗' },
  { labelKey: 'diversificare.categories.fish', emoji: '🐟' },
  { labelKey: 'diversificare.categories.dairy', emoji: '🥛' },
  { labelKey: 'diversificare.categories.eggs', emoji: '🥚' },
  { labelKey: 'diversificare.categories.legumes', emoji: '🫘' }
];

export const RECOMMENDED_FOODS: { stage: FoodStage; categoryKey: string; foodKeys: string[] }[] = [
  {
    stage: 'stage1',
    categoryKey: 'diversificare.categories.cereals',
    foodKeys: ['diversificare.foods.rice', 'diversificare.foods.corn', 'diversificare.foods.wholeWheat', 'diversificare.foods.oats']
  },
  {
    stage: 'stage1',
    categoryKey: 'diversificare.categories.vegetables',
    foodKeys: ['diversificare.foods.carrots', 'diversificare.foods.zucchini', 'diversificare.foods.sweetPotato', 'diversificare.foods.parsnip']
  },
  {
    stage: 'stage2',
    categoryKey: 'diversificare.categories.fruits',
    foodKeys: ['diversificare.foods.banana', 'diversificare.foods.apple', 'diversificare.foods.pear', 'diversificare.foods.peach']
  },
  {
    stage: 'stage2',
    categoryKey: 'diversificare.categories.meat',
    foodKeys: ['diversificare.foods.chicken', 'diversificare.foods.beef', 'diversificare.foods.lamb']
  },
  {
    stage: 'stage3',
    categoryKey: 'diversificare.categories.fish',
    foodKeys: ['diversificare.foods.salmon', 'diversificare.foods.cod', 'diversificare.foods.trout']
  },
  {
    stage: 'stage3',
    categoryKey: 'diversificare.categories.eggs',
    foodKeys: ['diversificare.foods.boiledEgg', 'diversificare.foods.scrambledEgg']
  },
  {
    stage: 'stage4',
    categoryKey: 'diversificare.categories.legumes',
    foodKeys: ['diversificare.foods.lentils', 'diversificare.foods.peas', 'diversificare.foods.beans']
  },
  {
    stage: 'stage4',
    categoryKey: 'diversificare.categories.dairy',
    foodKeys: ['diversificare.foods.cheese', 'diversificare.foods.yogurt', 'diversificare.foods.cowMilk']
  }
];
