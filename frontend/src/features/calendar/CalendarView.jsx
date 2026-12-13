import React, { useEffect, useState } from 'react';
import { CalendarDays, Download, Globe, MapPin, Trophy, Zap } from 'lucide-react';
import { calendarApi } from '../../api/domainApis';
import { usePreferences } from '../../store/preferences';
import { formatSessionInTimezone } from '../../utils/formatters';
import { SectionHeader, SeasonSelect } from '../../components/ui/Primitives';

const COMMON_TIMEZONES = [
  'UTC',
  'Europe/London',
  'Europe/Paris',
  'America/New_York',
  'America/Los_Angeles',
  'Asia/Tokyo',
  'Asia/Kolkata',
  'Australia/Melbourne',
];

export default function CalendarView() {
  const { timezone, setTimezone } = usePreferences();
  const [season, setSeason] = useState(2027);
  const [calData, setCalData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    calendarApi
      .getSeasonCalendar(season)
      .then((res) => {
        if (active) setCalData(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [season]);

  const races = calData?.races || [];
  const testing = calData?.pre_season_testing;
  const sprintCount = races.filter((r) => r.is_sprint || r.sprint_date).length;

  return (
    <div className="space-y-8">
      <SectionHeader
        badge={
          season === 2027
            ? `2027 Schedule • ${races.length || 24} Rounds • ${sprintCount || 10} Sprints`
            : `${season} Historical Schedule${sprintCount ? ` • ${sprintCount} Sprints` : ''}`
        }
        subtitle={`Session times shown in ${timezone}`}
        title={season === 2027 ? '2027 World Championship Calendar' : `${season} Grand Prix Schedule`}
        rightContent={
          <div className="flex flex-wrap items-center gap-2.5">
            <SeasonSelect value={season} onChange={setSeason} />
            <div className="flex items-center gap-1.5 border border-slate-300 dark:border-white/15 bg-white dark:bg-[#111520] rounded-lg px-2.5 py-1.5">
              <Globe className="w-3.5 h-3.5 text-cyan-600 dark:text-[#00F0FF]" />
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="bg-transparent text-xs font-mono text-slate-900 dark:text-white focus:outline-none cursor-pointer"
                aria-label="Select Timezone"
              >
                {!COMMON_TIMEZONES.includes(timezone) && (
                  <option value={timezone} className="bg-white dark:bg-[#111520]">{timezone} (Auto)</option>
                )}
                {COMMON_TIMEZONES.map((tz) => (
                  <option key={tz} value={tz} className="bg-white dark:bg-[#111520] text-slate-900 dark:text-white">
                    {tz}
                  </option>
                ))}
              </select>
            </div>
            {season === 2027 && (
              <a
                href={calendarApi.get2027IcsUrl()}
                download="pitwall-2027-f1-calendar.ics"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E10600] hover:bg-[#c80500] text-white text-xs font-semibold transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Export .ics
              </a>
            )}
          </div>
        }
      />

      {/* Quick Season Presets */}
      <div className="flex flex-wrap items-center gap-2">
        {[2027, 2026, 2025, 2021, 2012, 1998, 1950].map((yr) => (
          <button
            key={yr}
            type="button"
            onClick={() => setSeason(yr)}
            className={`px-3 py-1 rounded-md text-xs font-mono tabular-nums transition-colors ${
              season === yr
                ? 'bg-[#E10600] text-white font-bold'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/[0.06]'
            }`}
          >
            {yr}
          </button>
        ))}
      </div>

      {/* Pre-Season Testing Strip (2027) */}
      {testing && (
        <section className="border-l-2 border-cyan-500 dark:border-[#00F0FF] pl-5 py-1 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-cyan-700 dark:text-[#00F0FF] font-bold">
                Pre-Season Official Testing
              </div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
                {testing.title} — {testing.circuit_name}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {testing.locality}, {testing.country} • Feb 24 – Feb 27, 2027
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1 border-t border-slate-200 dark:border-white/[0.08]">
            {testing.sessions?.map((s) => (
              <div key={s.name} className="pt-2">
                <div className="font-mono text-xs font-bold text-slate-900 dark:text-white">{s.name}</div>
                <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  {formatSessionInTimezone(s.start_utc, s.start_utc, timezone)}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Race Rounds Open Grid (Top hairlines only, zero heavy cards) */}
      {loading ? (
        <div className="py-16 text-center text-sm font-mono text-slate-500 dark:text-slate-400">
          Loading {season} calendar...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-8 gap-y-6">
          {races.map((r) => (
            <article
              key={`${season}-${r.round}`}
              className="border-t border-slate-200 dark:border-white/[0.1] pt-4 pb-2 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-mono font-bold tracking-wider text-slate-500 dark:text-slate-400">
                    ROUND {String(r.round).padStart(2, '0')}
                  </span>
                  <div className="flex items-center gap-2">
                    {(r.is_sprint || r.sprint_date) && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase text-amber-600 dark:text-amber-400">
                        <Zap className="w-3 h-3" /> Sprint
                      </span>
                    )}
                    {r.is_completed && (
                      <span className="text-[10px] font-mono font-bold uppercase text-emerald-600 dark:text-emerald-400">
                        Completed
                      </span>
                    )}
                  </div>
                </div>

                <h3 className="font-bold text-base text-slate-900 dark:text-white leading-snug">
                  {r.race_name}
                </h3>
                <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 mt-1">
                  <MapPin className="w-3.5 h-3.5 text-[#E10600] shrink-0" />
                  <span>{r.circuit_name} • {r.country}</span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs font-mono text-slate-600 dark:text-slate-400 pt-1">
                <div className="flex items-center gap-1.5">
                  <CalendarDays className="w-3.5 h-3.5 shrink-0" />
                  <span>{formatSessionInTimezone(r.date, r.time, timezone)}</span>
                </div>
                {r.winner && (
                  <div className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-bold">
                    <Trophy className="w-3 h-3" />
                    <span>{r.winner_code || r.winner}</span>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
