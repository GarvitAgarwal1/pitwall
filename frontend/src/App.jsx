import { gridPath } from './features/teams/GridLink';
import React, { useState, useEffect, Suspense, lazy } from 'react';
import AppShell from './components/layout/AppShell';
import ErrorBoundary from './components/common/ErrorBoundary';
import LoadingSkeleton from './components/common/LoadingSkeleton';
import { PreferencesProvider, usePreferences } from './store/preferences';

const HomePage = lazy(() => import('./pages/HomePage'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));
const ComparePage = lazy(() => import('./pages/ComparePage'));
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
  compare: '/compare',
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

function resolveRouteFromUrl() {
  if (typeof window === 'undefined') return { tab: 'home', subId: null };
  const cleanPath = window.location.pathname.replace(/\/+$/, '') || '/';
  if (cleanPath.startsWith('/teams/drivers/')) {
    const driver = cleanPath.split('/')[3];
    if (driver) return { tab: 'teams', subId: 'drivers/' + decodeURIComponent(driver) };
  }
  if (cleanPath.startsWith('/teams/')) {
    const teamSlug = cleanPath.slice('/teams/'.length).split('/')[0];
    if (teamSlug) return { tab: 'teams', subId: decodeURIComponent(teamSlug) };
  }
  if (cleanPath === '/compare') {
    const qs = new URLSearchParams(window.location.search);
    const params = {};
    if (qs.get('d1')) params.d1 = qs.get('d1');
    if (qs.get('d2')) params.d2 = qs.get('d2');
    if (qs.get('season')) params.season = Number(qs.get('season'));
    return { tab: 'compare', subId: params };
  }
  return { tab: PATH_TO_TAB[cleanPath] || 'home', subId: null };
}

function PitwallShellRouter() {
  const [routeState, setRouteState] = useState(resolveRouteFromUrl);
  const { tab: activeTab, subId } = routeState;
  const { theme, toggleTheme } = usePreferences();

  useEffect(() => {
    const onPopState = () => {
      setRouteState(resolveRouteFromUrl());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleNavigate = (tabId, nextSubId = null) => {
    const targetTab = TAB_TO_PATH[tabId] ? tabId : 'home';
    const basePath = TAB_TO_PATH[targetTab] || '/';
    let targetPath = basePath;
    if (targetTab === 'teams' && typeof nextSubId === 'string' && nextSubId) {
      targetPath = gridPath(nextSubId);
    } else if (targetTab === 'compare' && nextSubId && typeof nextSubId === 'object') {
      const qs = new URLSearchParams();
      if (nextSubId.d1) qs.set('d1', nextSubId.d1);
      if (nextSubId.d2) qs.set('d2', nextSubId.d2);
      if (nextSubId.season) qs.set('season', String(nextSubId.season));
      const suffix = qs.toString();
      if (suffix) targetPath = `/compare?${suffix}`;
    }
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (currentUrl !== targetPath) {
      window.history.pushState({ tab: targetTab, subId: nextSubId }, '', targetPath);
    }
    setRouteState({ tab: targetTab, subId: nextSubId });
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const renderActiveView = () => {
    switch (activeTab) {
      case 'home':
        return <HomePage onNavigate={handleNavigate} theme={theme} />;
      case 'analytics':
        return <AnalyticsPage onNavigate={handleNavigate} theme={theme} />;
      case 'compare':
        return <ComparePage onNavigate={handleNavigate} theme={theme} compareParams={subId || {}} />;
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
        return <TeamsPage onNavigate={handleNavigate} theme={theme} teamId={subId} />;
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
      <ErrorBoundary key={`${activeTab}-${subId || ''}`}>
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
