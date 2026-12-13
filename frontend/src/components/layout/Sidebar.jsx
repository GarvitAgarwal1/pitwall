import React from 'react';
import {
  Home,
  Activity,
  Trophy,
  LineChart,
  PlayCircle,
  Calendar,
  Shield,
  Cpu,
  BookOpen,
  Newspaper,
  MapPin,
  Sliders,
  ArrowLeftRight,
  X,
} from 'lucide-react';

export const NAVIGATION_ITEMS = [
  { id: 'home', label: 'Command Center', icon: Home, live: false, path: '/' },
  { id: 'analytics', label: 'Analytics Suite', icon: LineChart, live: false, path: '/analytics' },
  { id: 'compare', label: '1v1 Compare', icon: ArrowLeftRight, live: false, path: '/compare' },
  { id: 'live', label: 'Live Timing', icon: Activity, live: true, path: '/live' },
  { id: 'replay', label: 'Replay Studio', icon: PlayCircle, live: false, path: '/replay' },
  { id: 'standings', label: 'Standings', icon: Trophy, live: false, path: '/standings' },
  { id: 'calendar', label: 'Calendar', icon: Calendar, live: false, path: '/calendar' },
  { id: 'teams', label: 'Teams & Grid', icon: Shield, live: false, path: '/teams' },
  { id: 'circuits', label: 'Circuits', icon: MapPin, live: false, path: '/circuits' },
  { id: 'strategy', label: 'Strategy Lab', icon: Cpu, live: false, path: '/strategy' },
  { id: 'news', label: 'F1 News', icon: Newspaper, live: false, path: '/news' },
  { id: 'guide', label: 'F1 Guide', icon: BookOpen, live: false, path: '/guide' },
  { id: 'settings', label: 'Settings', icon: Sliders, live: false, path: '/settings' },
];

