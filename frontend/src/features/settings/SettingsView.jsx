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
import { PITWALL_COLOR, teamSwatch } from '../../utils/theme';
import Livery from '../../components/common/Livery';
import { getCurrentCarImage } from '../../utils/drivers';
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
  const supported = teams.find(t => t.constructor_id === favoriteTeam);
  const activeDrivers = teams.flatMap(team => team.drivers);

  return (
    <div className="pw-preferences space-y-8">
      <SectionHeader
        badge="Preferences"
        subtitle="Your choices are saved on this device."
        title="Settings"
        rightContent={
          savedToast && (
            <span className="px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/40 text-xs font-mono font-bold flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" />
              Saved
            </span>
          )
        }
      />

      <section className="pw-appearance">
        <div>
          <h2>Appearance</h2>
          <div className="pw-modes">
            {[['dark', Moon, 'Dark'], ['light', Sun, 'Light']].map(([mode, Icon, label]) =>
              <button key={mode} aria-pressed={mode === theme} onClick={() => { toggleTheme(mode); flashSaved(); }}>
                <Icon size={17}/>{label}
              </button>)}
          </div>
          <h3>{supported ? 'Supporting ' + supported.constructor_name : 'Pitwall colours'}</h3>
          <p>Choose a team below to personalise your car, controls and standings.</p>
        </div>
        <div className="pw-sample" aria-hidden="true">
          {getCurrentCarImage(favoriteTeam) ?
            <img alt="" src={getCurrentCarImage(favoriteTeam)} style={{ objectFit: 'contain', padding: '12px 4% 56px' }} /> :
            <><Livery team="" /><img alt="" src={theme === 'light' ? '/daylight-sm.webp' : '/launch-sm.webp'} style={{ filter: 'url(#supporter-paint)' }} /></>}
          <span>{supported?.constructor_name || 'Pitwall'}</span>
        </div>
      </section>

      {/* Favorite Driver & Constructor */}
      <div className="pb-6 border-b border-slate-200 dark:border-white/[0.08] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-bold uppercase text-sm text-slate-900 dark:text-white flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" />
            <span>Team & driver</span>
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
          <button type="button" className="pw-option" aria-pressed={!favoriteTeam} onClick={() => { setFavoriteTeam(''); flashSaved(); }}>
            <i style={{ background: PITWALL_COLOR }} />
            <strong>Pitwall</strong><small>Original colours</small>
            {!favoriteTeam && <Check size={17} />}
          </button>
          {teams.map(team => {
            const id = team.constructor_id;
            const isSelected = favoriteTeam === id;
            return (
              <button
                key={id}
                aria-pressed={isSelected}
                onClick={() => { setFavoriteTeam(id); flashSaved(); }}
                className="pw-option"
              >
                <i style={{ background: teamSwatch(team.constructor_id), boxShadow: "0 0 0 1px #8886" }} />
                <strong>{team.constructor_name}</strong>
                <small>{team.power_unit}</small>
                {isSelected && <Check size={17} />}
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
                      ? 'pw-choice'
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
                      ? 'pw-choice'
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
          <span>Timing tower columns</span>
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
                aria-pressed={on}
                onClick={() => { toggleTimingColumn(col.key); flashSaved(); }}
                className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-bold transition-all ${
                  on
                    ? 'pw-choice'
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
    </div>
  );
}
