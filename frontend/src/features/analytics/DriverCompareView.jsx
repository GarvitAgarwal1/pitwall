import React, { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { ArrowLeftRight } from 'lucide-react';
import { analyticsApi } from '../../api/analyticsApi';
import { standingsApi } from '../../api/domainApis';
import { SeasonSelect, SectionHeader } from '../../components/ui/Primitives';
import { getAccessibleAccentColor, getTeamColor } from '../../utils/theme';
import { usePreferences } from '../../store/preferences';

const CURRENT_SEASON = 2026;

const FALLBACK_2026_DRIVERS = [
  { driver_id: 'antonelli', driver_code: 'ANT', given_name: 'Kimi', family_name: 'Antonelli', constructor_name: 'Mercedes' },
  { driver_id: 'russell', driver_code: 'RUS', given_name: 'George', family_name: 'Russell', constructor_name: 'Mercedes' },
  { driver_id: 'max_verstappen', driver_code: 'VER', given_name: 'Max', family_name: 'Verstappen', constructor_name: 'Red Bull' },
  { driver_id: 'norris', driver_code: 'NOR', given_name: 'Lando', family_name: 'Norris', constructor_name: 'McLaren' },
  { driver_id: 'hamilton', driver_code: 'HAM', given_name: 'Lewis', family_name: 'Hamilton', constructor_name: 'Ferrari' },
  { driver_id: 'leclerc', driver_code: 'LEC', given_name: 'Charles', family_name: 'Leclerc', constructor_name: 'Ferrari' },
  { driver_id: 'piastri', driver_code: 'PIA', given_name: 'Oscar', family_name: 'Piastri', constructor_name: 'McLaren' },
  { driver_id: 'hadjar', driver_code: 'HAD', given_name: 'Isack', family_name: 'Hadjar', constructor_name: 'Red Bull' },
  { driver_id: 'lawson', driver_code: 'LAW', given_name: 'Liam', family_name: 'Lawson', constructor_name: 'RB F1 Team' },
  { driver_id: 'gasly', driver_code: 'GAS', given_name: 'Pierre', family_name: 'Gasly', constructor_name: 'Alpine F1 Team' },
  { driver_id: 'arvid_lindblad', driver_code: 'LIN', given_name: 'Arvid', family_name: 'Lindblad', constructor_name: 'RB F1 Team' },
  { driver_id: 'colapinto', driver_code: 'COL', given_name: 'Franco', family_name: 'Colapinto', constructor_name: 'Alpine F1 Team' },
  { driver_id: 'bearman', driver_code: 'BEA', given_name: 'Oliver', family_name: 'Bearman', constructor_name: 'Haas F1 Team' },
  { driver_id: 'bortoleto', driver_code: 'BOR', given_name: 'Gabriel', family_name: 'Bortoleto', constructor_name: 'Audi' },
  { driver_id: 'hulkenberg', driver_code: 'HUL', given_name: 'Nico', family_name: 'Hülkenberg', constructor_name: 'Audi' },
  { driver_id: 'sainz', driver_code: 'SAI', given_name: 'Carlos', family_name: 'Sainz', constructor_name: 'Williams' },
  { driver_id: 'ocon', driver_code: 'OCO', given_name: 'Esteban', family_name: 'Ocon', constructor_name: 'Haas F1 Team' },
  { driver_id: 'alonso', driver_code: 'ALO', given_name: 'Fernando', family_name: 'Alonso', constructor_name: 'Aston Martin' },
  { driver_id: 'albon', driver_code: 'ALB', given_name: 'Alexander', family_name: 'Albon', constructor_name: 'Williams' },
  { driver_id: 'stroll', driver_code: 'STR', given_name: 'Lance', family_name: 'Stroll', constructor_name: 'Aston Martin' },
  { driver_id: 'perez', driver_code: 'PER', given_name: 'Sergio', family_name: 'Pérez', constructor_name: 'Cadillac' },
  { driver_id: 'bottas', driver_code: 'BOT', given_name: 'Valtteri', family_name: 'Bottas', constructor_name: 'Cadillac' },
];

function DriverBadge({ code, color }) {
  return (
    <div
      className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center font-mono font-black text-white text-base sm:text-lg tracking-wider shrink-0 shadow-sm border border-white/15"
      style={{ backgroundColor: color }}
    >
      {code || 'DRV'}
    </div>
  );
}

function DuelBar({ label, v1, v2, c1, c2, formatFn = (v) => v, lowerIsBetter = false }) {
  const n1 = Number(v1) || 0;
  const n2 = Number(v2) || 0;
  const total = n1 + n2;
  let pct1 = 50;
  let pct2 = 50;
  if (total > 0) {
    if (lowerIsBetter) {
      const inv1 = n1 > 0 ? 1 / n1 : 0;
      const inv2 = n2 > 0 ? 1 / n2 : 0;
      const invTotal = inv1 + inv2;
      if (invTotal > 0) {
        pct1 = (inv1 / invTotal) * 100;
        pct2 = (inv2 / invTotal) * 100;
      }
    } else {
      pct1 = (n1 / total) * 100;
      pct2 = (n2 / total) * 100;
    }
  }

  const d1Wins = lowerIsBetter ? n1 > 0 && (n2 === 0 || n1 < n2) : n1 > n2;
  const d2Wins = lowerIsBetter ? n2 > 0 && (n1 === 0 || n2 < n1) : n2 > n1;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs font-mono">
        <span
          className={`font-black tabular-nums ${d1Wins ? '' : 'text-slate-600 dark:text-slate-400'}`}
          style={d1Wins ? { color: c1 } : undefined}
        >
          {formatFn(v1)}
        </span>
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
          {label}
        </span>
        <span
          className={`font-black tabular-nums ${d2Wins ? '' : 'text-slate-600 dark:text-slate-400'}`}
          style={d2Wins ? { color: c2 } : undefined}
        >
          {formatFn(v2)}
        </span>
      </div>
      <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-slate-200 dark:bg-white/[0.08] p-0.5 gap-0.5">
        <div
          className="h-full rounded-l-full transition-all duration-500"
          style={{ width: `${Math.max(4, pct1)}%`, backgroundColor: c1, opacity: d2Wins ? 0.45 : 1 }}
        />
        <div
          className="h-full rounded-r-full transition-all duration-500"
          style={{ width: `${Math.max(4, pct2)}%`, backgroundColor: c2, opacity: d1Wins ? 0.45 : 1 }}
        />
      </div>
    </div>
  );
}

