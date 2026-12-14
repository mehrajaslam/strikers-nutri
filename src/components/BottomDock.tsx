import type { AppTab } from '../types/nutrition';

interface BottomDockProps {
  activeTab: AppTab;
  onNavigate: (tab: AppTab) => void;
}

export function BottomDock({ activeTab, onNavigate }: BottomDockProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[350px] sm:w-[376px] z-30"
    >
      <div className="clay-dock bg-surface-container-lowest rounded-full px-gutter-base py-gutter-sm flex items-center justify-between">
        <button
          type="button"
          onClick={() => onNavigate('today')}
          aria-current={activeTab === 'today' ? 'page' : undefined}
          className={`flex flex-col items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full min-h-[44px] justify-center transition-colors duration-100 whitespace-nowrap shrink-0 ${
            activeTab === 'today'
              ? 'bg-surface-variant text-primary'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <span
            className="material-symbols-outlined text-[22px]"
            style={activeTab === 'today' ? { fontVariationSettings: "'FILL' 1" } : undefined}
            aria-hidden="true"
          >
            home
          </span>
          <span className="font-body text-[11px] leading-[14px] font-semibold tracking-[0.3px]">
            Today
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('diet-plan')}
          aria-current={activeTab === 'diet-plan' ? 'page' : undefined}
          className={`flex flex-col items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full min-h-[44px] justify-center transition-colors duration-100 whitespace-nowrap shrink-0 ${
            activeTab === 'diet-plan'
              ? 'bg-surface-variant text-primary'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <span
            className="material-symbols-outlined text-[22px]"
            style={activeTab === 'diet-plan' ? { fontVariationSettings: "'FILL' 1" } : undefined}
            aria-hidden="true"
          >
            restaurant_menu
          </span>
          <span className="font-body text-[11px] leading-[14px] font-semibold tracking-[0.3px]">
            Diet Plan
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('scan')}
          aria-label="Scan Food"
          aria-current={activeTab === 'scan' ? 'page' : undefined}
          className="clay-fab -mt-6 w-14 h-14 rounded-full bg-primary text-on-primary flex items-center justify-center transition-transform duration-100 ease-out active:scale-95 shrink-0"
        >
          <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
            photo_camera
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('analytics')}
          aria-current={activeTab === 'analytics' ? 'page' : undefined}
          className={`flex flex-col items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full min-h-[44px] justify-center transition-colors duration-100 whitespace-nowrap shrink-0 ${
            activeTab === 'analytics'
              ? 'bg-surface-variant text-primary'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <span
            className="material-symbols-outlined text-[22px]"
            style={activeTab === 'analytics' ? { fontVariationSettings: "'FILL' 1" } : undefined}
            aria-hidden="true"
          >
            bar_chart
          </span>
          <span className="font-body text-[11px] leading-[14px] font-semibold tracking-[0.3px]">
            Analytics
          </span>
        </button>
      </div>
    </nav>
  );
}
