import React from 'react';
import { Menu, Sun, Moon, Sliders } from 'lucide-react';

export default function TopHeader({
  activeTab = 'home',
  onToggleSidebar,
  isDesktopHidden = false,
  onToggleDesktopHide,
  theme = 'dark',
  onToggleTheme,
  onNavigate,
}) {
  const viewTitles = {
    home: 'Command Center',
    analytics: 'Analytics Suite',
    compare: '1v1 Driver Comparison',
    live: 'Live Timing',
    replay: 'Replay Studio',
    standings: 'World Standings',
    calendar: 'Race Calendar',
    teams: 'Teams & Grid',
    circuits: 'Circuits Atlas',
    strategy: 'Strategy Lab',
    news: 'F1 News',
    guide: 'F1 Guide',
    settings: 'Settings',
  };

  const title = viewTitles[activeTab] || 'Pitwall';
  const isLight = theme === 'light';

  return (
    <header
      className={`h-14 sm:h-16 border-b px-4 sm:px-6 lg:px-10 flex items-center justify-between sticky top-0 z-30 backdrop-blur-md transition-colors ${
        isLight
          ? 'bg-white/90 border-slate-200 text-slate-900'
          : 'bg-[#090B10]/90 border-white/[0.08] text-white'
      }`}
    >
      {/* Left: Smooth Animated Menu Toggle + Clean Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        {/* Mobile Drawer Trigger */}
        <button
          type="button"
          onClick={onToggleSidebar}
          className={`lg:hidden p-2 rounded-lg transition-all duration-200 hover:scale-105 active:scale-90 ${
            isLight
              ? 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
              : 'text-slate-300 hover:bg-white/[0.08] hover:text-white'
          }`}
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Silky Morphing Desktop Menu Toggle */}
        <button
          type="button"
          onClick={onToggleDesktopHide}
          className={`hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-xl border transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-105 active:scale-90 group ${
            isLight
              ? 'border-slate-300 bg-white text-slate-700 hover:border-[#E10600]/60 hover:bg-slate-50 shadow-xs'
              : 'border-white/15 bg-white/[0.03] text-slate-200 hover:border-[#E10600]/60 hover:bg-white/[0.08]'
          }`}
          title={isDesktopHidden ? 'Show side menu' : 'Hide side menu'}
          aria-label={isDesktopHidden ? 'Show side menu' : 'Hide side menu'}
        >
          <span className="relative w-4 h-3.5 flex flex-col justify-between items-start" aria-hidden="true">
            <span
              className={`h-[2px] rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isDesktopHidden
                  ? 'w-4 bg-[#E10600] translate-y-[6px] rotate-0'
                  : 'w-4 bg-current group-hover:w-3'
              }`}
            />
            <span
              className={`h-[2px] rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isDesktopHidden
                  ? 'w-2.5 bg-current -translate-y-[6px]'
                  : 'w-2.5 bg-[#E10600] group-hover:w-4'
              }`}
            />
            <span
              className={`h-[2px] rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isDesktopHidden
                  ? 'w-3.5 bg-current'
                  : 'w-3.5 bg-current group-hover:w-3'
              }`}
            />
          </span>
        </button>

        <div className="flex items-center gap-2.5 min-w-0">
          <span className="hidden min-[460px]:inline lg:hidden font-black italic text-base tracking-tight text-[#E10600] uppercase shrink-0">
            PITWALL
          </span>
          <span className="hidden min-[460px]:inline lg:hidden text-slate-400">/</span>
          <h1 className="text-xs min-[380px]:text-sm sm:text-base font-display font-bold tracking-wider uppercase truncate">
            {title}
          </h1>
        </div>
      </div>

      {/* Right: Animated Theme Switch & Settings */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={() => onToggleTheme && onToggleTheme(theme === 'dark' ? 'light' : 'dark')}
          className={`p-2 rounded-xl transition-all duration-300 hover:scale-110 active:scale-90 group ${
            isLight
              ? 'text-slate-700 hover:bg-slate-100'
              : 'text-slate-300 hover:bg-white/[0.08] hover:text-white'
          }`}
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
          aria-label="Toggle Theme"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400 transition-transform duration-300 group-hover:rotate-45" />
          ) : (
            <Moon className="w-4 h-4 text-sky-700 transition-transform duration-300 group-hover:-rotate-12" />
          )}
        </button>

        <button
          onClick={() => onNavigate && onNavigate('settings')}
          className={`p-2 rounded-xl transition-all duration-300 hover:scale-110 active:scale-90 group ${
            activeTab === 'settings'
              ? 'text-[#E10600] bg-[#E10600]/10'
              : isLight
                ? 'text-slate-700 hover:bg-slate-100'
                : 'text-slate-300 hover:bg-white/[0.08] hover:text-white'
          }`}
          title="Settings & Preferences"
          aria-label="Settings"
        >
          <Sliders className="w-4 h-4 transition-transform duration-300 group-hover:rotate-12" />
        </button>
      </div>
    </header>
  );
}

export { TopHeader };