function getStatusTag(status) {
  if (!status) return null;
  const s = String(status).toLowerCase();
  if (s.includes('disqualified') || s === 'dsq') return 'DSQ';
  if (s.includes('did not start') || s === 'dns') return 'DNS';
  if (s.includes('finished') || s.includes('lap')) return null;
  return 'DNF';
}

function PositionMove({ grid, finish, status }) {
  if (!finish) return <span className="text-slate-400 font-mono text-xs">—</span>;
  const statusTag = getStatusTag(status);
  const delta = grid > 0 && finish > 0 && statusTag !== 'DNS' ? grid - finish : 0;

  let finishStyle =
    'bg-slate-100 text-slate-800 border-slate-300 dark:bg-white/[0.06] dark:text-slate-200 dark:border-white/15';
  if (statusTag) {
    finishStyle =
      'bg-rose-500/12 text-rose-700 border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-400/30';
  } else if (finish === 1) {
    finishStyle =
      'bg-amber-400/20 text-amber-800 border-amber-500/40 dark:bg-amber-400/15 dark:text-amber-300 dark:border-amber-400/35';
  } else if (finish <= 3) {
    finishStyle =
      'bg-sky-500/12 text-sky-800 border-sky-500/30 dark:bg-sky-400/15 dark:text-sky-200 dark:border-sky-400/30';
  } else if (finish <= 10) {
    finishStyle =
      'bg-emerald-500/10 text-emerald-800 border-emerald-500/25 dark:bg-emerald-500/12 dark:text-emerald-300 dark:border-emerald-400/25';
  }

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5 font-mono text-xs tabular-nums">
      <span className="text-slate-500 dark:text-slate-400 text-[11px]">
        P{grid || '?'}
      </span>
      <span className="text-slate-400 dark:text-slate-600" aria-hidden="true">→</span>
      <span
        title={status || undefined}
        className={`inline-flex items-center justify-center rounded-md border px-1.5 py-0.5 text-[11px] font-black leading-none ${finishStyle}`}
      >
        P{finish}
      </span>
      {statusTag ? (
        <span
          title={status}
          className="rounded px-1 py-0.5 text-[10px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300"
        >
          {statusTag}
        </span>
      ) : delta !== 0 ? (
        <span
          className={`text-[10px] font-bold ${
            delta > 0
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-rose-600 dark:text-rose-400'
          }`}
        >
          {delta > 0 ? `▲${delta}` : `▼${Math.abs(delta)}`}
        </span>
      ) : (
        <span className="text-[10px] text-slate-400 dark:text-slate-500">=</span>
      )}
    </div>
  );
}