export default function Sidebar({
  activeTab = 'home',
  onSelectTab,
  isOpen = false,
  onClose,
  isDesktopHidden = false,
  onToggleDesktopHide,
  theme = 'dark',
}) {
  const isLight = theme === 'light';

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-60 overflow-hidden flex flex-col transition-[width,transform,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[transform,width] ${
          isLight
            ? 'bg-white border-r border-slate-200 text-slate-900'
            : 'bg-[#0B0E14] border-r border-white/[0.08] text-white'
        } ${isOpen ? 'translate-x-0' : '-translate-x-full'} ${
          isDesktopHidden
            ? 'lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0 lg:w-16'
            : 'lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0 lg:w-60'
        }`}
      >
        <div className="w-60 lg:w-full flex flex-col h-full">
          {/* Pitwall Brand Header */}
          <div
            className={`h-14 sm:h-16 border-b flex items-center shrink-0 transition-all duration-300 ${
              isLight ? 'border-slate-200' : 'border-white/[0.08]'
            } ${
              isDesktopHidden
                ? 'px-5 lg:px-0 justify-between lg:justify-center'
                : 'px-5 justify-between'
            }`}
          >
            <button
              type="button"
              onClick={() => onSelectTab && onSelectTab('home')}
              title="Pitwall"
              className="flex items-center gap-2.5 cursor-pointer group focus:outline-none"
            >
              <div className="w-8 h-8 rounded-lg bg-[#0F131C] border border-white/15 flex items-center justify-center shadow-md group-hover:scale-105 group-hover:border-[#E10600] transition-all duration-300 ease-out shrink-0">
                <svg viewBox="0 0 32 32" className="w-5 h-5" xmlns="http://www.w3.org/2000/svg">
                  <path d="M5 24V8h11.5c4.2 0 7 2.4 7 6.2 0 3.8-2.8 6.2-7 6.2H10.5V24H5zm5.5-8.2h5.4c1.6 0 2.6-.7 2.6-1.9s-1-1.9-2.6-1.9h-5.4v3.8z" fill="#FFFFFF" />
                  <path d="M16 24l4.5-6h6.5L22.5 24H16z" fill="#E10600" />
                  <circle cx="26" cy="9" r="2.2" fill="#00F0FF" />
                </svg>
              </div>
              <span
                className={`font-black tracking-tight text-lg transition-all duration-200 group-hover:translate-x-0.5 whitespace-nowrap ${
                  isLight ? 'text-slate-900' : 'text-white'
                } ${isDesktopHidden ? 'lg:hidden' : 'inline-block'}`}
              >
                PIT<span className="text-[#E10600]">WALL</span>
              </span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className={`lg:hidden p-1.5 rounded-lg transition-transform active:scale-90 ${
                isLight
                  ? 'text-slate-500 hover:bg-slate-100'
                  : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
              }`}
              aria-label="Close navigation"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation List (Full Labels or Collapsed Mini Icon Rail) */}
          <nav
            className={`flex-1 py-3 space-y-1 overflow-y-auto overflow-x-hidden ${
              isDesktopHidden ? 'px-3 lg:px-2' : 'px-3'
            }`}
          >
            {NAVIGATION_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  aria-label={item.label}
                  onClick={() => {
                    onSelectTab && onSelectTab(item.id);
                    onClose && onClose();
                  }}
                  className={`relative w-full flex items-center rounded-xl text-[13px] font-medium transition-all duration-200 ease-out group ${
                    isDesktopHidden
                      ? 'justify-between px-3 py-2.5 lg:w-10 lg:h-10 lg:mx-auto lg:px-0 lg:py-0 lg:justify-center'
                      : 'justify-between px-3 py-2.5'
                  } ${
                    isActive
                      ? isLight
                        ? 'bg-[#E10600]/10 text-[#C80500] font-bold shadow-xs'
                        : 'bg-white/[0.09] text-white font-semibold'
                      : isLight
                      ? `text-slate-600 hover:text-slate-950 hover:bg-slate-100/80 ${
                          isDesktopHidden ? '' : 'hover:translate-x-1'
                        }`
                      : `text-slate-400 hover:text-white hover:bg-white/[0.05] ${
                          isDesktopHidden ? '' : 'hover:translate-x-1'
                        }`
                  }`}
                >
                  {isActive && (
                    <span
                      className={`absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#E10600] ${
                        isDesktopHidden ? 'lg:hidden' : 'block'
                      }`}
                    />
                  )}

                  <div className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`w-[18px] h-[18px] shrink-0 transition-transform duration-200 ${
                        isActive
                          ? isDesktopHidden
                            ? isLight
                              ? 'lg:text-[#C80500] text-[#E10600] scale-105'
                              : 'lg:text-white text-[#E10600] scale-105'
                            : 'text-[#E10600] scale-110'
                          : isLight
                          ? 'text-slate-500 group-hover:text-slate-900 group-hover:scale-110'
                          : 'text-slate-400 group-hover:text-white group-hover:scale-110'
                      }`}
                    />
                    <span className={`truncate ${isDesktopHidden ? 'lg:hidden' : 'inline'}`}>
                      {item.label}
                    </span>
                  </div>

                  {item.live && (
                    <span
                      className={`rounded-full bg-[#E10600] animate-pulse shrink-0 ${
                        isDesktopHidden
                          ? 'w-2 h-2 lg:absolute lg:top-2 lg:right-2 lg:w-1.5 lg:h-1.5'
                          : 'w-2 h-2'
                      }`}
                      title="Live session stream"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Bottom Version Strip */}
          <div
            className={`border-t shrink-0 ${
              isLight ? 'border-slate-200 text-slate-600' : 'border-white/[0.08] text-slate-400'
            }`}
          >
            <div
              className={`h-11 text-[10px] font-mono uppercase tracking-[0.14em] flex items-center ${
                isDesktopHidden ? 'px-4 lg:px-0 justify-start lg:justify-center' : 'px-4 justify-start'
              }`}
            >
              {isDesktopHidden ? (
                <>
                  <span className="lg:hidden inline-flex items-center gap-1.5 font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    Version 1.0
                  </span>
                  <span className="hidden lg:inline font-semibold">v1.0</span>
                </>
              ) : (
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Version 1.0
                </span>
              )}
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
