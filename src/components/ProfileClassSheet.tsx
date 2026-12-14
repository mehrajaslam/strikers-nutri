import { useState } from 'react';
import { WEIGHT_CLASS_CONFIG } from '../data/seedData';
import { useNutrition } from '../context/NutritionContext';
import type { WeightClass } from '../types/nutrition';

interface ProfileClassSheetProps {
  open: boolean;
  onClose: () => void;
}

const CLASSES: WeightClass[] = ['-58kg Class', '-68kg Class', '-80kg Class', '+80kg Class'];

export function ProfileClassSheet({ open, onClose }: ProfileClassSheetProps) {
  const {
    profile,
    user,
    syncing,
    syncError,
    setWeightClass,
    updateReadiness,
    signInWithGoogle,
    signOutAccount,
  } = useNutrition();

  const [nameInput, setNameInput] = useState(profile.athleteName);
  const [weightInput, setWeightInput] = useState(String(profile.currentWeightKg));
  const [burnInput, setBurnInput] = useState(String(profile.sparringBurnKcal));
  const [hydrationInput, setHydrationInput] = useState(String(profile.hydrationLiters));
  const [electrolyteInput, setElectrolyteInput] = useState(String(profile.electrolyteServings));
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await updateReadiness({
        athleteName: nameInput,
        currentWeightKg: parseFloat(weightInput) || profile.currentWeightKg,
        sparringBurnKcal: parseFloat(burnInput) || profile.sparringBurnKcal,
        hydrationLiters: parseFloat(hydrationInput) || profile.hydrationLiters,
        electrolyteServings: parseInt(electrolyteInput, 10) || 0,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-sheet-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-on-surface/35 p-0 sm:p-gutter-base"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[440px] clay-card bg-surface-container-lowest rounded-t-clay sm:rounded-clay p-gutter-xl flex flex-col gap-gutter-base max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-body text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-secondary">
              Athlete Readiness &amp; Sync
            </span>
            <h2
              id="profile-sheet-title"
              className="font-headline text-[18px] leading-[24px] font-bold text-on-surface"
            >
              Division &amp; Weigh-In Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close athlete settings"
            className="clay-pill-active inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface-container-low text-on-surface"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        {/* Weight Class Selector */}
        <div className="flex flex-col gap-gutter-sm">
          <span className="font-body text-[12px] font-semibold text-on-surface-variant">
            Taekwondo Division
          </span>
          <div className="grid grid-cols-2 gap-gutter-sm">
            {CLASSES.map((wc) => {
              const active = profile.weightClass === wc;
              const cfg = WEIGHT_CLASS_CONFIG[wc];
              return (
                <button
                  key={wc}
                  type="button"
                  onClick={() => void setWeightClass(wc)}
                  className={`px-gutter-base py-gutter-sm rounded-xl text-left transition-all min-h-[44px] flex items-center justify-between ${
                    active
                      ? 'clay-pill-active bg-surface-variant text-primary font-semibold'
                      : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                  }`}
                >
                  <span className="font-body text-[13px] whitespace-nowrap">{wc}</span>
                  <span className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                    {cfg.trainingKcal} kcal
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Athlete & Readiness Inputs */}
        <form onSubmit={handleSave} className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-body text-[12px] font-semibold text-on-surface-variant">
              Athlete Name
            </span>
            <input
              type="text"
              maxLength={80}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="clay-well w-full rounded-md bg-surface-container-high px-gutter-base py-gutter-sm font-body text-[14px] text-on-surface"
            />
          </label>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-body text-[11px] font-semibold text-on-surface-variant">
                Weigh-in (kg)
              </span>
              <input
                type="number"
                step="0.1"
                min="30"
                max="200"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                className="clay-well w-full rounded-md bg-surface-container-high px-gutter-md py-gutter-sm font-mono text-[14px] text-on-surface tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-body text-[11px] font-semibold text-on-surface-variant">
                Spar Burn
              </span>
              <input
                type="number"
                step="10"
                min="0"
                max="5000"
                value={burnInput}
                onChange={(e) => setBurnInput(e.target.value)}
                className="clay-well w-full rounded-md bg-surface-container-high px-gutter-md py-gutter-sm font-mono text-[14px] text-on-surface tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-body text-[11px] font-semibold text-on-surface-variant">
                Water (L)
              </span>
              <input
                type="number"
                step="0.1"
                min="0"
                max="15"
                value={hydrationInput}
                onChange={(e) => setHydrationInput(e.target.value)}
                className="clay-well w-full rounded-md bg-surface-container-high px-gutter-md py-gutter-sm font-mono text-[14px] text-on-surface tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-body text-[11px] font-semibold text-on-surface-variant">
                Electrolytes
              </span>
              <input
                type="number"
                step="1"
                min="0"
                max="20"
                value={electrolyteInput}
                onChange={(e) => setElectrolyteInput(e.target.value)}
                className="clay-well w-full rounded-md bg-surface-container-high px-gutter-md py-gutter-sm font-mono text-[14px] text-on-surface tabular-nums"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="clay-btn-primary w-full py-gutter-md px-gutter-xl rounded-md bg-primary text-on-primary font-body text-[14px] font-semibold min-h-[44px] transition-transform duration-100 active:scale-95 disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Readiness'}
          </button>
        </form>

        {/* Cloud Sync / Google Auth */}
        <div className="bg-surface-container-low rounded-xl p-gutter-base flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs min-w-0">
              <span className="font-body text-[13px] font-semibold text-on-surface">
                {user ? 'Cloud Sync Active' : 'Cloud Backup'}
              </span>
              <span className="font-body text-[12px] text-on-surface-variant truncate">
                {user
                  ? user.email || 'Signed in with Google'
                  : 'Sign in with Google to save logs across devices.'}
              </span>
            </div>
            {user ? (
              <button
                type="button"
                onClick={() => void signOutAccount()}
                className="px-gutter-base py-gutter-sm rounded-full bg-surface-container-lowest text-on-surface font-body text-[12px] font-semibold clay-pill-active min-h-[40px] shrink-0"
              >
                Sign out
              </button>
            ) : (
              <button
                type="button"
                disabled={syncing}
                onClick={() => void signInWithGoogle()}
                className="px-gutter-base py-gutter-sm rounded-full bg-secondary text-on-secondary font-body text-[12px] font-semibold min-h-[40px] shrink-0"
              >
                {syncing ? 'Syncing...' : 'Sign in'}
              </button>
            )}
          </div>
          {syncError && (
            <p className="font-body text-[12px] text-error break-words">{syncError}</p>
          )}
        </div>
      </div>
    </div>
  );
}
