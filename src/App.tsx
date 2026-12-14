import { useEffect, useState } from 'react';
import { BottomDock } from './components/BottomDock';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProfileClassSheet } from './components/ProfileClassSheet';
import { NutritionProvider } from './context/NutritionContext';
import type { AppTab } from './types/nutrition';
import { AnalyticsView } from './views/AnalyticsView';
import { DietPlanView } from './views/DietPlanView';
import { ScanFoodView } from './views/ScanFoodView';
import { TodayView } from './views/TodayView';

function parseHashTab(): AppTab {
  const hash = window.location.hash.replace('#', '');
  if (hash === 'diet-plan' || hash === 'scan' || hash === 'analytics' || hash === 'today') {
    return hash;
  }
  return 'today';
}

function StrikersAppShell() {
  const [activeTab, setActiveTab] = useState<AppTab>(() => parseHashTab());
  const [profileSheetOpen, setProfileSheetOpen] = useState(false);

  useEffect(() => {
    const onHashChange = () => setActiveTab(parseHashTab());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  function navigateTo(tab: AppTab) {
    setActiveTab(tab);
    window.location.hash = tab;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="min-h-screen w-full bg-surface text-on-surface">
      <div
        className={`min-h-screen max-w-[430px] md:max-w-[780px] lg:max-w-[1040px] mx-auto bg-surface flex flex-col px-page-margin pt-gutter-xl ${
          activeTab === 'scan' ? 'pb-gutter-xl' : 'pb-28'
        }`}
      >
        {activeTab === 'today' && (
          <TodayView
            onNavigate={navigateTo}
            onOpenProfile={() => setProfileSheetOpen(true)}
          />
        )}
        {activeTab === 'diet-plan' && (
          <DietPlanView onOpenProfile={() => setProfileSheetOpen(true)} />
        )}
        {activeTab === 'scan' && <ScanFoodView onNavigate={navigateTo} />}
        {activeTab === 'analytics' && (
          <AnalyticsView onOpenProfile={() => setProfileSheetOpen(true)} />
        )}
      </div>

      {activeTab !== 'scan' && (
        <BottomDock activeTab={activeTab} onNavigate={navigateTo} />
      )}

      <ProfileClassSheet
        open={profileSheetOpen}
        onClose={() => setProfileSheetOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <NutritionProvider>
        <StrikersAppShell />
      </NutritionProvider>
    </ErrorBoundary>
  );
}
