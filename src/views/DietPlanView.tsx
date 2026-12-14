import { useState } from 'react';
import { FoodImage } from '../components/FoodImage';
import { useNutrition } from '../context/NutritionContext';
import { SWAP_OPTIONS } from '../data/seedData';
import type { MealEntry } from '../types/nutrition';

interface DietPlanViewProps {
  onOpenProfile: () => void;
}

type MealFilter = 'all' | 'pre' | 'post';

export function DietPlanView({ onOpenProfile }: DietPlanViewProps) {
  const { profile, meals, targets, toggleMealLog, swapMeal } = useNutrition();
  const [filter, setFilter] = useState<MealFilter>('all');
  const [swapTargetMeal, setSwapTargetMeal] = useState<MealEntry | null>(null);

  const filteredMeals = meals.filter((meal) => {
    if (filter === 'all') return true;
    return meal.timingCategory === filter;
  });

  async function handleSelectSwap(option: (typeof SWAP_OPTIONS)[number]) {
    if (!swapTargetMeal) return;
    await swapMeal(swapTargetMeal.id, option);
    setSwapTargetMeal(null);
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Header */}
      <header className="flex items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs min-w-0">
          <span className="font-body text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-on-surface-variant">
            Taekwondo Fueling
          </span>
          <h1 className="font-headline text-[22px] leading-[28px] tracking-[-0.15px] font-bold text-on-surface truncate">
            Daily Diet Plan
          </h1>
        </div>

        <button
          type="button"
          onClick={onOpenProfile}
          className="clay-pill-active inline-flex items-center gap-gutter-xs px-gutter-base py-gutter-sm rounded-full bg-surface-container-lowest text-primary font-body text-[12px] leading-[16px] font-semibold min-h-[44px] whitespace-nowrap shrink-0 transition-transform duration-100 active:scale-95"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            sports_martial_arts
          </span>
          <span>{profile.weightClass}</span>
        </button>
      </header>

      {/* Daily Target Summary Strip */}
      <section aria-label="Plan macro targets">
        <div className="clay-card bg-surface-container-low rounded-xl p-gutter-base grid grid-cols-4 gap-gutter-sm text-center">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-[14px] leading-[20px] font-semibold text-on-surface tabular-nums">
              {targets.calories.toLocaleString()}
            </span>
            <span className="font-body text-[11px] leading-[14px] font-semibold text-on-surface-variant">
              kcal
            </span>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-[14px] leading-[20px] font-semibold text-secondary tabular-nums">
              {targets.carbs}g
            </span>
            <span className="font-body text-[11px] leading-[14px] font-semibold text-on-surface-variant">
              Carbs
            </span>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-[14px] leading-[20px] font-semibold text-tertiary tabular-nums">
              {targets.fat}g
            </span>
            <span className="font-body text-[11px] leading-[14px] font-semibold text-on-surface-variant">
              Fat
            </span>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-[14px] leading-[20px] font-semibold text-primary tabular-nums">
              {targets.protein}g
            </span>
            <span className="font-body text-[11px] leading-[14px] font-semibold text-on-surface-variant">
              Protein
            </span>
          </div>
        </div>
      </section>

      {/* Meal Timing Filter Chips */}
      <section aria-label="Meal filters" className="flex items-center gap-gutter-sm overflow-x-auto pb-gutter-xs">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`clay-pill-active px-gutter-base py-gutter-sm rounded-full font-body text-[12px] leading-[16px] font-semibold min-h-[40px] whitespace-nowrap shrink-0 transition-colors ${
            filter === 'all'
              ? 'bg-secondary-container text-on-secondary-container'
              : 'bg-surface-container-lowest text-on-surface hover:bg-surface-container-low'
          }`}
        >
          All Meals
        </button>
        <button
          type="button"
          onClick={() => setFilter('pre')}
          className={`clay-pill-active px-gutter-base py-gutter-sm rounded-full font-body text-[12px] leading-[16px] font-semibold min-h-[40px] whitespace-nowrap shrink-0 transition-colors ${
            filter === 'pre'
              ? 'bg-secondary-container text-on-secondary-container'
              : 'bg-surface-container-lowest text-on-surface hover:bg-surface-container-low'
          }`}
        >
          Pre-Training
        </button>
        <button
          type="button"
          onClick={() => setFilter('post')}
          className={`clay-pill-active px-gutter-base py-gutter-sm rounded-full font-body text-[12px] leading-[16px] font-semibold min-h-[40px] whitespace-nowrap shrink-0 transition-colors ${
            filter === 'post'
              ? 'bg-secondary-container text-on-secondary-container'
              : 'bg-surface-container-lowest text-on-surface hover:bg-surface-container-low'
          }`}
        >
          Post-Sparring
        </button>
      </section>

      {/* Meal Plan Cards */}
      <main className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
        {filteredMeals.map((meal) => (
          <article
            key={meal.id}
            className="clay-card bg-surface-container-lowest rounded-clay p-gutter-xl flex flex-col justify-between gap-gutter-md"
          >
            <div className="flex flex-col gap-gutter-md">
              <div className="flex items-center gap-gutter-base">
                <FoodImage
                  imageKey={meal.imageKey}
                  customSrc={meal.customImageDataUrl}
                  alt={meal.title}
                  className="w-20 h-20 rounded-lg object-cover shrink-0"
                />
                <div className="flex flex-col gap-gutter-xs flex-1 min-w-0">
                  <span
                    className={`font-body text-[11px] leading-[14px] font-semibold tracking-[0.3px] ${
                      meal.timingCategory === 'post' ? 'text-primary' : 'text-secondary'
                    }`}
                  >
                    {meal.timingLabel}
                  </span>
                  <h2 className="font-headline text-[18px] leading-[24px] font-bold text-on-surface">
                    {meal.title}
                  </h2>
                  <p className="font-body text-[12px] leading-[16px] font-medium text-on-surface-variant">
                    {meal.description}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-gutter-sm bg-surface-container-low rounded-lg p-gutter-md text-center">
                <div>
                  <span className="font-mono text-[14px] leading-[20px] font-semibold text-on-surface tabular-nums block">
                    {meal.calories}
                  </span>
                  <span className="font-body text-[11px] leading-[14px] font-semibold text-on-surface-variant">
                    kcal
                  </span>
                </div>
                <div>
                  <span className="font-mono text-[14px] leading-[20px] font-semibold text-secondary tabular-nums block">
                    {meal.carbs}g
                  </span>
                  <span className="font-body text-[11px] leading-[14px] font-semibold text-on-surface-variant">
                    Carbs
                  </span>
                </div>
                <div>
                  <span className="font-mono text-[14px] leading-[20px] font-semibold text-tertiary tabular-nums block">
                    {meal.fat}g
                  </span>
                  <span className="font-body text-[11px] leading-[14px] font-semibold text-on-surface-variant">
                    Fat
                  </span>
                </div>
              </div>
            </div>

            {meal.logged ? (
              <footer className="flex items-center justify-between gap-gutter-sm">
                <span className="font-body text-[12px] leading-[16px] font-semibold text-secondary inline-flex items-center gap-gutter-xs">
                  <span
                    className="material-symbols-outlined text-[18px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                    aria-hidden="true"
                  >
                    check_circle
                  </span>
                  <span>{meal.loggedAtLabel || 'Logged'}</span>
                </span>
                <div className="flex items-center gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() => setSwapTargetMeal(meal)}
                    className="px-gutter-base py-gutter-sm rounded-md bg-surface-container-low text-on-surface font-body text-[12px] leading-[16px] font-semibold min-h-[40px] hover:bg-surface-container transition-colors"
                  >
                    Swap
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleMealLog(meal.id)}
                    className="px-gutter-lg py-gutter-sm rounded-md bg-surface-container-high text-on-surface-variant font-body text-[12px] leading-[16px] font-semibold min-h-[40px] hover:bg-surface-dim transition-colors"
                  >
                    Undo
                  </button>
                </div>
              </footer>
            ) : (
              <footer className="flex items-center justify-end gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => setSwapTargetMeal(meal)}
                  className="px-gutter-lg py-gutter-sm rounded-md bg-surface-container-low text-on-surface font-body text-[14px] leading-[18px] font-semibold min-h-[44px] hover:bg-surface-container transition-colors"
                >
                  Swap Meal
                </button>
                <button
                  type="button"
                  onClick={() => void toggleMealLog(meal.id)}
                  className="clay-btn-primary px-gutter-xl py-gutter-sm rounded-md bg-primary text-on-primary font-body text-[14px] leading-[18px] font-semibold min-h-[44px] transition-transform duration-100 ease-out active:scale-95"
                >
                  Log Meal
                </button>
              </footer>
            )}
          </article>
        ))}
      </main>

      {/* Interactive Claymorphic Meal-Swap Sheet */}
      {swapTargetMeal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="swap-sheet-title"
          className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-on-surface/35"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSwapTargetMeal(null);
          }}
        >
          <div className="w-full max-w-[420px] clay-card bg-surface-container-lowest rounded-t-clay sm:rounded-clay p-gutter-xl flex flex-col gap-gutter-base">
            <div className="flex items-center justify-between gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs min-w-0">
                <span className="font-body text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-secondary">
                  Taekwondo Macro Match
                </span>
                <h2
                  id="swap-sheet-title"
                  className="font-headline text-[18px] leading-[24px] font-bold text-on-surface truncate"
                >
                  Swap {swapTargetMeal.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSwapTargetMeal(null)}
                aria-label="Close meal swap sheet"
                className="clay-pill-active inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface-container-low text-on-surface shrink-0"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              {SWAP_OPTIONS.map((opt) => (
                <button
                  key={opt.title}
                  type="button"
                  onClick={() => void handleSelectSwap(opt)}
                  className="clay-pill-active text-left bg-surface-container-low rounded-xl p-gutter-base flex items-center justify-between gap-gutter-sm hover:bg-surface-container transition-colors"
                >
                  <div className="flex flex-col gap-gutter-xs min-w-0">
                    <span className="font-headline text-[16px] leading-[22px] font-semibold text-on-surface">
                      {opt.title}
                    </span>
                    <span className="font-mono text-[12px] leading-[16px] font-medium text-on-surface-variant tabular-nums">
                      {opt.calories} kcal · {opt.carbs}g C · {opt.fat}g F
                    </span>
                  </div>
                  <span className="px-gutter-md py-gutter-xs rounded-full bg-primary text-on-primary font-body text-[12px] leading-[16px] font-semibold shrink-0">
                    Select
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