function EdgeBadge({ winner, drv1Code, drv2Code, c1, c2, prefix }) {
  if (winner !== 'd1' && winner !== 'd2' && winner !== 'tie') {
    return <span className="text-slate-400 font-mono text-xs">—</span>;
  }
  if (winner === 'tie') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-white/15 bg-slate-100 dark:bg-white/[0.06] px-2 py-0.5 text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300">
        {prefix && <span className="opacity-65">{prefix}</span>}TIE
      </span>
    );
  }
  const winColor = winner === 'd1' ? c1 : c2;
  const winCode = winner === 'd1' ? drv1Code : drv2Code;
  return (
    <span
      className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-mono font-black tracking-tight"
      style={{
        color: winColor,
        borderColor: `${winColor}55`,
        backgroundColor: `${winColor}16`,
      }}
    >
      {prefix && <span className="opacity-75 font-semibold">{prefix}</span>}
      {winCode}
    </span>
  );
}

export default function DriverCompareView({ compareParams = {} }) {
  const { theme } = usePreferences();
  const isLight = theme === 'light';

  const [season, setSeason] = useState(() => Number(compareParams?.season) || CURRENT_SEASON);
  const [d1, setD1] = useState(() => String(compareParams?.d1 || 'antonelli'));
  const [d2, setD2] = useState(() => String(compareParams?.d2 || 'russell'));
  const [rosterState, setRosterState] = useState({ season: 2026, drivers: FALLBACK_2026_DRIVERS });
  const roster = rosterState.drivers;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (compareParams?.season) setSeason(Number(compareParams.season));
    if (compareParams?.d1) setD1(String(compareParams.d1));
    if (compareParams?.d2) setD2(String(compareParams.d2));
  }, [compareParams?.season, compareParams?.d1, compareParams?.d2]);

  // Keep URL query synchronized cleanly on state updates
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const qs = new URLSearchParams({ d1, d2, season: String(season) }).toString();
    const nextUrl = `/compare?${qs}`;
    if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
      window.history.replaceState({ tab: 'compare', subId: { d1, d2, season } }, '', nextUrl);
    }
  }, [season, d1, d2]);

  // Load drivers roster for selected season (1950–2026) before H2H when changing seasons
  useEffect(() => {
    let active = true;
    standingsApi
      .getDriverStandings(season)
      .then((res) => {
        if (!active) return;
        const drivers = res?.standings || [];
        if (drivers.length > 0) {
          setRosterState({ season, drivers });
          const ids = drivers.map((x) => String(x.driver_id || '').toLowerCase());
          if (!ids.includes(d1.toLowerCase()) && drivers[0]) {
            setD1(drivers[0].driver_id);
          }
          if (!ids.includes(d2.toLowerCase()) && drivers[1]) {
            setD2(drivers[1].driver_id);
          }
        } else if (season === 2026) {
          setRosterState({ season: 2026, drivers: FALLBACK_2026_DRIVERS });
        } else {
          setRosterState((prev) => ({ season, drivers: prev.drivers }));
        }
      })
      .catch(() => {
        if (!active) return;
        if (season === 2026) {
          setRosterState({ season: 2026, drivers: FALLBACK_2026_DRIVERS });
        } else {
          setRosterState((prev) => ({ season, drivers: prev.drivers }));
        }
      });
    return () => {
      active = false;
    };
  }, [season]);

  // Load detailed H2H comparison only once selected season roster is synchronized
  useEffect(() => {
    if (rosterState.season !== season) {
      setLoading(true);
      return undefined;
    }
    let active = true;
    setLoading(true);
    analyticsApi
      .getHeadToHead(season, d1, d2)
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {
        if (active) setData(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [season, d1, d2, rosterState.season]);

  const drv1 = data?.driver1 || { driver_id: d1, name: d1, code: d1.slice(0, 3).toUpperCase(), constructor: '—', points: 0, wins: 0, podiums: 0, poles: 0, fastest_laps: 0, starts: 0, dnfs: 0, reliability_pct: 0, avg_grid: 0, avg_finish: 0, avg_positions_gained: 0, round_points: [] };
  const drv2 = data?.driver2 || { driver_id: d2, name: d2, code: d2.slice(0, 3).toUpperCase(), constructor: '—', points: 0, wins: 0, podiums: 0, poles: 0, fastest_laps: 0, starts: 0, dnfs: 0, reliability_pct: 0, avg_grid: 0, avg_finish: 0, avg_positions_gained: 0, round_points: [] };

  const c1Raw = getTeamColor(drv1.constructor);
  const c2Raw = getTeamColor(drv2.constructor);
  const c1 = getAccessibleAccentColor(c1Raw, isLight);
  const sameColor = c1Raw.toLowerCase() === c2Raw.toLowerCase();
  const c2 = sameColor ? (isLight ? '#D97706' : '#F59E0B') : getAccessibleAccentColor(c2Raw, isLight);

  const q1 = data?.qualifying_h2h?.[d1] ?? 0;
  const q2 = data?.qualifying_h2h?.[d2] ?? 0;
  const r1 = data?.race_h2h?.[d1] ?? 0;
  const r2 = data?.race_h2h?.[d2] ?? 0;

  const progressionData = useMemo(() => {
    const rbr = data?.round_by_round || [];
    if (rbr.length > 0) {
      return rbr.map((row) => ({
        round: `R${row.round}`,
        race_name: row.race_name,
        d1: row.d1_cumulative,
        d2: row.d2_cumulative,
      }));
    }
    const maxLen = Math.max(drv1.round_points?.length || 0, drv2.round_points?.length || 0);
    const merged = [];
    for (let i = 0; i < maxLen; i += 1) {
      const p1 = drv1.round_points?.[i];
      const p2 = drv2.round_points?.[i];
      merged.push({
        round: `R${p1?.round || p2?.round || i + 1}`,
        d1: p1?.cumulative_points ?? 0,
        d2: p2?.cumulative_points ?? 0,
      });
    }
    return merged;
  }, [data, drv1, drv2]);

  const handleSwap = () => {
    setD1(d2);
    setD2(d1);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        badge="1950–2026 Head-to-Head"
        title="1v1 Driver Comparison"
        subtitle="Select any championship season and compare qualifying pace, race classification duels, Sprint points, reliability, and cumulative championship trajectories."
      />

      {/* Selection Bar */}
      <section className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-4 sm:p-5 shadow-sm dark:shadow-none">
        <div className="grid grid-cols-1 md:grid-cols-[150px_minmax(0,1fr)_auto_minmax(0,1fr)] gap-3 items-end">
          <div className="min-w-0">
            <label className="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Season (1950–2026)
            </label>
            <SeasonSelect value={season} onChange={setSeason} maxYear={2026} className="w-full" />
          </div>

          <div className="min-w-0">
            <label className="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Driver 1
            </label>
            <select
              value={d1}
              onChange={(e) => setD1(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#090D16] px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white truncate"
            >
              {roster.map((drv) => (
                <option key={`d1-${drv.driver_id}`} value={drv.driver_id}>
                  {drv.given_name} {drv.family_name} ({drv.constructor_name})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleSwap}
            title="Swap drivers"
            className="h-9 w-full md:w-10 px-3 rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] text-slate-700 dark:text-slate-200 flex items-center justify-center transition-colors"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>

          <div className="min-w-0">
            <label className="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Driver 2
            </label>
            <select
              value={d2}
              onChange={(e) => setD2(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#090D16] px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white truncate"
            >
              {roster.map((drv) => (
                <option key={`d2-${drv.driver_id}`} value={drv.driver_id}>
                  {drv.given_name} {drv.family_name} ({drv.constructor_name})
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {loading && !data ? (
        <div className="py-20 text-center text-sm font-mono text-slate-500 dark:text-slate-400">
          Loading {season} Grand Prix telemetry & classification duel...
        </div>
      ) : (
        <>
          {data?.scoring_note && (
            <div className="rounded-xl border-l-2 border-amber-500 bg-amber-50/70 dark:bg-amber-500/[0.06] px-4 py-2.5 text-xs text-slate-700 dark:text-slate-200 font-mono">
              {data.scoring_note}
            </div>
          )}

          {/* Faceoff Hero Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {[
              { drv: drv1, color: c1, raw: c1Raw, side: 'DRIVER 01' },
              { drv: drv2, color: c2, raw: c2Raw, side: 'DRIVER 02' },
            ].map(({ drv, color, raw, side }) => (
              <div
                key={side}
                className="relative rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-5 sm:p-6 overflow-hidden shadow-sm dark:shadow-none"
                style={{
                  backgroundImage: isLight
                    ? `radial-gradient(circle at 100% 0%, ${raw}15 0%, transparent 55%)`
                    : `radial-gradient(circle at 100% 0%, ${raw}22 0%, transparent 55%)`,
                }}
              >
                <div className="absolute top-0 left-0 right-0 h-1.5" style={{ backgroundColor: raw }} />
                <div className="flex items-center justify-between gap-4 pt-1">
                  <div className="flex items-center gap-4 min-w-0">
                    <DriverBadge code={drv.code} color={color} />
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono font-bold uppercase tracking-widest" style={{ color }}>
                        {side} · {drv.constructor}
                      </div>
                      <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white truncate">
                        {drv.name}
                      </h2>
                      <div className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                        {drv.starts} Starts · Best Finish {drv.best_finish ? `P${drv.best_finish}` : '—'}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-3xl font-black font-mono tabular-nums" style={{ color }}>
                      {drv.points}
                    </div>
                    <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {season} PTS
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-slate-200 dark:border-white/[0.06] text-center">
                  <div>
                    <div className="text-lg font-black font-mono tabular-nums text-slate-900 dark:text-white">{drv.wins}</div>
                    <div className="text-[10px] font-mono uppercase text-slate-500 dark:text-slate-400">Wins</div>
                  </div>
                  <div>
                    <div className="text-lg font-black font-mono tabular-nums text-slate-900 dark:text-white">{drv.podiums}</div>
                    <div className="text-[10px] font-mono uppercase text-slate-500 dark:text-slate-400">Podiums</div>
                  </div>
                  <div>
                    <div className="text-lg font-black font-mono tabular-nums text-slate-900 dark:text-white">{drv.poles ?? 0}</div>
                    <div className="text-[10px] font-mono uppercase text-slate-500 dark:text-slate-400">Poles</div>
                  </div>
                  <div>
                    <div className="text-lg font-black font-mono tabular-nums text-slate-900 dark:text-white">{drv.fastest_laps ?? 0}</div>
                    <div className="text-[10px] font-mono uppercase text-slate-500 dark:text-slate-400">Fast Laps</div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Duel Bars + Cumulative Points Curve */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <section className="xl:col-span-5 rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-5 space-y-4 shadow-sm dark:shadow-none">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
                  Head-to-Head Metrics
                </h3>
                <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  {drv1.code} vs {drv2.code}
                </span>
              </div>
              <DuelBar label="Qualifying H2H" v1={q1} v2={q2} c1={c1} c2={c2} />
              <DuelBar label="Race Finish H2H" v1={r1} v2={r2} c1={c1} c2={c2} />
              <DuelBar label="Season Points" v1={drv1.points} v2={drv2.points} c1={c1} c2={c2} />
              <DuelBar label="Race Wins" v1={drv1.wins} v2={drv2.wins} c1={c1} c2={c2} />
              <DuelBar label="Podiums" v1={drv1.podiums} v2={drv2.podiums} c1={c1} c2={c2} />
              <DuelBar
                label="Avg Qualifying Grid (Lower = Better)"
                v1={drv1.avg_grid}
                v2={drv2.avg_grid}
                c1={c1}
                c2={c2}
                lowerIsBetter
                formatFn={(v) => (v ? `P${v}` : '—')}
              />
              <DuelBar
                label="Avg Race Finish (Lower = Better)"
                v1={drv1.avg_finish}
                v2={drv2.avg_finish}
                c1={c1}
                c2={c2}
                lowerIsBetter
                formatFn={(v) => (v ? `P${v}` : '—')}
              />
              <DuelBar
                label="Finish Reliability"
                v1={drv1.reliability_pct}
                v2={drv2.reliability_pct}
                c1={c1}
                c2={c2}
                formatFn={(v) => `${v}%`}
              />
            </section>

            <section className="xl:col-span-7 rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-5 space-y-4 shadow-sm dark:shadow-none">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
                    {season} Cumulative Points Progression
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Round-by-round championship trajectory
                  </p>
                </div>
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300">
                  Source: {data?.data_source === 'jolpica' ? 'Jolpica-F1' : 'Snapshot'}
                </span>
              </div>

              <div className="h-[310px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={progressionData} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#E2E8F0' : 'rgba(255,255,255,0.08)'} />
                    <XAxis dataKey="round" tick={{ fill: isLight ? '#475569' : '#94A3B8', fontSize: 11 }} />
                    <YAxis tick={{ fill: isLight ? '#475569' : '#94A3B8', fontSize: 11 }} />
                    <Tooltip
                      labelFormatter={(rnd, payload) => {
                        const raceName = payload?.[0]?.payload?.race_name;
                        return raceName ? `${rnd} · ${raceName}` : rnd;
                      }}
                      contentStyle={{
                        backgroundColor: isLight ? '#FFFFFF' : '#090B10',
                        borderColor: isLight ? '#CBD5E1' : 'rgba(255,255,255,0.14)',
                        color: isLight ? '#0F172A' : '#F8FAFC',
                        borderRadius: '0.75rem',
                        fontSize: '12px',
                      }}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="d1"
                      name={`${drv1.name} (${drv1.code})`}
                      stroke={c1}
                      strokeWidth={2.75}
                      dot={{ r: 2.5 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="d2"
                      name={`${drv2.name} (${drv2.code})`}
                      stroke={c2}
                      strokeWidth={2.75}
                      dot={{ r: 2.5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Round-by-Round Weekend Breakdown — Responsive Cards (Mobile) + Telemetry Grid (Desktop) */}
          {data?.round_by_round?.length > 0 && (
            <section className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] overflow-hidden shadow-sm dark:shadow-none">
              <div className="px-4 sm:px-5 py-4 border-b border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                  <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
                    Round-by-Round Weekend Breakdown
                  </h3>
                  <span className="rounded-full bg-slate-100 dark:bg-white/[0.07] px-2.5 py-0.5 text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300">
                    {data.round_by_round.length} Grands Prix
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] px-2.5 py-1">
                    <span className="text-slate-500 dark:text-slate-400 uppercase font-bold">Quali</span>
                    <span className="font-black" style={{ color: c1 }}>{q1}</span>
                    <span className="text-slate-400">–</span>
                    <span className="font-black" style={{ color: c2 }}>{q2}</span>
                  </div>
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] px-2.5 py-1">
                    <span className="text-slate-500 dark:text-slate-400 uppercase font-bold">Race</span>
                    <span className="font-black" style={{ color: c1 }}>{r1}</span>
                    <span className="text-slate-400">–</span>
                    <span className="font-black" style={{ color: c2 }}>{r2}</span>
                  </div>
                </div>
              </div>

              {/* Desktop Telemetry Matrix */}
              <div className="hidden lg:block">
                <div className="grid grid-cols-[minmax(9.5rem,1.2fr)_minmax(10rem,1fr)_minmax(10rem,1fr)_4.75rem_4.75rem] items-center gap-3 px-5 py-2.5 border-b border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.02] text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <div>Grand Prix</div>
                  <div className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full shrink-0" style={{ backgroundColor: c1 }} />
                    <span>{drv1.code} Grid → Fin · Pts</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full shrink-0" style={{ backgroundColor: c2 }} />
                    <span>{drv2.code} Grid → Fin · Pts</span>
                  </div>
                  <div className="text-center">Quali</div>
                  <div className="text-center">Race</div>
                </div>

                <div className="divide-y divide-slate-200 dark:divide-white/[0.05]">
                  {data.round_by_round.map((row) => {
                    const hasSprint = (row.d1_sprint_points || 0) > 0 || (row.d2_sprint_points || 0) > 0;
                    return (
                      <div
                        key={row.round}
                        className="grid grid-cols-[minmax(9.5rem,1.2fr)_minmax(10rem,1fr)_minmax(10rem,1fr)_4.75rem_4.75rem] items-center gap-3 px-5 py-3 hover:bg-slate-50/90 dark:hover:bg-white/[0.025] transition-colors"
                      >
                        <div className="min-w-0 flex items-center gap-2.5">
                          <span className="inline-flex h-6 min-w-[2.25rem] items-center justify-center rounded-md bg-slate-100 dark:bg-white/[0.06] px-1.5 font-mono text-[11px] font-black text-slate-700 dark:text-slate-200 shrink-0">
                            R{row.round}
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                              {row.race_name}
                            </div>
                            {hasSprint && (
                              <span className="inline-block text-[9px] font-mono font-bold uppercase tracking-wider text-amber-600 dark:text-amber-300">
                                Sprint Weekend
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="min-w-0 flex flex-wrap items-center justify-between gap-2 pr-2">
                          <PositionMove grid={row.d1_grid} finish={row.d1_finish} status={row.d1_status} />
                          <div className="text-right font-mono text-xs tabular-nums whitespace-nowrap">
                            <span className={`font-bold ${row.d1_points > 0 ? '' : 'text-slate-400 dark:text-slate-500'}`} style={row.d1_points > 0 ? { color: c1 } : undefined}>
                              +{row.d1_points}
                            </span>
                            <span className="ml-1.5 text-[10px] text-slate-400 dark:text-slate-500">
                              ({row.d1_cumulative})
                            </span>
                          </div>
                        </div>

                        <div className="min-w-0 flex flex-wrap items-center justify-between gap-2 pr-2">
                          <PositionMove grid={row.d2_grid} finish={row.d2_finish} status={row.d2_status} />
                          <div className="text-right font-mono text-xs tabular-nums whitespace-nowrap">
                            <span className={`font-bold ${row.d2_points > 0 ? '' : 'text-slate-400 dark:text-slate-500'}`} style={row.d2_points > 0 ? { color: c2 } : undefined}>
                              +{row.d2_points}
                            </span>
                            <span className="ml-1.5 text-[10px] text-slate-400 dark:text-slate-500">
                              ({row.d2_cumulative})
                            </span>
                          </div>
                        </div>

                        <div className="flex justify-center">
                          <EdgeBadge winner={row.quali_winner} drv1Code={drv1.code} drv2Code={drv2.code} c1={c1} c2={c2} />
                        </div>

                        <div className="flex justify-center">
                          <EdgeBadge winner={row.race_winner} drv1Code={drv1.code} drv2Code={drv2.code} c1={c1} c2={c2} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Mobile & Tablet Responsive Weekend Cards */}
              <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-3 p-4">
                {data.round_by_round.map((row) => (
                  <div
                    key={`m-${row.round}`}
                    className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02] p-3.5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="inline-flex h-6 min-w-[2.1rem] items-center justify-center rounded-md bg-slate-200/80 dark:bg-white/[0.08] px-1.5 font-mono text-[11px] font-black text-slate-800 dark:text-slate-100 shrink-0">
                          R{row.round}
                        </span>
                        <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {row.race_name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <EdgeBadge prefix="Q" winner={row.quali_winner} drv1Code={drv1.code} drv2Code={drv2.code} c1={c1} c2={c2} />
                        <EdgeBadge prefix="R" winner={row.race_winner} drv1Code={drv1.code} drv2Code={drv2.code} c1={c1} c2={c2} />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {[
                        {
                          code: drv1.code,
                          color: c1,
                          grid: row.d1_grid,
                          finish: row.d1_finish,
                          status: row.d1_status,
                          pts: row.d1_points,
                          cum: row.d1_cumulative,
                        },
                        {
                          code: drv2.code,
                          color: c2,
                          grid: row.d2_grid,
                          finish: row.d2_finish,
                          status: row.d2_status,
                          pts: row.d2_points,
                          cum: row.d2_cumulative,
                        },
                      ].map((side) => (
                        <div
                          key={side.code}
                          className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D111A] p-2.5 space-y-1.5"
                          style={{ borderLeftWidth: '3px', borderLeftColor: side.color }}
                        >
                          <div className="flex items-center justify-between gap-1 font-mono text-xs">
                            <span className="font-black text-slate-900 dark:text-white">{side.code}</span>
                            <span className="tabular-nums text-[11px]">
                              <span className={`font-bold ${side.pts > 0 ? '' : 'text-slate-400'}`} style={side.pts > 0 ? { color: side.color } : undefined}>
                                +{side.pts}
                              </span>
                              <span className="text-slate-400 ml-1">({side.cum})</span>
                            </span>
                          </div>
                          <PositionMove grid={side.grid} finish={side.finish} status={side.status} />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
