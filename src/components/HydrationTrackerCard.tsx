import { useNutrition } from '../context/NutritionContext';
import { getElectrolyteStatus } from '../data/seedData';

export function HydrationTrackerCard() {
  const { profile, adjustHydration, adjustElectrolytes, updateReadiness } = useNutrition();

  const hydrationGoal = profile.dayMode === 'training' ? profile.hydrationGoalLiters : 2.4;
  const hydrationPct = Math.min(100, Math.round((profile.hydrationLiters / hydrationGoal) * 100));
  const totalCups = Math.round(hydrationGoal / 0.25);
  const filledCups = Math.min(totalCups, Math.round(profile.hydrationLiters / 0.25));

  const electrolyte = getElectrolyteStatus(profile.electrolyteServings, profile.dayMode);

  const statusToneClasses =
    electrolyte.tone === 'optimal'
      ? 'bg-secondary-container text-on-secondary-container'
      : electrolyte.tone === 'low'
        ? 'bg-surface-variant text-primary'
        : 'bg-error-container text-on-error-container';

  const statusIcon =
    electrolyte.tone === 'optimal'
      ? 'check_circle'
      : electrolyte.tone === 'low'
        ? 'bolt'
        : 'warning';

  return (
    <section aria-label="Daily water intake and electrolyte tracker">
      <article className="clay-card bg-surface-container-lowest rounded-clay p-gutter-xl flex flex-col gap-gutter-base">
        {/* Top Row: Volume & Cup Summary */}
        <div className="flex items-baseline justify-between gap-gutter-sm flex-wrap">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-body text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-on-surface-variant">
              Daily Water &amp; Electrolytes
            </span>
            <div className="flex items-baseline gap-gutter-xs">
              <span className="font-headline text-[26px] leading-[32px] tracking-[-0.25px] font-extrabold text-tertiary tabular-nums">
                {profile.hydrationLiters.toFixed(2).replace(/\.00$/, '.0')} L
              </span>
              <span className="font-mono text-[13px] leading-[18px] font-semibold text-on-surface-variant tabular-nums">
                / {hydrationGoal.toFixed(1)} L
              </span>
            </div>
          </div>

          <span className="px-gutter-md py-gutter-xs rounded-full bg-surface-container-low text-tertiary font-mono text-[12px] leading-[16px] font-medium tabular-nums shrink-0">
            {filledCups}/{totalCups} cups
          </span>
        </div>

        {/* Claymorphic Water Progress Track */}
        <div className="clay-well w-full h-3.5 rounded-full bg-surface-container-high p-0.5 overflow-hidden">
          <div
            className="h-full rounded-full bg-tertiary transition-all duration-300 ease-out"
            style={{ width: `${hydrationPct}%` }}
          />
        </div>

        {/* Interactive 250ml Cup Tap Grid */}
        <div className="flex items-center justify-between gap-1.5" role="group" aria-label="250 milliliter water cups">
          {Array.from({ length: totalCups }).map((_, idx) => {
            const cupNumber = idx + 1;
            const isFilled = cupNumber <= filledCups;
            return (
              <button
                key={cupNumber}
                type="button"
                onClick={() =>
                  void updateReadiness({
                    hydrationLiters: Number((cupNumber * 0.25).toFixed(2)),
                  })
                }
                aria-label={`Set water intake to ${cupNumber} ${cupNumber === 1 ? 'cup' : 'cups'} (${(
                  cupNumber * 0.25
                ).toFixed(2)} L)`}
                aria-pressed={isFilled}
                className={`flex-1 h-9 rounded-sm flex items-center justify-center transition-all duration-100 active:scale-95 ${
                  isFilled
                    ? 'bg-tertiary text-on-tertiary shadow-sm'
                    : 'bg-surface-container-high text-on-surface-variant/60 hover:bg-surface-dim'
                }`}
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  {isFilled ? 'water_full' : 'water_drop'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Quick-Add Cup Controls */}
        <div className="grid grid-cols-3 gap-gutter-sm">
          <button
            type="button"
            onClick={() => void adjustHydration(0.25)}
            className="clay-pill-active min-h-[44px] px-gutter-sm py-gutter-sm rounded-md bg-surface-container-low text-tertiary font-body text-[12px] font-semibold flex items-center justify-center gap-gutter-xs hover:bg-surface-container transition-transform duration-100 active:scale-95 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              local_drink
            </span>
            <span>+1 Cup</span>
          </button>

          <button
            type="button"
            onClick={() => void adjustHydration(0.5)}
            className="clay-pill-active min-h-[44px] px-gutter-sm py-gutter-sm rounded-md bg-tertiary text-on-tertiary font-body text-[12px] font-semibold flex items-center justify-center gap-gutter-xs transition-transform duration-100 active:scale-95 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              water_bottle
            </span>
            <span>+500 ml</span>
          </button>

          <button
            type="button"
            disabled={profile.hydrationLiters <= 0}
            onClick={() => void adjustHydration(-0.25)}
            aria-label="Remove 250 ml cup"
            className="min-h-[44px] px-gutter-sm py-gutter-sm rounded-md bg-surface-container-high text-on-surface-variant font-body text-[12px] font-semibold flex items-center justify-center gap-gutter-xs hover:bg-surface-dim transition-colors disabled:opacity-45 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              remove
            </span>
            <span>250 ml</span>
          </button>
        </div>

        {/* Taekwondo Session Electrolyte Status */}
        <div className="bg-surface-container-low rounded-xl p-gutter-base flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-xs min-w-0">
              <span
                className="material-symbols-outlined text-[18px] text-primary shrink-0"
                aria-hidden="true"
              >
                bolt
              </span>
              <span className="font-body text-[13px] font-semibold text-on-surface truncate">
                Session Electrolytes
              </span>
            </div>

            <span
              className={`inline-flex items-center gap-1 px-gutter-md py-gutter-xs rounded-full font-body text-[11px] font-semibold whitespace-nowrap shrink-0 ${statusToneClasses}`}
            >
              <span
                className="material-symbols-outlined text-[14px]"
                style={
                  electrolyte.tone === 'optimal'
                    ? { fontVariationSettings: "'FILL' 1" }
                    : undefined
                }
                aria-hidden="true"
              >
                {statusIcon}
              </span>
              <span>{electrolyte.label}</span>
            </span>
          </div>

          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-mono text-[12px] leading-[16px] font-medium text-on-surface-variant tabular-nums">
              {electrolyte.detail}
            </span>

            <div className="flex items-center gap-gutter-xs shrink-0">
              <button
                type="button"
                disabled={profile.electrolyteServings <= 0}
                onClick={() => void adjustElectrolytes(-1)}
                aria-label="Decrease electrolyte serving"
                className="w-9 h-9 rounded-full bg-surface-container-lowest text-on-surface-variant flex items-center justify-center clay-pill-active disabled:opacity-40 transition-transform duration-100 active:scale-95"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  remove
                </span>
              </button>
              <button
                type="button"
                onClick={() => void adjustElectrolytes(1)}
                aria-label="Add electrolyte serving for training session"
                className="h-9 px-gutter-md rounded-full bg-surface-container-lowest text-primary font-body text-[12px] font-semibold inline-flex items-center gap-1 clay-pill-active transition-transform duration-100 active:scale-95 whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  add
                </span>
                <span>Pack</span>
              </button>
            </div>
          </div>
        </div>
      </article>
    </section>
  );
}
