import React from 'react';
import { Menu, Sun, Moon, Sliders, PanelLeft } from 'lucide-react';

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
    live: 'Live Timing',
    replay: 'Replay Studio',
    standings: 'World Standings',
    calendar: 'Race Calendar',
    teams: 'Constructors & Grid',
    circuits: 'Circuits Atlas',
    strategy: 'Strategy Lab',
    news: 'Motorsport News',
    guide: 'Regulations Guide',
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
      {/* Left: Hamburger + Clean Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        {/* Mobile Drawer Trigger */}
        <button
          type="button"
          onClick={onToggleSidebar}
          className={`lg:hidden p-2 rounded-lg transition-all duration-200 active:scale-95 ${
            isLight
              ? 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
          }`}
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Unified Smooth Desktop Menu Toggle */}
        <button
          type="button"
          onClick={onToggleDesktopHide}
          className={`hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-lg border transition-all duration-300 ease-out active:scale-95 ${
            isLight
              ? 'border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              : 'border-white/10 text-slate-300 hover:bg-white/[0.08] hover:text-white'
          }`}
          title={isDesktopHidden ? 'Show side menu' : 'Hide side menu'}
          aria-label={isDesktopHidden ? 'Show side menu' : 'Hide side menu'}
        >
          <PanelLeft
            className={`w-4 h-4 transition-transform duration-300 ease-out ${
              isDesktopHidden ? 'rotate-180 text-[#E10600]' : ''
            }`}
          />
        </button>

        <div className="flex items-center gap-2.5 min-w-0">
          <span className="lg:hidden font-black italic text-base tracking-tight text-[#E10600] uppercase shrink-0">
            PITWALL
          </span>
          <span className="lg:hidden text-slate-500">/</span>
          <h1 className="text-sm sm:text-base font-display font-bold tracking-wider uppercase truncate">
            {title}
          </h1>
        </div>
      </div>

      {/* Right: Clean Theme Switch & Settings */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={() => onToggleTheme && onToggleTheme(theme === 'dark' ? 'light' : 'dark')}
          className={`p-2 rounded-lg transition-colors ${
            isLight
              ? 'text-slate-700 hover:bg-slate-100'
              : 'text-slate-300 hover:bg-white/[0.08] hover:text-white'
          }`}
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
          aria-label="Toggle Theme"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-sky-600" />
          )}
        </button>

        <button
          onClick={() => onNavigate && onNavigate('settings')}
          className={`p-2 rounded-lg transition-colors ${
            activeTab === 'settings'
              ? 'text-[#E10600] bg-[#E10600]/10'
              : isLight
                ? 'text-slate-700 hover:bg-slate-100'
                : 'text-slate-300 hover:bg-white/[0.08] hover:text-white'
          }`}
          title="Settings & Preferences"
          aria-label="Settings"
        >
          <Sliders className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}

export { TopHeader };
