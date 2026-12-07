import React, { useState, useEffect, Suspense, lazy } from 'react';
import AppShell from './components/layout/AppShell';
import ErrorBoundary from './components/common/ErrorBoundary';
import LoadingSkeleton from './components/common/LoadingSkeleton';
import { PreferencesProvider, usePreferences } from './store/preferences';

const HomePage = lazy(() => import('./pages/HomePage'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));
const LiveTimingPage = lazy(() => import('./pages/LiveTimingPage'));
const ReplayStudioPage = lazy(() => import('./pages/ReplayStudioPage'));
const StandingsPage = lazy(() => import('./pages/StandingsPage'));
const CalendarPage = lazy(() => import('./pages/CalendarPage'));
const TeamsPage = lazy(() => import('./pages/TeamsPage'));
const CircuitsPage = lazy(() => import('./pages/CircuitsPage'));
const StrategyToolsPage = lazy(() => import('./pages/StrategyToolsPage'));
const NewsPage = lazy(() => import('./pages/NewsPage'));
const F1GuidePage = lazy(() => import('./pages/F1GuidePage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const RaceAnalysisPage = lazy(() => import('./pages/RaceAnalysisPage'));
const TelemetryPage = lazy(() => import('./pages/TelemetryPage'));

const TAB_TO_PATH = {
  home: '/',
  analytics: '/analytics',
  live: '/live',
  replay: '/replay',
  standings: '/standings',
  stats: '/standings',
  calendar: '/calendar',
  teams: '/teams',
  circuits: '/circuits',
  strategy: '/strategy',
  analysis: '/analysis',
  telemetry: '/telemetry',
  news: '/news',
  guide: '/guide',
  settings: '/settings',
};

const PATH_TO_TAB = Object.entries(TAB_TO_PATH).reduce((acc, [tab, path]) => {
  if (!acc[path]) acc[path] = tab;
  return acc;
}, {});

function resolveTabFromUrl() {
  if (typeof window === 'undefined') return 'home';
  const cleanPath = window.location.pathname.replace(/\/+$/, '') || '/';
  return PATH_TO_TAB[cleanPath] || 'home';
}

function PitwallShellRouter() {
  const [activeTab, setActiveTab] = useState(resolveTabFromUrl);
  const { theme, toggleTheme } = usePreferences();

  useEffect(() => {
    const onPopState = () => {
      setActiveTab(resolveTabFromUrl());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleNavigate = (tabId) => {
    const targetTab = TAB_TO_PATH[tabId] ? tabId : 'home';
    const targetPath = TAB_TO_PATH[targetTab] || '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({ tab: targetTab }, '', targetPath);
    }
    setActiveTab(targetTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderActiveView = () => {
    switch (activeTab) {
      case 'home':
        return <HomePage onNavigate={handleNavigate} theme={theme} />;
      case 'analytics':
        return <AnalyticsPage onNavigate={handleNavigate} theme={theme} />;
      case 'live':
        return <LiveTimingPage onNavigate={handleNavigate} theme={theme} />;
      case 'replay':
        return <ReplayStudioPage onNavigate={handleNavigate} theme={theme} />;
      case 'standings':
      case 'stats':
        return <StandingsPage onNavigate={handleNavigate} theme={theme} />;
      case 'calendar':
        return <CalendarPage onNavigate={handleNavigate} theme={theme} />;
      case 'teams':
        return <TeamsPage onNavigate={handleNavigate} theme={theme} />;
      case 'circuits':
        return <CircuitsPage onNavigate={handleNavigate} theme={theme} />;
      case 'strategy':
        return <StrategyToolsPage onNavigate={handleNavigate} theme={theme} />;
      case 'analysis':
        return <RaceAnalysisPage onNavigate={handleNavigate} theme={theme} />;
      case 'telemetry':
        return <TelemetryPage onNavigate={handleNavigate} theme={theme} />;
      case 'news':
        return <NewsPage onNavigate={handleNavigate} theme={theme} />;
      case 'guide':
        return <F1GuidePage onNavigate={handleNavigate} theme={theme} />;
      case 'settings':
        return <SettingsPage onNavigate={handleNavigate} theme={theme} />;
      default:
        return <HomePage onNavigate={handleNavigate} theme={theme} />;
    }
  };

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={handleNavigate}
      theme={theme}
      onToggleTheme={toggleTheme}
    >
      <ErrorBoundary key={activeTab}>
        <Suspense fallback={<LoadingSkeleton type="card" rows={4} />}>
          {renderActiveView()}
        </Suspense>
      </ErrorBoundary>
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PreferencesProvider>
        <PitwallShellRouter />
      </PreferencesProvider>
    </ErrorBoundary>
  );
}
