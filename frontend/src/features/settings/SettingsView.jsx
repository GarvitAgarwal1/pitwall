import React, { useState } from 'react';
import {
  Moon,
  Sun,
  Gauge,
  Thermometer,
  Trophy,
  Globe,
  EyeOff,
  Columns,
  Check,
  UserCheck,
} from 'lucide-react';
import useCurrentTeams from '../../hooks/useCurrentTeams';
import { usePreferences } from '../../store/preferences';
import { SectionHeader } from '../../components/ui/Primitives';

const TIMEZONES = [
  'UTC',
  'Europe/London',
  'Europe/Madrid',
  'Europe/Berlin',
  'Asia/Kolkata',
  'Asia/Tokyo',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Australia/Melbourne',
];

export default function SettingsView() {
  const {
    theme,
    toggleTheme,
    timezone,
    setTimezone,
    speedUnit,
    setSpeedUnit,
    tempUnit,
    setTempUnit,
    spoilerFree,
    setSpoilerFree,
    favoriteTeam,
    setFavoriteTeam,
    favoriteDriver,
    setFavoriteDriver,
    visibleTimingColumns,
    toggleTimingColumn,
  } = usePreferences();

  const [savedToast, setSavedToast] = useState(false);
  const flashSaved = () => {
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const teams = useCurrentTeams();
  const activeDrivers = teams.flatMap(team => team.drivers);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <SectionHeader
        badge="Preferences & Personalization"
        subtitle="All preferences persist locally across sessions"
        title="Pitwall System Settings"
        rightContent={
          savedToast && (
            <span className="px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/40 text-xs font-mono font-bold flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" />
              Saved
            </span>
          )
        }
      />

      {/* Theme Mode */}
      <div className="pb-6 border-b border-slate-200 dark:border-white/[0.08] space-y-4">
        <h3 className="font-bold uppercase text-sm text-slate-900 dark:text-white flex items-center gap-2">
          <Sun className="w-4 h-4 text-amber-500" />
          <span>Display Theme</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            onClick={() => { toggleTheme('dark'); flashSaved(); }}
            className={`p-4 rounded-xl border text-left transition-all ${
              theme === 'dark'
                ? 'border-[#E10600] ring-2 ring-[#E10600]/30 bg-slate-900 text-white'
                : 'border-slate-300 dark:border-white/15 text-slate-800 dark:text-slate-200 hover:border-slate-500'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-sm">
              <Moon className="w-4 h-4 text-[#00F0FF]" />
              <span>Dark Telemetry Cockpit</span>
            </div>
            <p className="text-xs font-mono text-slate-400 mt-1">Default high-contrast carbon canvas</p>
          </button>

          <button
            onClick={() => { toggleTheme('light'); flashSaved(); }}
            className={`p-4 rounded-xl border text-left transition-all ${
              theme === 'light'
                ? 'border-[#E10600] ring-2 ring-[#E10600]/30 bg-amber-50/40 text-slate-900'
                : 'border-slate-300 dark:border-white/15 text-slate-800 dark:text-slate-200 hover:border-slate-500'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-sm">
              <Sun className="w-4 h-4 text-amber-500" />
              <span>Light Paddock Mode</span>
            </div>
            <p className="text-xs font-mono text-slate-500 mt-1">Daylight-optimized technical contrast</p>
          </button>
        </div>
      </div>

      {/* Timezone, Units & Spoiler-Free */}
      <div className="bg-white dark:bg-[#12161F] border border-slate-200 dark:border-[#2A3245] rounded-2xl p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Timezone */}
          <div>
            <label className="block text-[11px] font-mono uppercase text-slate-600 dark:text-slate-300 mb-2 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-sky-500" /> Session Timezone
            </label>
            <select
              aria-label="Session Timezone"
              value={timezone}
              onChange={(e) => { setTimezone(e.target.value); flashSaved(); }}
              className="w-full bg-white dark:bg-[#111520] border border-slate-300 dark:border-white/15 rounded-lg px-3 py-2.5 text-xs font-mono text-slate-900 dark:text-white"
            >
              {!TIMEZONES.includes(timezone) && <option value={timezone}>{timezone}</option>}
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>{tz}</option>
              ))}
            </select>
          </div>

          {/* Speed Unit */}
          <div>
            <label className="block text-[11px] font-mono uppercase text-slate-600 dark:text-slate-300 mb-2 flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5 text-[#00F0FF]" /> Speed Unit
            </label>
            <div className="grid grid-cols-2 gap-2">
              {['km/h', 'mph'].map((u) => (
                <button
                  key={u}
                  onClick={() => { setSpeedUnit(u); flashSaved(); }}
                  className={`py-2.5 rounded-xl border text-xs font-mono font-bold ${
                    speedUnit === u
                      ? 'bg-[#E10600]/15 border-[#E10600] text-[#E10600]'
                      : 'border-slate-300 dark:border-white/15 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {u.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Temp Unit */}
          <div>
            <label className="block text-[11px] font-mono uppercase text-slate-600 dark:text-slate-300 mb-2 flex items-center gap-1.5">
              <Thermometer className="w-3.5 h-3.5 text-amber-500" /> Temperature Unit
            </label>
            <div className="grid grid-cols-2 gap-2">
              {['C', 'F'].map((u) => (
                <button
                  key={u}
                  onClick={() => { setTempUnit(u); flashSaved(); }}
                  className={`py-2.5 rounded-xl border text-xs font-mono font-bold ${
                    tempUnit === u
                      ? 'bg-[#E10600]/15 border-[#E10600] text-[#E10600]'
                      : 'border-slate-300 dark:border-white/15 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  °{u}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Spoiler-Free Toggle */}
        <div className="py-3 border-y border-slate-200 dark:border-white/[0.08] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <EyeOff className="w-5 h-5 text-amber-500" />
            <div>
              <div className="font-bold text-xs text-slate-900 dark:text-white">Spoiler-Free Mode</div>
              <div className="text-[11px] font-mono text-slate-600 dark:text-slate-300">
                Hides championship results on Home until you reveal them. News may contain spoilers.
              </div>
            </div>
          </div>
          <button
            onClick={() => { setSpoilerFree(!spoilerFree); flashSaved(); }}
            className={`shrink-0 w-12 h-6 rounded-full p-1 transition-colors ${
              spoilerFree ? 'bg-[#E10600]' : 'bg-slate-300 dark:bg-[#2A3245]'
            }`}
            aria-label="Toggle Spoiler-Free Mode"
            aria-pressed={spoilerFree}
          >
            <div className={`w-4 h-4 rounded-full bg-white transition-transform ${spoilerFree ? 'translate-x-6' : ''}`} />
          </button>
        </div>
      </div>

      {/* Visible Timing Columns */}
      <div className="pb-6 border-b border-slate-200 dark:border-white/[0.08] space-y-4">
        <h3 className="font-bold uppercase text-sm text-slate-900 dark:text-white flex items-center gap-2">
          <Columns className="w-4 h-4 text-[#00F0FF]" />
          <span>Live & Replay TimingTower Columns</span>
        </h3>
        <div className="flex flex-wrap gap-2">
          {[
            { key: 'gap', label: 'Gap to Leader' },
            { key: 'interval', label: 'Interval' },
            { key: 'tyre', label: 'Tyre & Age' },
            { key: 'lastLap', label: 'Last Lap' },
            { key: 'bestLap', label: 'Best Lap' },
            { key: 'sectors', label: 'S1 / S2 / S3' },
            { key: 'pit', label: 'Pit Count' },
          ].map((col) => {
            const on = visibleTimingColumns[col.key] !== false;
            return (
              <button
                key={col.key}
                onClick={() => { toggleTimingColumn(col.key); flashSaved(); }}
                className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-bold transition-all ${
                  on
                    ? 'bg-sky-500/15 border-sky-500 text-sky-600 dark:text-[#00F0FF]'
                    : 'border-slate-300 dark:border-white/15 text-slate-600 dark:text-slate-300'
                }`}
              >
                {on ? '✓ ' : '+ '}
                {col.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Favorite Driver & Constructor */}
      <div className="pb-6 border-b border-slate-200 dark:border-white/[0.08] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-bold uppercase text-sm text-slate-900 dark:text-white flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" />
            <span>Pinned Favorite Team & Driver</span>
          </h3>
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-[#E10600]" />
            <select
              value={favoriteDriver}
              onChange={(e) => { setFavoriteDriver(e.target.value); flashSaved(); }}
              className="bg-white dark:bg-[#111520] border border-slate-300 dark:border-white/15 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
              aria-label="Favorite Driver"
            >
              {activeDrivers.map((d) => (
                <option key={d.driver_code} value={d.driver_code}>
                  {d.driver_code} — {d.given_name} {d.family_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {teams.map(team => {
            const id = team.constructor_id;
            const isSelected = favoriteTeam === id;
            return (
              <button
                key={id}
                aria-pressed={isSelected}
                onClick={() => { setFavoriteTeam(id); flashSaved(); }}
                className={`p-3 rounded-xl border text-left transition-all ${
                  isSelected
                    ? 'border-[#E10600] ring-1 ring-[#E10600] bg-red-50/30 dark:bg-[#1C2230]'
                    : 'border-slate-200 dark:border-white/10 hover:border-slate-400 dark:hover:border-white/25'
                }`}
              >
                <div className="h-1.5 rounded mb-2" style={{ backgroundColor: team.color }} />
                <div className="font-bold text-xs text-slate-900 dark:text-white">{team.full_name}</div>
                <div className="text-[10px] font-mono text-slate-500 mb-2">{team.power_unit}</div>
                <div className="flex flex-wrap items-center gap-2">
                  {team.drivers.map(({ driver_code: dCode }) => (
                    <span
                      key={dCode}
                      className="text-[11px] font-mono font-bold text-slate-700 dark:text-slate-200 px-2 py-0.5 rounded border border-slate-300 dark:border-white/15"
                    >
                      {dCode}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
