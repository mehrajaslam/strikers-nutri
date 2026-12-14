import { useMemo, useState } from 'react';
import { useNutrition } from '../context/NutritionContext';
import { getElectrolyteStatus } from '../data/seedData';

interface AnalyticsViewProps {
  onOpenProfile: () => void;
}

type RangeOption = '7D' | '14D' | '30D';

export function AnalyticsView({ onOpenProfile }: AnalyticsViewProps) {
  const { profile, targets, analyticsSeries, adjustHydration, adjustElectrolytes } = useNutrition();
  const [range, setRange] = useState<RangeOption>('7D');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const sliceCount = range === '7D' ? 7 : range === '14D' ? 14 : 30;
  const visibleSeries = useMemo(
    () => analyticsSeries.slice(-sliceCount),
    [analyticsSeries, sliceCount]
  );

  const avgCalories = useMemo(() => {
    const total = visibleSeries.reduce((acc, p) => acc + p.calories, 0);
    return Math.round(total / Math.max(1, visibleSeries.length));
  }, [visibleSeries]);

  const deltaVsGoal = avgCalories - targets.calories;

  // Compute macro percentages from the visible period
  const macroPercentages = useMemo(() => {
    const totals = visibleSeries.reduce(
      (acc, p) => ({
        carbs: acc.carbs + p.carbs * 4,
        protein: acc.protein + p.protein * 4,
        fat: acc.fat + p.fat * 9,
      }),
      { carbs: 0, protein: 0, fat: 0 }
    );
    const sum = Math.max(1, totals.carbs + totals.protein + totals.fat);
    const carbsPct = Math.round((totals.carbs / sum) * 100);
    const proteinPct = Math.round((totals.protein / sum) * 100);
    const fatPct = Math.max(0, 100 - carbsPct - proteinPct);
    return { carbsPct, proteinPct, fatPct };
  }, [visibleSeries]);

  // Build SVG polyline/smooth curve points
  const chartGeom = useMemo(() => {
    const width = 320;
    const padX = 10;
    const minY = 20;
    const maxY = 102;
    const baselineY = 112;

    const values = visibleSeries.map((p) => p.calories);
    const minVal = Math.min(...values, targets.calories) - 250;
    const maxVal = Math.max(...values, targets.calories) + 200;
    const span = Math.max(400, maxVal - minVal);

    const points = visibleSeries.map((p, idx) => {
      const x =
        visibleSeries.length === 1
          ? width / 2
          : padX + (idx / (visibleSeries.length - 1)) * (width - padX * 2);
      const norm = (p.calories - minVal) / span;
      const y = maxY - norm * (maxY - minY);
      return { x, y, point: p };
    });

    const targetNorm = (targets.calories - minVal) / span;
    const targetY = maxY - targetNorm * (maxY - minY);

    let linePath = '';
    if (points.length > 0) {
      linePath = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
      for (let i = 1; i < points.length; i++) {
        const prev = points[i - 1];
        const curr = points[i];
        const cx = ((prev.x + curr.x) / 2).toFixed(1);
        linePath += ` C ${cx} ${prev.y.toFixed(1)}, ${cx} ${curr.y.toFixed(1)}, ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
      }
    }

    const areaPath =
      points.length > 0
        ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${baselineY} L ${points[0].x.toFixed(1)} ${baselineY} Z`
        : '';

    return { points, linePath, areaPath, targetY };
  }, [visibleSeries, targets.calories]);

  // SVG Ring circumferences for r=38 -> C = 2*pi*38 ≈ 238.76
  const C = 238.76;
  const carbsDash = (macroPercentages.carbsPct / 100) * C;
  const proteinDash = (macroPercentages.proteinPct / 100) * C;
  const fatDash = (macroPercentages.fatPct / 100) * C;

  const activePoint =
    selectedIndex !== null && chartGeom.points[selectedIndex]
      ? chartGeom.points[selectedIndex].point
      : null;

  const weightMargin = (profile.targetWeightKg - profile.currentWeightKg).toFixed(1);

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Header */}
      <header className="flex items-center justify-between gap-gutter-md flex-wrap">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-body text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-on-surface-variant">
            Performance Metrics
          </span>
          <h1 className="font-headline text-[22px] leading-[28px] tracking-[-0.15px] font-bold text-on-surface">
            Calorie Analytics
          </h1>
        </div>

        {/* Timeframe Pills */}
        <div className="clay-well flex items-center gap-gutter-xs p-gutter-xs rounded-full bg-surface-container-high">
          {(['7D', '14D', '30D'] as RangeOption[]).map((r) => {
            const active = range === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setRange(r);
                  setSelectedIndex(null);
                }}
                className={`px-gutter-md py-gutter-xs rounded-full font-mono text-[12px] leading-[16px] font-medium min-h-[36px] transition-all ${
                  active
                    ? 'clay-pill-active bg-surface-container-lowest text-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {r}
              </button>
            );
          })}
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Hero Daily Calorie Intake vs Target Chart */}
        <section aria-label="Daily calorie analytics chart" className="lg:col-span-7">
          <article className="clay-card bg-surface-container-lowest rounded-clay p-gutter-xl flex flex-col gap-gutter-base">
            <div className="flex items-baseline justify-between gap-gutter-sm flex-wrap">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-body text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-on-surface-variant">
                  {activePoint ? `${activePoint.dayLabel} (${activePoint.dateKey})` : 'Daily Average'}
                </span>
                <span className="font-headline text-[32px] leading-[38px] tracking-[-0.5px] font-extrabold text-on-surface tabular-nums">
                  {(activePoint ? activePoint.calories : avgCalories).toLocaleString()} kcal
                </span>
              </div>
              <span
                className={`px-gutter-md py-gutter-xs rounded-full font-mono text-[12px] leading-[16px] font-medium tabular-nums shrink-0 ${
                  deltaVsGoal <= 0
                    ? 'bg-secondary-container text-on-secondary-container'
                    : 'bg-error-container text-on-error-container'
                }`}
              >
                {deltaVsGoal > 0 ? `+${deltaVsGoal}` : deltaVsGoal} vs goal
              </span>
            </div>

            {/* Smooth SVG Area + Line Chart */}
            <div className="w-full pt-gutter-sm">
              <svg
                viewBox="0 0 320 125"
                className="w-full h-40 overflow-visible"
                role="img"
                aria-label="Daily calories trend line chart"
              >
                <defs>
                  <linearGradient id="clayAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#C24D2C" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#C24D2C" stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                {/* Target dashed line */}
                <line
                  x1="0"
                  y1={chartGeom.targetY}
                  x2="320"
                  y2={chartGeom.targetY}
                  stroke="#006B5C"
                  strokeWidth="1.5"
                  strokeDasharray="5 5"
                  opacity="0.6"
                />

                {/* Area fill */}
                <path d={chartGeom.areaPath} fill="url(#clayAreaGrad)" />

                {/* Smooth curve */}
                <path
                  d={chartGeom.linePath}
                  fill="none"
                  stroke="#A13516"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />

                {/* Interactive Data points */}
                {chartGeom.points.map((pt, idx) => {
                  const showDot =
                    range === '7D' ||
                    idx === 0 ||
                    idx === chartGeom.points.length - 1 ||
                    idx % (range === '14D' ? 2 : 5) === 0 ||
                    selectedIndex === idx;
                  if (!showDot) return null;
                  const isHighlighted =
                    selectedIndex === idx ||
                    (selectedIndex === null && idx === chartGeom.points.length - 1);
                  return (
                    <circle
                      key={pt.point.dateKey}
                      cx={pt.x}
                      cy={pt.y}
                      r={isHighlighted ? 5.5 : 4}
                      fill={isHighlighted ? '#A13516' : '#FFFFFF'}
                      stroke={isHighlighted ? '#FFFFFF' : '#A13516'}
                      strokeWidth={isHighlighted ? 2.5 : 2.5}
                      className="cursor-pointer"
                      onClick={() => setSelectedIndex(idx === selectedIndex ? null : idx)}
                    />
                  );
                })}
              </svg>

              <div className="flex items-center justify-between px-gutter-xs text-on-surface-variant">
                {visibleSeries.length >= 5 && (
                  <>
                    <span className="font-mono text-[11px] leading-[14px] font-semibold">
                      {visibleSeries[0].dayLabel}
                    </span>
                    <span className="font-mono text-[11px] leading-[14px] font-semibold">
                      {visibleSeries[Math.floor(visibleSeries.length * 0.25)].dayLabel}
                    </span>
                    <span className="font-mono text-[11px] leading-[14px] font-semibold text-primary">
                      {visibleSeries[Math.floor(visibleSeries.length * 0.5)].dayLabel} (
                      {visibleSeries[Math.floor(visibleSeries.length * 0.5)].calories.toLocaleString()}
                      )
                    </span>
                    <span className="font-mono text-[11px] leading-[14px] font-semibold">
                      {visibleSeries[Math.floor(visibleSeries.length * 0.75)].dayLabel}
                    </span>
                    <span className="font-mono text-[11px] leading-[14px] font-semibold">
                      {visibleSeries[visibleSeries.length - 1].dayLabel}
                    </span>
                  </>
                )}
              </div>
            </div>
          </article>
        </section>

        <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
          {/* Macro Distribution Card */}
          <section aria-label="Macro distribution">
            <article className="clay-card bg-surface-container-lowest rounded-clay p-gutter-xl flex flex-col gap-gutter-base">
              <h2 className="font-headline text-[18px] leading-[24px] font-bold text-on-surface">
                Macro Distribution
              </h2>
              <div className="flex items-center gap-gutter-xl">
                <svg
                  viewBox="0 0 100 100"
                  className="w-24 h-24 shrink-0"
                  role="img"
                  aria-label="Macro split ring"
                >
                  <circle cx="50" cy="50" r="38" fill="none" stroke="#F3E6DB" strokeWidth="14" />
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    fill="none"
                    stroke="#006B5C"
                    strokeWidth="14"
                    strokeDasharray={`${Math.max(0, carbsDash - 4)} ${C}`}
                    strokeDashoffset="0"
                    transform="rotate(-90 50 50)"
                    strokeLinecap="round"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    fill="none"
                    stroke="#A13516"
                    strokeWidth="14"
                    strokeDasharray={`${Math.max(0, proteinDash - 4)} ${C}`}
                    strokeDashoffset={-carbsDash}
                    transform="rotate(-90 50 50)"
                    strokeLinecap="round"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    fill="none"
                    stroke="#00627E"
                    strokeWidth="14"
                    strokeDasharray={`${Math.max(0, fatDash - 4)} ${C}`}
                    strokeDashoffset={-(carbsDash + proteinDash)}
                    transform="rotate(-90 50 50)"
                    strokeLinecap="round"
                  />
                </svg>

                <div className="flex flex-col gap-gutter-sm flex-1">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-gutter-xs font-body text-[14px] text-on-surface">
                      <span className="w-2.5 h-2.5 rounded-full bg-secondary" aria-hidden="true" />
                      <span>Carbs</span>
                    </span>
                    <span className="font-mono text-[14px] font-semibold text-on-surface tabular-nums">
                      {macroPercentages.carbsPct}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-gutter-xs font-body text-[14px] text-on-surface">
                      <span className="w-2.5 h-2.5 rounded-full bg-primary" aria-hidden="true" />
                      <span>Protein</span>
                    </span>
                    <span className="font-mono text-[14px] font-semibold text-on-surface tabular-nums">
                      {macroPercentages.proteinPct}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-gutter-xs font-body text-[14px] text-on-surface">
                      <span className="w-2.5 h-2.5 rounded-full bg-tertiary" aria-hidden="true" />
                      <span>Fat</span>
                    </span>
                    <span className="font-mono text-[14px] font-semibold text-on-surface tabular-nums">
                      {macroPercentages.fatPct}%
                    </span>
                  </div>
                </div>
              </div>
            </article>
          </section>

          {/* Weigh-In & Hydration Readiness */}
          <section
            aria-label="Weigh-in and hydration readiness"
            className="grid grid-cols-2 gap-gutter-md items-stretch"
          >
            <button
              type="button"
              onClick={onOpenProfile}
              className="text-left clay-card bg-surface-container-lowest rounded-xl p-gutter-base flex flex-col justify-between gap-gutter-sm h-full hover:bg-surface-container-low transition-colors"
            >
              <span className="font-body text-[12px] leading-[16px] font-semibold text-on-surface-variant">
                Weigh-In Weight
              </span>
              <span className="font-headline text-[22px] leading-[28px] font-bold text-on-surface tabular-nums">
                {profile.currentWeightKg.toFixed(1)} kg
              </span>
              <span
                className={`font-body text-[12px] leading-[16px] font-medium ${
                  Number(weightMargin) >= 0 ? 'text-secondary' : 'text-error'
                }`}
              >
                {Number(weightMargin) >= 0
                  ? `${weightMargin} kg under limit`
                  : `${Math.abs(Number(weightMargin)).toFixed(1)} kg over limit`}
              </span>
            </button>

            <div className="clay-card bg-surface-container-lowest rounded-xl p-gutter-base flex flex-col justify-between gap-gutter-sm h-full">
              <div className="flex items-center justify-between gap-gutter-xs">
                <span className="font-body text-[12px] leading-[16px] font-semibold text-on-surface-variant">
                  Hydration
                </span>
                <button
                  type="button"
                  onClick={() => void adjustHydration(0.25)}
                  aria-label="Add 250 ml cup of water"
                  className="px-gutter-sm py-0.5 rounded-full bg-surface-container-low text-tertiary font-mono text-[11px] font-semibold hover:bg-surface-container transition-colors"
                >
                  +1 Cup
                </button>
              </div>
              <span className="font-headline text-[22px] leading-[28px] font-bold text-on-surface tabular-nums">
                {profile.hydrationLiters.toFixed(1)} L
              </span>
              <div className="flex items-center justify-between gap-gutter-xs">
                <span className="font-body text-[12px] leading-[16px] font-medium text-tertiary truncate">
                  {getElectrolyteStatus(profile.electrolyteServings, profile.dayMode).label}
                </span>
                <button
                  type="button"
                  onClick={() => void adjustElectrolytes(1)}
                  aria-label="Add electrolyte pack"
                  className="font-mono text-[11px] font-semibold text-primary hover:underline shrink-0"
                >
                  +Pack
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
