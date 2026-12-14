import type {
  AthleteProfile,
  DailyAnalyticsPoint,
  DayMode,
  ImageKey,
  MealEntry,
  ScanResult,
  WeightClass,
} from '../types/nutrition';

export const MEAL_IMAGES: Record<ImageKey, string> = {
  bibimbap: '/src/assets/images/meal_bibimbap_1797220154878.jpg',
  salmon_bowl: '/src/assets/images/scan_salmon_bowl_1797220155728.jpg',
  sweet_potato: '/src/assets/images/meal_sweet_potato_1797220155869.jpg',
  mackerel: '/src/assets/images/meal_mackerel_1797220164085.jpg',
};

export const WEIGHT_CLASS_CONFIG: Record<
  WeightClass,
  { limitKg: number; trainingKcal: number; restKcal: number }
> = {
  '-58kg Class': { limitKg: 58.0, trainingKcal: 2200, restKcal: 1750 },
  '-68kg Class': { limitKg: 68.0, trainingKcal: 2450, restKcal: 1950 },
  '-80kg Class': { limitKg: 80.0, trainingKcal: 2750, restKcal: 2200 },
  '+80kg Class': { limitKg: 88.0, trainingKcal: 3050, restKcal: 2450 },
};

export function getDayTargets(weightClass: WeightClass, dayMode: DayMode) {
  if (weightClass === '-68kg Class') {
    if (dayMode === 'training') {
      return { calories: 2450, carbs: 310, fat: 65, protein: 165 };
    }
    return { calories: 1950, carbs: 210, fat: 55, protein: 155 };
  }
  const cfg = WEIGHT_CLASS_CONFIG[weightClass];
  const calories = dayMode === 'training' ? cfg.trainingKcal : cfg.restKcal;
  const carbRatio = dayMode === 'training' ? 0.5 : 0.43;
  const proteinRatio = dayMode === 'training' ? 0.27 : 0.32;
  const fatRatio = 1 - carbRatio - proteinRatio;
  return {
    calories,
    carbs: Math.round((calories * carbRatio) / 4),
    fat: Math.round((calories * fatRatio) / 9),
    protein: Math.round((calories * proteinRatio) / 4),
  };
}

// Baseline recovery snacks logged earlier in the morning so initial totals match the Stitch design (1,770 kcal / 215g C / 48g F / 132g P)
export const BASELINE_SNACK_INTAKE = {
  calories: 640,
  carbs: 79,
  fat: 16,
  protein: 52,
};

export const DEFAULT_PROFILE: AthleteProfile = {
  athleteName: 'Min-jun Park',
  weightClass: '-68kg Class',
  dayMode: 'training',
  currentWeightKg: 67.4,
  targetWeightKg: 68.0,
  sparringBurnKcal: 540,
  hydrationLiters: 2.6,
  hydrationGoalLiters: 3.0,
  electrolyteServings: 1,
};

export function getElectrolyteStatus(servings: number, dayMode: DayMode) {
  const target = dayMode === 'training' ? 2 : 1;
  if (servings >= target) {
    return {
      target,
      label: 'Optimal Balance',
      detail: `${servings}/${target} packs · Sodium & Mg ready`,
      tone: 'optimal' as const,
    };
  }
  if (servings > 0) {
    return {
      target,
      label: 'Replenish Post-Spar',
      detail: `${servings}/${target} pack · Add 1 after drills`,
      tone: 'low' as const,
    };
  }
  return {
    target,
    label: 'Depleted',
    detail: `0/${target} packs · Take before mat work`,
    tone: 'empty' as const,
  };
}

