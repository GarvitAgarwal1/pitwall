import React, { useState } from 'react';
import Sidebar from './Sidebar';
import TopHeader from './TopHeader';
import {
  Home,
  LineChart,
  Activity,
  Trophy,
  MapPin,
  Menu,
} from 'lucide-react';

export default function AppShell({
  activeTab = 'home',
  onSelectTab,
  theme = 'dark',
  onToggleTheme,
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [desktopHidden, setDesktopHidden] = useState(() => {
    try {
      return localStorage.getItem('pitwall_sidebar_hidden') === 'true';
    } catch {
      return false;
    }
  });
  const toggleSidebar = () => setSidebarOpen((prev) => !prev);
  const closeSidebar = () => setSidebarOpen(false);
  const toggleDesktopHide = () => {
    setDesktopHidden((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('pitwall_sidebar_hidden', String(next));
      } catch {}
      return next;
    });
  };
  const isLight = theme === 'light';

  const MOBILE_NAV_ITEMS = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'analytics', label: 'Analytics', icon: LineChart },
    { id: 'live', label: 'Live', icon: Activity, badge: true },
    { id: 'standings', label: 'Standings', icon: Trophy },
    { id: 'circuits', label: 'Circuits', icon: MapPin },
  ];

  return (
    <div
      className={`min-h-screen flex flex-col antialiased transition-colors duration-200 ${
        isLight
          ? 'bg-[#F8FAFC] text-[#0F172A]'
          : 'bg-[#090B10] text-[#F8FAFC]'
      }`}
    >
      <Sidebar
        activeTab={activeTab}
        onSelectTab={(tabId) => {
          onSelectTab && onSelectTab(tabId);
          closeSidebar();
        }}
        isOpen={sidebarOpen}
        onClose={closeSidebar}
        isDesktopHidden={desktopHidden}
        onToggleDesktopHide={toggleDesktopHide}
        theme={theme}
      />

      <div className={`${desktopHidden ? 'lg:pl-0' : 'lg:pl-60'} flex flex-col flex-1 min-w-0 transition-[padding] duration-300 ease-out`}>
        <TopHeader
          activeTab={activeTab}
          onToggleSidebar={toggleSidebar}
          isDesktopHidden={desktopHidden}
          onToggleDesktopHide={toggleDesktopHide}
          theme={theme}
          onToggleTheme={onToggleTheme}
          onNavigate={onSelectTab}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-10 py-6 sm:py-8 pb-24 lg:pb-12 overflow-x-hidden max-w-[1160px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Dock */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 px-3 pb-safe pt-2 pointer-events-none">
        <nav
          className={`pointer-events-auto mx-auto max-w-md rounded-2xl border backdrop-blur-xl px-2 py-1.5 shadow-2xl flex items-center justify-around transition-all ${
            isLight
              ? 'bg-white/95 border-slate-200 shadow-slate-300/50'
              : 'bg-[#0F131A]/95 border-white/10 shadow-black/80'
          }`}
        >
          {MOBILE_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab && onSelectTab(item.id)}
                className={`relative flex flex-col items-center justify-center py-1.5 px-2.5 rounded-xl transition-all ${
                  isActive
                    ? 'text-[#E10600] scale-105'
                    : isLight
                      ? 'text-slate-500 hover:text-slate-900'
                      : 'text-slate-400 hover:text-white'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {item.badge && (
                    <span className="absolute -top-1 -right-2 w-2 h-2 rounded-full bg-[#E10600] animate-pulse" />
                  )}
                </div>
                <span className={`text-[10px] font-mono tracking-tight mt-0.5 ${isActive ? 'font-black' : 'font-medium'}`}>
                  {item.label}
                </span>
                {isActive && (
                  <span className="absolute -bottom-1 w-4 h-0.5 rounded-full bg-[#E10600]" />
                )}
              </button>
            );
          })}
          <button
            onClick={toggleSidebar}
            className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-xl transition-all ${
              sidebarOpen
                ? 'text-[#E10600]'
                : isLight
                  ? 'text-slate-500 hover:text-slate-900'
                  : 'text-slate-400 hover:text-white'
            }`}
          >
            <Menu className="w-5 h-5" />
            <span className="text-[10px] font-mono font-medium tracking-tight mt-0.5">Menu</span>
          </button>
        </nav>
      </div>
    </div>
  );
}

export { AppShell };
