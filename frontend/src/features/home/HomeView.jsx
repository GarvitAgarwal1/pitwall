import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BarChart3,
  CalendarDays,
  Compass,
  Eye,
  EyeOff,
  Flag,
  Layers,
  MapPin,
  Play,
  Shield,
  Trophy,
  Zap,
} from 'lucide-react';
import { calendarApi, standingsApi } from '../../api/domainApis';
import { usePreferences } from '../../store/preferences';
import { formatCountdown, formatSessionInTimezone } from '../../utils/formatters';
import { getTeamColor } from '../../utils/theme';
import { getCurrentCarImage } from '../../utils/drivers';
import CountryFlag from '../../components/common/CountryFlag';
import { StatCard } from '../../components/ui/Primitives';

export default function HomeView({ onNavigate }) {
  const { timezone, spoilerFree } = usePreferences();
  const [revealSpoiler, setRevealSpoiler] = useState(false);
  const [cal2026, setCal2026] = useState(null);
  const [drivers2026, setDrivers2026] = useState([]);
  const [constructors2026, setConstructors2026] = useState([]);
  const [carImgErr, setCarImgErr] = useState(false);
  const [testingCountdown, setTestingCountdown] = useState({
    days: '00',
    hours: '00',
    minutes: '00',
    seconds: '00',
  });
  const [r1Countdown, setR1Countdown] = useState({
    days: '00',
    hours: '00',
    minutes: '00',
    seconds: '00',
  });

  useEffect(() => {
    const update = () => {
      const now = Date.now();
      const tDiff = Math.max(0, Math.floor((new Date('2027-02-24T07:00:00Z').getTime() - now) / 1000));
      const r1Diff = Math.max(0, Math.floor((new Date('2027-03-14T15:00:00Z').getTime() - now) / 1000));
      setTestingCountdown(formatCountdown(tDiff));
      setR1Countdown(formatCountdown(r1Diff));
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    Promise.allSettled([
      calendarApi.getSeasonCalendar(2026),
      standingsApi.getDriverStandings(2026),
      standingsApi.getConstructorStandings(2026),
    ]).then(([cRes, dRes, ccRes]) => {
      if (cRes.status === 'fulfilled') setCal2026(cRes.value);
      if (dRes.status === 'fulfilled' && dRes.value?.standings) setDrivers2026(dRes.value.standings);
      if (ccRes.status === 'fulfilled' && ccRes.value?.standings) setConstructors2026(ccRes.value.standings);
    });
  }, []);

  const hideWinners = spoilerFree && !revealSpoiler;
  const top3Drivers = drivers2026.slice(0, 3);
  const top3Teams = constructors2026.slice(0, 3);
  const champ = cal2026?.wdc_champion || {
    name: 'Andrea Kimi Antonelli',
    driver_code: 'ANT',
    constructor_name: 'Mercedes',
    points: 442,
    wins: 10,
  };
  const wccChamp = cal2026?.wcc_champion || {
    constructor_id: 'mercedes',
    constructor_name: 'Mercedes',
    points: 736,
    wins: 13,
  };
  const champCarUrl = getCurrentCarImage(wccChamp.constructor_id || 'mercedes');
  const wccColor = getTeamColor(wccChamp.constructor_name);

  return (
    <div className="space-y-10">
      {/* 1. Dynamic Pitwall Hero Stage */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0D111A] p-6 sm:p-8 shadow-sm dark:shadow-none">
        <div
          className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(circle, #E10600 0%, transparent 70%)' }}
        />

        <div className="relative flex flex-col xl:flex-row xl:items-center justify-between gap-8">
          <div className="max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.18em] text-[#E10600] font-bold">
              <span className="w-2 h-2 rounded-full bg-[#E10600] animate-pulse" />
              Command Center • 1950–2027 Archive
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-black tracking-tight text-slate-900 dark:text-white leading-[1.08]">
              2026 Wrapped. Next Grid: <span className="text-[#E10600]">2027</span>.
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Explore live telemetry, race pace degradation, full Championship standings from 1950 to 2026, interactive circuit maps, and the 2027 11-team grid.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('analytics')}
                className="group inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E10600] hover:bg-[#c80500] text-white font-semibold text-xs uppercase tracking-wider transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-red-600/25 active:scale-95"
              >
                <BarChart3 className="w-4 h-4 transition-transform duration-300 group-hover:scale-110" />
                Analytics Suite
              </button>
              <button
                type="button"
                onClick={() => onNavigate('replay')}
                className="group inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] hover:border-slate-500 dark:hover:border-white/30 text-slate-800 dark:text-slate-100 font-semibold text-xs uppercase tracking-wider transition-all duration-300 hover:-translate-y-0.5 active:scale-95"
              >
                <Play className="w-3.5 h-3.5 text-[#E10600] transition-transform duration-300 group-hover:scale-110" />
                Session Replay
              </button>
              <button
                type="button"
                onClick={() => onNavigate('strategy')}
                className="group inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] hover:border-slate-500 dark:hover:border-white/30 text-slate-800 dark:text-slate-100 font-semibold text-xs uppercase tracking-wider transition-all duration-300 hover:-translate-y-0.5 active:scale-95"
              >
                <Layers className="w-3.5 h-3.5 text-cyan-600 dark:text-[#00F0FF] transition-transform duration-300 group-hover:scale-110" />
                Strategy Lab
              </button>
            </div>
          </div>

          {/* Segmented 2027 Countdown Clocks */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-4 xl:w-[330px] min-w-0 shrink-0">
            <div className="hover-lift rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.03] p-4 border-l-[3px] border-l-cyan-500 dark:border-l-[#00F0FF]">
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono uppercase tracking-wider">
                <span className="text-cyan-700 dark:text-[#00F0FF] font-bold">2027 Testing</span>
                <span className="text-slate-500 dark:text-slate-400">Bahrain</span>
              </div>
              <div className="grid grid-cols-4 gap-2 mt-2 text-center font-mono">
                {[
                  { val: testingCountdown.days, unit: 'D' },
                  { val: testingCountdown.hours, unit: 'H' },
                  { val: testingCountdown.minutes, unit: 'M' },
                  { val: testingCountdown.seconds, unit: 'S' },
                ].map((seg) => (
                  <div key={seg.unit} className="rounded-lg bg-white dark:bg-[#090B10] border border-slate-200 dark:border-white/10 py-1.5">
                    <div className="text-lg font-black tabular-nums text-slate-900 dark:text-white leading-none">
                      {seg.val}
                    </div>
                    <div className="text-[9px] text-slate-500 dark:text-slate-400 mt-0.5">{seg.unit}</div>
                  </div>
                ))}
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-2">
                {formatSessionInTimezone('2027-02-24', '07:00:00Z', timezone)}
              </div>
            </div>

            <div className="hover-lift rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.03] p-4 border-l-[3px] border-l-[#E10600]">
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono uppercase tracking-wider">
                <span className="text-[#C80500] dark:text-[#E10600] font-bold">Round 1 • Lights Out</span>
                <span className="text-slate-500 dark:text-slate-400">Mar 14</span>
              </div>
              <div className="grid grid-cols-4 gap-2 mt-2 text-center font-mono">
                {[
                  { val: r1Countdown.days, unit: 'D' },
                  { val: r1Countdown.hours, unit: 'H' },
                  { val: r1Countdown.minutes, unit: 'M' },
                  { val: r1Countdown.seconds, unit: 'S' },
                ].map((seg) => (
                  <div key={seg.unit} className="rounded-lg bg-white dark:bg-[#090B10] border border-slate-200 dark:border-white/10 py-1.5">
                    <div className="text-lg font-black tabular-nums text-slate-900 dark:text-white leading-none">
                      {seg.val}
                    </div>
                    <div className="text-[9px] text-slate-500 dark:text-slate-400 mt-0.5">{seg.unit}</div>
                  </div>
                ))}
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-2">
                {formatSessionInTimezone('2027-03-14', '15:00:00Z', timezone)}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Key Season Metrics Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        <StatCard
          accent="red"
          icon={Trophy}
          label="2026 World Champion"
          value={hideWinners ? 'SPOILER HIDDEN' : champ.name}
          subtext={hideWinners ? 'Click reveal below' : `${champ.constructor_name} • ${champ.points} PTS (${champ.wins} wins)`}
        />
        <StatCard
          accent="cyan"
          icon={Shield}
          label="2026 Constructors"
          value={hideWinners ? 'SPOILER HIDDEN' : wccChamp.constructor_name}
          subtext={hideWinners ? 'Spoiler guard active' : `${wccChamp.points} PTS • ${wccChamp.wins} GP wins`}
        />
        <StatCard
          accent="emerald"
          icon={Flag}
          label="2026 Rounds"
          value="23 / 23"
          subtext="Concluded Dec 6 • Abu Dhabi Finale"
        />
        <StatCard
          accent="amber"
          icon={Zap}
          label="2027 Championship"
          value="24 Rounds"
          subtext="11 Teams / 22 Cars • Audi & Cadillac"
        />
      </section>

      {/* 3. Champion Car 3D Showcase + Final Standings Snapshot */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
              2026 Final Championship Snapshot
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Hover cards for 3D livery motion or explore complete historical standings
            </p>
          </div>
          <div className="flex items-center gap-3">
            {spoilerFree && (
              <button
                type="button"
                onClick={() => setRevealSpoiler((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-amber-500/40 text-amber-700 dark:text-amber-300 hover:bg-amber-500/10 transition-colors"
              >
                {revealSpoiler ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {revealSpoiler ? 'Mask Results' : 'Reveal Spoilers'}
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('standings')}
              className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#E10600] hover:underline"
            >
              Full Standings <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </div>

        {/* Constructors Champion 3D Car Banner */}
        {!hideWinners && champCarUrl && !carImgErr && (
          <button
            type="button"
            onClick={() => onNavigate('teams')}
            className="group hover-lift w-full text-left rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-5 sm:p-6 shadow-sm dark:shadow-none flex flex-col md:flex-row items-center justify-between gap-6 overflow-hidden"
            style={{
              backgroundImage: `radial-gradient(circle at 90% 50%, ${wccColor}22 0%, transparent 60%)`,
            }}
          >
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#C80500] dark:text-[#00F0FF] font-bold">
                2026 Constructors Champion • Livery Spotlight
              </div>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                {wccChamp.constructor_name} — {wccChamp.points} PTS
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Inspect all 11 current teams, liveries, driver portraits & career debuts →
              </p>
            </div>
            <div className="car-3d-stage rounded-xl px-4 py-2 bg-slate-100/80 dark:bg-transparent shrink-0">
              <img
                src={champCarUrl}
                alt={`${wccChamp.constructor_name} Car Livery`}
                className="car-3d-object max-h-24 sm:max-h-28 w-auto object-contain drop-shadow-xl"
                onError={() => setCarImgErr(true)}
              />
            </div>
          </button>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 pt-1">
          {/* Drivers Column */}
          <div>
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-300 dark:border-white/10 text-[11px] font-mono uppercase tracking-[0.14em] text-slate-600 dark:text-slate-400 font-semibold">
              <span>Top 3 Drivers — 2026 WDC</span>
              <span>PTS</span>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-white/[0.06]">
              {top3Drivers.map((d) => {
                const color = getTeamColor(d.constructor_name);
                return (
                  <div
                    key={d.driver_id}
                    className="flex items-center justify-between gap-4 py-3.5 px-2 -mx-2 rounded-xl hover:bg-white dark:hover:bg-white/[0.03] hover:translate-x-1 transition-all duration-200"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-1 h-7 rounded-full shrink-0" style={{ backgroundColor: color }} />
                      <span className="font-mono text-xs font-bold w-6 text-slate-600 dark:text-slate-400">
                        P{d.position}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                            {hideWinners ? '••••• •••••••' : `${d.given_name} ${d.family_name}`}
                          </span>
                          <CountryFlag value={d.nationality} showName={false} />
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-400 truncate">
                          {d.constructor_name} • {hideWinners ? '–' : `${d.wins} wins`}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono font-black text-base tabular-nums text-slate-950 dark:text-[#00F0FF]">
                        {hideWinners ? '---' : d.points}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Constructors Column */}
          <div>
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-300 dark:border-white/10 text-[11px] font-mono uppercase tracking-[0.14em] text-slate-600 dark:text-slate-400 font-semibold">
              <span>Top 3 Constructors — 2026 WCC</span>
              <span>PTS</span>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-white/[0.06]">
              {top3Teams.map((t) => {
                const color = getTeamColor(t.constructor_name);
                return (
                  <button
                    key={t.constructor_id}
                    type="button"
                    onClick={() => onNavigate('teams')}
                    className="w-full text-left flex items-center justify-between gap-4 py-3.5 px-2 -mx-2 rounded-xl hover:bg-white dark:hover:bg-white/[0.03] hover:translate-x-1 transition-all duration-200 group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-1 h-7 rounded-full shrink-0" style={{ backgroundColor: color }} />
                      <span className="font-mono text-xs font-bold w-6 text-slate-600 dark:text-slate-400">
                        P{t.position}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-cyan-700 dark:group-hover:text-[#00F0FF] transition-colors truncate">
                            {hideWinners ? '•••••••' : t.constructor_name}
                          </span>
                          <CountryFlag value={t.nationality} showName={false} />
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-400 truncate">
                          {hideWinners ? '–' : `${t.wins} Grand Prix wins`}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono font-black text-base tabular-nums text-slate-950 dark:text-[#00F0FF]">
                        {hideWinners ? '---' : t.points}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Interactive Module Launchpad */}
      <section className="pt-4 border-t border-slate-200 dark:border-white/[0.08] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          {
            id: 'analytics',
            icon: Activity,
            accent: 'text-purple-700 dark:text-purple-400 border-t-purple-500',
            tag: 'Telemetry Suite',
            title: 'Pace & Track Dominance',
            desc: 'Compare tyre degradation, telemetry traces, and 1950–2026 H2H battles.',
          },
          {
            id: 'teams',
            icon: Compass,
            accent: 'text-sky-700 dark:text-sky-400 border-t-sky-500',
            tag: '11 Constructors',
            title: 'Teams, Liveries & Grid',
            desc: 'Official 2026 liveries, driver portraits, leadership & debut history.',
          },
          {
            id: 'circuits',
            icon: MapPin,
            accent: 'text-[#C80500] dark:text-[#E10600] border-t-[#E10600]',
            tag: '24+ Circuits',
            title: 'Circuits Atlas',
            desc: 'Interactive track blueprints, lap records, sectors & historical winners.',
          },
          {
            id: 'calendar',
            icon: CalendarDays,
            accent: 'text-emerald-700 dark:text-emerald-400 border-t-emerald-500',
            tag: '24 Rounds',
            title: '2027 Race Calendar',
            desc: 'Local timezone schedules, Sprint badges, and instant .ics calendar export.',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onNavigate(card.id)}
              className={`hover-lift text-left group rounded-xl border border-slate-200 dark:border-white/10 border-t-[3px] ${card.accent} bg-white dark:bg-[#0D111A] p-5 shadow-xs dark:shadow-none space-y-2`}
            >
              <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider font-bold">
                <span className="inline-flex items-center gap-1.5">
                  <Icon className="w-4 h-4 transition-transform duration-300 group-hover:scale-110" />
                  {card.tag}
                </span>
                <ArrowRight className="w-3.5 h-3.5 opacity-60 transition-transform duration-300 group-hover:translate-x-1" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">{card.title}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{card.desc}</p>
            </button>
          );
        })}
      </section>
    </div>
  );
}
