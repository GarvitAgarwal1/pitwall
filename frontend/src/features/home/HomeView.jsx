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
  Play,
  Shield,
  Trophy,
  Zap,
} from 'lucide-react';
import { calendarApi, standingsApi } from '../../api/domainApis';
import { usePreferences } from '../../store/preferences';
import { formatCountdown, formatSessionInTimezone } from '../../utils/formatters';
import { getTeamColor } from '../../utils/theme';
import { getDriverProfile } from '../../utils/drivers';
import { StatCard } from '../../components/ui/Primitives';
import Modal from '../../components/common/Modal';

export default function HomeView({ onNavigate }) {
  const { timezone, spoilerFree } = usePreferences();
  const [revealSpoiler, setRevealSpoiler] = useState(false);
  const [cal2026, setCal2026] = useState(null);
  const [drivers2026, setDrivers2026] = useState([]);
  const [constructors2026, setConstructors2026] = useState([]);
  const [selectedDriver, setSelectedDriver] = useState(null);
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
    constructor_name: 'Mercedes',
    points: 736,
    wins: 13,
  };

  const selectedProfile = selectedDriver
    ? getDriverProfile(selectedDriver.driver_code || selectedDriver.given_name)
    : null;

  return (
    <div className="space-y-10">
      {/* 1. Open Hero & 2027 Countdown Strip (Zero heavy container boxes) */}
      <section className="pb-8 border-b border-slate-200 dark:border-white/[0.08]">
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-8">
          <div className="max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.18em] text-[#E10600] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#E10600]" />
              Off-Season Intelligence • 1950–2027 Archive
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-black tracking-tight text-slate-900 dark:text-white leading-[1.08]">
              2026 Wrapped. Next Grid: <span className="text-[#E10600]">2027</span>.
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Full telemetry from the 11-team, 22-car grid—sprint pace degradation, lap-by-lap replay, strategy simulation, and complete Championship history back to 1950.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('analytics')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#E10600] hover:bg-[#c80500] text-white font-semibold text-xs uppercase tracking-wider transition-colors"
              >
                <BarChart3 className="w-4 h-4" />
                Analytics Suite
              </button>
              <button
                type="button"
                onClick={() => onNavigate('replay')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-white/15 hover:border-slate-500 dark:hover:border-white/30 text-slate-800 dark:text-slate-100 font-semibold text-xs uppercase tracking-wider transition-colors"
              >
                <Play className="w-3.5 h-3.5 text-[#E10600]" />
                Session Replay
              </button>
              <button
                type="button"
                onClick={() => onNavigate('strategy')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-white/15 hover:border-slate-500 dark:hover:border-white/30 text-slate-800 dark:text-slate-100 font-semibold text-xs uppercase tracking-wider transition-colors"
              >
                <Layers className="w-3.5 h-3.5 text-cyan-600 dark:text-[#00F0FF]" />
                Strategy Lab
              </button>
            </div>
          </div>

          {/* Flat High-Contrast 2027 Countdowns */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-5 xl:min-w-[300px] shrink-0">
            <div className="border-l-2 border-cyan-500 dark:border-[#00F0FF] pl-4">
              <div className="flex items-center justify-between gap-4 text-[11px] font-mono uppercase tracking-wider">
                <span className="text-cyan-700 dark:text-[#00F0FF] font-bold">2027 Pre-Season Testing</span>
                <span className="text-slate-500 dark:text-slate-400">Bahrain</span>
              </div>
              <div className="text-xl sm:text-2xl font-black font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                {testingCountdown.days}d : {testingCountdown.hours}h : {testingCountdown.minutes}m : {testingCountdown.seconds}s
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                {formatSessionInTimezone('2027-02-24', '07:00:00Z', timezone)}
              </div>
            </div>

            <div className="border-l-2 border-[#E10600] pl-4">
              <div className="flex items-center justify-between gap-4 text-[11px] font-mono uppercase tracking-wider">
                <span className="text-[#E10600] font-bold">Round 1 • Lights Out</span>
                <span className="text-slate-500 dark:text-slate-400">Mar 14</span>
              </div>
              <div className="text-xl sm:text-2xl font-black font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                {r1Countdown.days}d : {r1Countdown.hours}h : {r1Countdown.minutes}m : {r1Countdown.seconds}s
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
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

      {/* 3. 2026 Final Standings Snapshot (Clean Hairline Tables, Clickable Driver Rows) */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-black tracking-tight text-slate-900 dark:text-white">
              2026 Final Championship Snapshot
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Select any driver row to inspect career dossier & telemetry profile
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
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E10600] hover:underline"
            >
              Full 1950–2026 Standings <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 pt-2">
          {/* Drivers Column */}
          <div>
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 dark:border-white/10 text-[11px] font-mono uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400 font-semibold">
              <span>Top 3 Drivers — 2026 WDC</span>
              <span>PTS</span>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-white/[0.06]">
              {top3Drivers.map((d) => {
                const profile = getDriverProfile(d.driver_code);
                const color = getTeamColor(d.constructor_name);
                return (
                  <button
                    key={d.driver_id}
                    type="button"
                    onClick={() => setSelectedDriver(d)}
                    className="w-full text-left flex items-center justify-between gap-4 py-3.5 px-2 -mx-2 rounded-lg hover:bg-slate-100/80 dark:hover:bg-white/[0.03] transition-colors group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-1 h-7 rounded-full shrink-0" style={{ backgroundColor: color }} />
                      <span className="font-mono text-xs font-bold w-6 text-slate-500 dark:text-slate-400">
                        P{d.position}
                      </span>
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-[#E10600] transition-colors truncate">
                          {hideWinners ? '••••• •••••••' : `${d.given_name} ${d.family_name}`}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-400 truncate">
                          {d.constructor_name} • {hideWinners ? '–' : `${d.wins} wins`}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono font-black text-base tabular-nums text-slate-900 dark:text-white">
                        {hideWinners ? '---' : d.points}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Constructors Column */}
          <div>
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 dark:border-white/10 text-[11px] font-mono uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400 font-semibold">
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
                    className="w-full text-left flex items-center justify-between gap-4 py-3.5 px-2 -mx-2 rounded-lg hover:bg-slate-100/80 dark:hover:bg-white/[0.03] transition-colors group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-1 h-7 rounded-full shrink-0" style={{ backgroundColor: color }} />
                      <span className="font-mono text-xs font-bold w-6 text-slate-500 dark:text-slate-400">
                        P{t.position}
                      </span>
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-[#00F0FF] transition-colors truncate">
                          {hideWinners ? '•••••••' : t.constructor_name}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-400 truncate">
                          {t.nationality} • {hideWinners ? '–' : `${t.wins} Grand Prix wins`}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono font-black text-base tabular-nums text-slate-900 dark:text-white">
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

      {/* 4. Core Modules Index (Minimal Hairline Columns) */}
      <section className="pt-4 border-t border-slate-200 dark:border-white/[0.08] grid grid-cols-1 md:grid-cols-3 gap-8">
        <button
          type="button"
          onClick={() => onNavigate('analytics')}
          className="text-left group space-y-2"
        >
          <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-purple-600 dark:text-purple-400 font-bold">
            <span className="inline-flex items-center gap-2">
              <Activity className="w-4 h-4" /> Analytics Suite
            </span>
            <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:translate-x-1 transition-transform" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Pace, Degradation & Track Dominance
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Compare tyre stint slopes, speed-throttle-brake traces, and sector dominance from 2023–2026 alongside historical explorer.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('teams')}
          className="text-left group space-y-2"
        >
          <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-sky-600 dark:text-sky-400 font-bold">
            <span className="inline-flex items-center gap-2">
              <Compass className="w-4 h-4" /> 11 Constructors
            </span>
            <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:translate-x-1 transition-transform" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            2027 Teams & Driver Lineups
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Inspect Audi, Cadillac, Mercedes, Ferrari, Red Bull Racing, McLaren, and full 22-car grid specs and power units.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('calendar')}
          className="text-left group space-y-2"
        >
          <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-emerald-600 dark:text-emerald-400 font-bold">
            <span className="inline-flex items-center gap-2">
              <CalendarDays className="w-4 h-4" /> 2027 Calendar
            </span>
            <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:translate-x-1 transition-transform" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            24 Rounds + Bahrain Testing
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Portimão R9, Madring R15, Istanbul R17, Sprint weekend tags, local timezone conversion, and one-click .ics export.
          </p>
        </button>
      </section>

      {/* Interactive Driver Dossier Modal */}
      <Modal
        isOpen={Boolean(selectedDriver)}
        onClose={() => setSelectedDriver(null)}
        title={selectedDriver ? `${selectedDriver.given_name} ${selectedDriver.family_name} • ${selectedDriver.constructor_name}` : ''}
        icon={Trophy}
        maxWidth="max-w-xl"
      >
        {selectedDriver && (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <div
                className="w-14 h-14 rounded-xl flex items-center justify-center font-mono font-black text-lg text-white shrink-0"
                style={{ backgroundColor: getTeamColor(selectedDriver.constructor_name) }}
              >
                #{selectedDriver.driver_number ?? selectedProfile?.number ?? selectedDriver.driver_code}
              </div>
              <div className="space-y-1">
                <div className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {selectedProfile?.nationality || selectedDriver.nationality || 'Formula 1 Driver'}
                </div>
                <div className="flex flex-wrap gap-4 text-sm">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">2026 Points: </span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">{selectedDriver.points}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">2026 Wins: </span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">{selectedDriver.wins}</span>
                  </div>
                  {selectedProfile?.championships !== undefined && (
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">Titles: </span>
                      <span className="font-mono font-bold text-[#E10600]">{selectedProfile.championships}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {selectedProfile?.biography && (
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed border-t border-slate-200 dark:border-white/[0.08] pt-4">
                {selectedProfile.biography}
              </p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedDriver(null);
                  onNavigate('analytics');
                }}
                className="px-4 py-2 rounded-lg bg-[#E10600] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#c80500] transition-colors"
              >
                Open Telemetry Analytics
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