export const DEFAULT_MEALS: MealEntry[] = [
  {
    id: 'meal-1',
    title: 'Sweet Potato & Yogurt Bowl',
    description: 'Fast-digesting morning energy before footwork drills.',
    timingCategory: 'pre',
    timingLabel: 'Pre-Training · 08:00',
    imageKey: 'sweet_potato',
    calories: 480,
    carbs: 64,
    fat: 11,
    protein: 32,
    logged: true,
    loggedAtLabel: 'Logged at 08:15',
    sortOrder: 1,
    source: 'plan',
  },
  {
    id: 'meal-2',
    title: 'Grilled Mackerel & Rice',
    description: 'Omega-3 recovery fats with steamed brown rice.',
    timingCategory: 'pre',
    timingLabel: 'Midday Fuel · 13:00',
    imageKey: 'mackerel',
    calories: 650,
    carbs: 72,
    fat: 21,
    protein: 48,
    logged: true,
    loggedAtLabel: 'Logged at 13:10',
    sortOrder: 2,
    source: 'plan',
  },
  {
    id: 'meal-3',
    title: 'Beef Bibimbap Bowl',
    description: 'Glycogen reload with lean beef and soft egg.',
    timingCategory: 'post',
    timingLabel: 'Post-Sparring · 19:30',
    imageKey: 'bibimbap',
    calories: 640,
    carbs: 68,
    fat: 16,
    protein: 52,
    logged: false,
    loggedAtLabel: '',
    sortOrder: 3,
    source: 'plan',
  },
];

export const SWAP_OPTIONS: Array<{
  title: string;
  description: string;
  calories: number;
  carbs: number;
  fat: number;
  protein: number;
  imageKey: ImageKey;
}> = [
  {
    title: 'Teriyaki Salmon & Quinoa',
    description: 'Omega-3 rich recovery bowl with steamed greens.',
    calories: 590,
    carbs: 54,
    fat: 18,
    protein: 46,
    imageKey: 'salmon_bowl',
  },
  {
    title: 'Spicy Chicken & Sweet Potato',
    description: 'Lean protein with slow-release complex carbs.',
    calories: 610,
    carbs: 62,
    fat: 14,
    protein: 52,
    imageKey: 'sweet_potato',
  },
  {
    title: 'Tofu & Buckwheat Noodle Bowl',
    description: 'Light plant-based glycogen reload before weigh-in.',
    calories: 560,
    carbs: 70,
    fat: 12,
    protein: 38,
    imageKey: 'bibimbap',
  },
];

export const DEFAULT_SCAN_RESULT: ScanResult = {
  foodName: 'Salmon Quinoa Bowl',
  confidence: 98,
  calories: 590,
  carbs: 54,
  fat: 18,
  protein: 46,
  description: 'Omega-3 rich grilled salmon over tri-color quinoa and avocado.',
  timingCategory: 'post',
  imageUrl: MEAL_IMAGES.salmon_bowl,
  imageKey: 'salmon_bowl',
};

