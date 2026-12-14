import { useNutrition } from '../context/NutritionContext';
import { FoodImage } from '../components/FoodImage';
import { HydrationTrackerCard } from '../components/HydrationTrackerCard';
import type { AppTab } from '../types/nutrition';

interface TodayViewProps {
  onNavigate: (tab: AppTab) => void;
  onOpenProfile: () => void;
}

export function TodayView({ onNavigate, onOpenProfile }: TodayViewProps) {
  const {
    profile,
    targets,
    consumed,
    remainingCalories,
    calorieProgressPct,
    nextScheduledMeal,
    analyticsSeries,
    setDayMode,
  } = useNutrition();

  const last7Days = analyticsSeries.slice(-7);
  const maxChartCalories = Math.max(
    targets.calories * 1.08,
    ...last7Days.map((d) => d.calories)
  );

  const carbsPct = Math.min(100, Math.round((consumed.carbs / targets.carbs) * 100));
  const fatPct = Math.min(100, Math.round((consumed.fat / targets.fat) * 100));
  const proteinPct = Math.min(100, Math.round((consumed.protein / targets.protein) * 100));

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Header */}
      <header className="flex items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs min-w-0">
          <span className="font-body text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-on-surface-variant">
            Strikers Nutrition
          </span>
          <h1 className="font-headline text-[22px] leading-[28px] tracking-[-0.15px] font-bold text-on-surface truncate">
            {profile.athleteName}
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

      {/* Training / Rest Day Segmented Toggle */}
      <section aria-label="Training mode" className="max-w-md w-full">
        <div
          role="tablist"
          aria-label="Daily intensity mode"
          className="clay-well grid grid-cols-2 gap-gutter-xs p-gutter-xs rounded-full bg-surface-container-high"
        >
          <button
            role="tab"
            type="button"
            aria-selected={profile.dayMode === 'training'}
            onClick={() => void setDayMode('training')}
            className={`py-gutter-sm px-gutter-base rounded-full font-body text-[14px] leading-[18px] font-semibold min-h-[44px] whitespace-nowrap transition-all duration-100 active:scale-95 ${
              profile.dayMode === 'training'
                ? 'clay-pill-active bg-surface-container-lowest text-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Training Day
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={profile.dayMode === 'rest'}
            onClick={() => void setDayMode('rest')}
            className={`py-gutter-sm px-gutter-base rounded-full font-body text-[14px] leading-[18px] font-semibold min-h-[44px] whitespace-nowrap transition-all duration-100 active:scale-95 ${
              profile.dayMode === 'rest'
                ? 'clay-pill-active bg-surface-container-lowest text-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Rest Day
          </button>
        </div>
      </section>

      {/* Main Responsive Grid: Single column on mobile (Stitch), 2 columns on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
          {/* Top Compact Calorie Progress Pod */}
          <section aria-label="Daily calorie budget">
            <article className="clay-card bg-surface-container-lowest rounded-clay p-gutter-xl flex flex-col gap-gutter-md">
              <div className="flex items-baseline justify-between gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-body text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-on-surface-variant">
                    Daily Calories
                  </span>
                  <div className="flex items-baseline gap-gutter-xs flex-wrap">
                    <span className="font-headline text-[32px] leading-[38px] tracking-[-0.5px] font-extrabold text-on-surface tabular-nums">
                      {consumed.calories.toLocaleString()}
                    </span>
                    <span className="font-mono text-[14px] leading-[20px] font-semibold text-on-surface-variant tabular-nums">
                      / {targets.calories.toLocaleString()} kcal
                    </span>
                  </div>
                </div>
                <div
                  className={`px-gutter-md py-gutter-xs rounded-full shrink-0 ${
                    remainingCalories >= 0
                      ? 'bg-secondary-container text-on-secondary-container'
                      : 'bg-error-container text-on-error-container'
                  }`}
                >
                  <span className="font-mono text-[12px] leading-[16px] font-medium tabular-nums whitespace-nowrap">
                    {remainingCalories >= 0
                      ? `${remainingCalories.toLocaleString()} left`
                      : `${Math.abs(remainingCalories).toLocaleString()} over`}
                  </span>
                </div>
              </div>

              {/* Claymorphic Inset Progress Track */}
              <div className="clay-well w-full h-4 rounded-full bg-surface-container-high p-0.5 overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary-container transition-all duration-300 ease-out"
                  style={{ width: `${calorieProgressPct}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-on-surface-variant gap-gutter-sm flex-wrap">
                <span className="font-body text-[12px] leading-[16px] font-medium">
                  Sparring Burn:{' '}
                  <strong className="font-mono text-on-surface tabular-nums">
                    {profile.sparringBurnKcal} kcal
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={onOpenProfile}
                  className="font-body text-[12px] leading-[16px] font-medium hover:underline"
                >
                  Weigh-in:{' '}
                  <strong className="font-mono text-secondary tabular-nums">
                    {profile.currentWeightKg.toFixed(1)} kg
                  </strong>
                </button>
              </div>
            </article>
          </section>

          {/* Prominent Scan Food Clay Hero Action Card */}
          <section aria-label="Scan food quick action">
            <button
              type="button"
              onClick={() => onNavigate('scan')}
              className="w-full text-left clay-card-primary bg-primary rounded-clay p-gutter-xl flex items-center justify-between gap-gutter-base transition-transform duration-100 ease-out active:scale-[0.98]"
            >
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-[18px] leading-[24px] font-bold text-on-primary">
                  Scan Food &amp; Macros
                </h2>
                <p className="font-body text-[14px] leading-[20px] text-on-primary/95 text-pretty">
                  Instant calories, fat, and carbs from your camera.
                </p>
              </div>
              <div className="w-14 h-14 rounded-lg bg-surface-container-lowest text-primary flex items-center justify-center shrink-0 clay-card">
                <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                  photo_camera
                </span>
              </div>
            </button>
          </section>

          {/* Side-by-Side Carbs / Fat / Protein Clay Gauges */}
          <section aria-label="Macronutrient breakdown" className="grid grid-cols-3 gap-gutter-md items-stretch">
            {/* Carbs */}
            <article className="clay-card bg-surface-container-lowest rounded-xl p-gutter-base flex flex-col justify-between gap-gutter-sm h-full">
              <div className="flex items-center justify-between">
                <span className="font-body text-[12px] leading-[16px] font-semibold text-on-surface-variant">
                  Carbs
                </span>
                <span className="w-2.5 h-2.5 rounded-full bg-secondary" aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-mono text-[22px] leading-[28px] tracking-[-0.25px] font-bold text-on-surface tabular-nums">
                  {consumed.carbs}g
                </span>
                <span className="font-body text-[12px] leading-[16px] font-medium text-on-surface-variant tabular-nums">
                  of {targets.carbs}g
                </span>
              </div>
              <div className="clay-well w-full h-2.5 rounded-full bg-surface-container-high overflow-hidden">
                <div
                  className="h-full rounded-full bg-secondary transition-all duration-300"
                  style={{ width: `${carbsPct}%` }}
                />
              </div>
            </article>

            {/* Fat */}
            <article className="clay-card bg-surface-container-lowest rounded-xl p-gutter-base flex flex-col justify-between gap-gutter-sm h-full">
              <div className="flex items-center justify-between">
                <span className="font-body text-[12px] leading-[16px] font-semibold text-on-surface-variant">
                  Fat
                </span>
                <span className="w-2.5 h-2.5 rounded-full bg-tertiary" aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-mono text-[22px] leading-[28px] tracking-[-0.25px] font-bold text-on-surface tabular-nums">
                  {consumed.fat}g
                </span>
                <span className="font-body text-[12px] leading-[16px] font-medium text-on-surface-variant tabular-nums">
                  of {targets.fat}g
                </span>
              </div>
              <div className="clay-well w-full h-2.5 rounded-full bg-surface-container-high overflow-hidden">
                <div
                  className="h-full rounded-full bg-tertiary transition-all duration-300"
                  style={{ width: `${fatPct}%` }}
                />
              </div>
            </article>

            {/* Protein */}
            <article className="clay-card bg-surface-container-lowest rounded-xl p-gutter-base flex flex-col justify-between gap-gutter-sm h-full">
              <div className="flex items-center justify-between">
                <span className="font-body text-[12px] leading-[16px] font-semibold text-on-surface-variant">
                  Protein
                </span>
                <span className="w-2.5 h-2.5 rounded-full bg-primary" aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-mono text-[22px] leading-[28px] tracking-[-0.25px] font-bold text-on-surface tabular-nums">
                  {consumed.protein}g
                </span>
                <span className="font-body text-[12px] leading-[16px] font-medium text-on-surface-variant tabular-nums">
                  of {targets.protein}g
                </span>
              </div>
              <div className="clay-well w-full h-2.5 rounded-full bg-surface-container-high overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${proteinPct}%` }}
                />
              </div>
            </article>
          </section>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
          {/* Daily Calorie Trend Chart Card */}
          <section aria-label="Daily calorie trend">
            <article className="clay-card bg-surface-container-lowest rounded-clay p-gutter-xl flex flex-col gap-gutter-base">
              <div className="flex items-center justify-between gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <h2 className="font-headline text-[18px] leading-[24px] font-bold text-on-surface">
                    Daily Calorie Trend
                  </h2>
                  <p className="font-body text-[12px] leading-[16px] font-medium text-on-surface-variant">
                    7-day intake vs. {targets.calories.toLocaleString()} kcal goal
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('analytics')}
                  className="px-gutter-md py-gutter-xs rounded-full bg-surface-container-low text-primary font-body text-[12px] leading-[16px] font-semibold min-h-[36px] shrink-0 hover:bg-surface-container transition-colors"
                >
                  Details
                </button>
              </div>

              {/* Sculpted Clay Bar Chart */}
              <div className="grid grid-cols-7 gap-gutter-sm items-end h-32 pt-gutter-sm">
                {last7Days.map((point, idx) => {
                  const isToday = idx === last7Days.length - 1;
                  const heightPct = Math.min(
                    100,
                    Math.max(16, Math.round((point.calories / maxChartCalories) * 100))
                  );
                  return (
                    <div
                      key={point.dateKey}
                      title={`${point.dayLabel}: ${point.calories.toLocaleString()} kcal`}
                      className="flex flex-col items-center gap-gutter-xs h-full justify-end"
                    >
                      <div
                        className={`w-full rounded-md transition-all duration-300 ${
                          isToday ? 'bg-primary-container clay-btn-primary' : 'bg-secondary-container'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                      <span
                        className={`font-mono text-[11px] leading-[14px] font-semibold ${
                          isToday ? 'text-primary' : 'text-on-surface-variant'
                        }`}
                      >
                        {point.shortLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            </article>
          </section>

          <HydrationTrackerCard />

          {/* Next Scheduled Taekwondo Meal */}
          {nextScheduledMeal && (
            <section aria-label="Next scheduled meal">
              <article className="clay-card bg-surface-container-lowest rounded-clay p-gutter-base flex items-center gap-gutter-base">
                <FoodImage
                  imageKey={nextScheduledMeal.imageKey}
                  customSrc={nextScheduledMeal.customImageDataUrl}
                  alt={nextScheduledMeal.title}
                  className="w-20 h-20 rounded-lg object-cover shrink-0"
                />
                <div className="flex flex-col gap-gutter-xs flex-1 min-w-0">
                  <span className="font-body text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-secondary">
                    {nextScheduledMeal.timingLabel}
                  </span>
                  <h3 className="font-headline text-[16px] leading-[22px] font-semibold text-on-surface truncate">
                    {nextScheduledMeal.title}
                  </h3>
                  <p className="font-mono text-[12px] leading-[16px] font-medium text-on-surface-variant tabular-nums">
                    {nextScheduledMeal.calories} kcal · {nextScheduledMeal.carbs}g C ·{' '}
                    {nextScheduledMeal.fat}g F
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('diet-plan')}
                  aria-label="View diet plan"
                  className="w-11 h-11 rounded-full bg-surface-container-low text-primary flex items-center justify-center shrink-0 hover:bg-surface-container transition-colors"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              </article>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
