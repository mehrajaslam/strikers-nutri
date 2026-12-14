export type AppTab = 'today' | 'diet-plan' | 'scan' | 'analytics';

export type DayMode = 'training' | 'rest';

export type WeightClass = '-58kg Class' | '-68kg Class' | '-80kg Class' | '+80kg Class';

export type MealTimingCategory = 'pre' | 'post';

export type ImageKey = 'sweet_potato' | 'mackerel' | 'bibimbap' | 'salmon_bowl';

export interface AthleteProfile {
  athleteName: string;
  weightClass: WeightClass;
  dayMode: DayMode;
  currentWeightKg: number;
  targetWeightKg: number;
  sparringBurnKcal: number;
  hydrationLiters: number;
  hydrationGoalLiters: number;
  electrolyteServings: number;
}

export interface MealEntry {
  id: string;
  title: string;
  description: string;
  timingCategory: MealTimingCategory;
  timingLabel: string;
  imageKey: ImageKey;
  customImageDataUrl?: string;
  calories: number;
  carbs: number;
  fat: number;
  protein: number;
  logged: boolean;
  loggedAtLabel: string;
  sortOrder: number;
  source: 'plan' | 'scan';
}

export interface DailyAnalyticsPoint {
  dateKey: string;
  dayLabel: string;
  shortLabel: string;
  calories: number;
  goalCalories: number;
  carbs: number;
  fat: number;
  protein: number;
}

export interface ScanResult {
  foodName: string;
  confidence: number;
  calories: number;
  carbs: number;
  fat: number;
  protein: number;
  description: string;
  timingCategory: MealTimingCategory;
  imageUrl: string;
  imageKey: ImageKey;
}