export const HISTORICAL_ANALYTICS_30D: DailyAnalyticsPoint[] = [
  { dateKey: '2026-11-14', dayLabel: 'Sat', shortLabel: 'S', calories: 2380, goalCalories: 2450, carbs: 295, fat: 62, protein: 160 },
  { dateKey: '2026-11-15', dayLabel: 'Sun', shortLabel: 'S', calories: 2040, goalCalories: 1950, carbs: 225, fat: 58, protein: 154 },
  { dateKey: '2026-11-16', dayLabel: 'Mon', shortLabel: 'M', calories: 2490, goalCalories: 2450, carbs: 312, fat: 66, protein: 162 },
  { dateKey: '2026-11-17', dayLabel: 'Tue', shortLabel: 'T', calories: 2520, goalCalories: 2450, carbs: 318, fat: 64, protein: 168 },
  { dateKey: '2026-11-18', dayLabel: 'Wed', shortLabel: 'W', calories: 2410, goalCalories: 2450, carbs: 300, fat: 61, protein: 164 },
  { dateKey: '2026-11-19', dayLabel: 'Thu', shortLabel: 'T', calories: 2590, goalCalories: 2450, carbs: 328, fat: 68, protein: 166 },
  { dateKey: '2026-11-20', dayLabel: 'Fri', shortLabel: 'F', calories: 2460, goalCalories: 2450, carbs: 308, fat: 63, protein: 166 },
  { dateKey: '2026-11-21', dayLabel: 'Sat', shortLabel: 'S', calories: 2310, goalCalories: 2450, carbs: 285, fat: 60, protein: 158 },
  { dateKey: '2026-11-22', dayLabel: 'Sun', shortLabel: 'S', calories: 2180, goalCalories: 1950, carbs: 248, fat: 59, protein: 165 },
  { dateKey: '2026-11-23', dayLabel: 'Mon', shortLabel: 'M', calories: 2430, goalCalories: 2450, carbs: 304, fat: 64, protein: 163 },
  { dateKey: '2026-11-24', dayLabel: 'Tue', shortLabel: 'T', calories: 2510, goalCalories: 2450, carbs: 316, fat: 65, protein: 168 },
  { dateKey: '2026-11-25', dayLabel: 'Wed', shortLabel: 'W', calories: 2470, goalCalories: 2450, carbs: 310, fat: 64, protein: 164 },
  { dateKey: '2026-11-26', dayLabel: 'Thu', shortLabel: 'T', calories: 2560, goalCalories: 2450, carbs: 325, fat: 67, protein: 164 },
  { dateKey: '2026-11-27', dayLabel: 'Fri', shortLabel: 'F', calories: 2420, goalCalories: 2450, carbs: 302, fat: 63, protein: 161 },
  { dateKey: '2026-11-28', dayLabel: 'Sat', shortLabel: 'S', calories: 2390, goalCalories: 2450, carbs: 294, fat: 62, protein: 164 },
  { dateKey: '2026-11-29', dayLabel: 'Sun', shortLabel: 'S', calories: 2290, goalCalories: 1950, carbs: 266, fat: 60, protein: 171 },
  { dateKey: '2026-11-30', dayLabel: 'Mon', shortLabel: 'M', calories: 2480, goalCalories: 2450, carbs: 312, fat: 65, protein: 162 },
  { dateKey: '2026-12-01', dayLabel: 'Tue', shortLabel: 'T', calories: 2440, goalCalories: 2450, carbs: 305, fat: 64, protein: 161 },
  { dateKey: '2026-12-02', dayLabel: 'Wed', shortLabel: 'W', calories: 2530, goalCalories: 2450, carbs: 319, fat: 66, protein: 165 },
  { dateKey: '2026-12-03', dayLabel: 'Thu', shortLabel: 'T', calories: 2490, goalCalories: 2450, carbs: 314, fat: 64, protein: 165 },
  { dateKey: '2026-12-04', dayLabel: 'Fri', shortLabel: 'F', calories: 2360, goalCalories: 2450, carbs: 291, fat: 61, protein: 162 },
  { dateKey: '2026-12-05', dayLabel: 'Sat', shortLabel: 'S', calories: 2420, goalCalories: 2450, carbs: 300, fat: 64, protein: 161 },
  { dateKey: '2026-12-06', dayLabel: 'Sun', shortLabel: 'S', calories: 2340, goalCalories: 1950, carbs: 274, fat: 61, protein: 174 },
  { dateKey: '2026-12-07', dayLabel: 'Mon', shortLabel: 'M', calories: 2280, goalCalories: 2450, carbs: 282, fat: 59, protein: 155 },
  { dateKey: '2026-12-08', dayLabel: 'Tue', shortLabel: 'T', calories: 2390, goalCalories: 2450, carbs: 298, fat: 61, protein: 162 },
  { dateKey: '2026-12-09', dayLabel: 'Wed', shortLabel: 'W', calories: 2150, goalCalories: 2450, carbs: 262, fat: 56, protein: 150 },
  { dateKey: '2026-12-10', dayLabel: 'Thu', shortLabel: 'T', calories: 2480, goalCalories: 2450, carbs: 310, fat: 64, protein: 166 },
  { dateKey: '2026-12-11', dayLabel: 'Fri', shortLabel: 'F', calories: 2330, goalCalories: 2450, carbs: 288, fat: 60, protein: 160 },
  { dateKey: '2026-12-12', dayLabel: 'Sat', shortLabel: 'S', calories: 2230, goalCalories: 2450, carbs: 274, fat: 58, protein: 153 },
];
