import React from 'react';

const ACCENT_BORDER = {
  red: 'border-t-[#E10600]',
  cyan: 'border-t-[#00F0FF]',
  emerald: 'border-t-emerald-500',
  amber: 'border-t-amber-500',
  default: 'border-t-slate-300 dark:border-t-white/20',
};

const ACCENT_ICON = {
  red: 'text-[#E10600]',
  cyan: 'text-cyan-600 dark:text-[#00F0FF]',
  emerald: 'text-emerald-600 dark:text-emerald-400',
  amber: 'text-amber-600 dark:text-amber-400',
  default: 'text-slate-500 dark:text-slate-400',
};

/**
 * Clean Telemetry Metric Readout (Hairline top-accent, zero nested box clutter)
 */
export function StatCard({ label, value, subtext, accent = 'default', icon: Icon }) {
  return (
    <div
      className={`border-t-2 ${ACCENT_BORDER[accent] || ACCENT_BORDER.default} pt-3.5 pb-3 border-b border-slate-200/80 dark:border-white/[0.06] transition-colors`}
    >
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400 font-semibold">
          {label}
        </span>
        {Icon && <Icon className={`w-4 h-4 shrink-0 ${ACCENT_ICON[accent] || ACCENT_ICON.default}`} />}
      </div>
      <div className="text-2xl sm:text-[26px] font-black font-mono tabular-nums tracking-tight text-slate-900 dark:text-white leading-tight">
        {value}
      </div>
      {subtext && (
        <div className="text-xs text-slate-600 dark:text-slate-300 mt-1 truncate">
          {subtext}
        </div>
      )}
    </div>
  );
}

/**
 * Open Typographic Section Header with Hairline Rule (No outer container box)
 */
export function SectionHeader({ badge, subtitle, title, rightContent }) {
  return (
    <header className="pb-5 border-b border-slate-200 dark:border-white/[0.08] transition-colors">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="min-w-0">
          {badge && (
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.18em] text-[#E10600] font-bold mb-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#E10600]" />
              {badge}
            </div>
          )}
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 max-w-2xl leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>
        {rightContent && (
          <div className="flex items-center gap-2.5 flex-wrap shrink-0">
            {rightContent}
          </div>
        )}
      </div>
    </header>
  );
}

/**
 * Subtle Left-Accent Era Notice (No heavy warning box)
 */
export function EraNotice({ title = 'Historical Era Note', message }) {
  if (!message) return null;
  return (
    <div className="border-l-2 border-amber-500 pl-4 py-2 bg-amber-50/60 dark:bg-amber-500/[0.05] text-sm">
      <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
        {title}
      </div>
      <p className="text-slate-700 dark:text-slate-200 mt-0.5 leading-relaxed">{message}</p>
    </div>
  );
}

/**
 * High-Contrast Season Selector (1950 - 2027)
 */
export function SeasonSelect({ value, onChange, minYear = 1950, maxYear = 2027, className = '' }) {
  const years = [];
  for (let y = maxYear; y >= minYear; y -= 1) {
    years.push(y);
  }
  return (
    <select
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      aria-label="Select Championship Season"
      className={`bg-white dark:bg-[#111520] border border-slate-300 dark:border-white/15 hover:border-slate-400 dark:hover:border-white/30 rounded-lg px-3 py-1.5 text-sm font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:border-[#E10600] cursor-pointer transition-colors ${className}`}
    >
      {years.map((y) => (
        <option key={y} value={y} className="bg-white dark:bg-[#111520] text-slate-900 dark:text-white">
          {y} Season
        </option>
      ))}
    </select>
  );
}
