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
import { getComparisonColors, getContrastTextColor, getTeamColor } from '../../utils/theme';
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
      className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center font-mono font-black text-base sm:text-lg tracking-wider shrink-0 shadow-sm border border-white/15"
      style={{ backgroundColor: color, color: getContrastTextColor(color) }}
    >
      {code || 'DRV'}
    </div>
  );
}

function DuelBar({ label, v1, v2, c1, c2, formatFn = (v) => v, lowerIsBetter = false }) {
  const hasPair = v1 != null && v2 != null;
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

  const d1Wins = hasPair && (lowerIsBetter ? n1 < n2 : n1 > n2);
  const d2Wins = hasPair && (lowerIsBetter ? n2 < n1 : n2 > n1);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs font-mono">
        <span
          className={`font-black tabular-nums ${d1Wins ? '' : 'text-slate-600 dark:text-slate-400'}`}
          style={d1Wins ? { color: c1 } : undefined}
        >
          {v1 == null ? 'N/A' : formatFn(v1)}
        </span>
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
          {label}
        </span>
        <span
          className={`font-black tabular-nums ${d2Wins ? '' : 'text-slate-600 dark:text-slate-400'}`}
          style={d2Wins ? { color: c2 } : undefined}
        >
          {v2 == null ? 'N/A' : formatFn(v2)}
        </span>
      </div>
      <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-slate-200 dark:bg-white/[0.08] p-0.5 gap-0.5">
        <div
          className="h-full rounded-l-full transition-all duration-500"
          style={{ width: `${Math.max(4, pct1)}%`, backgroundColor: hasPair ? c1 : 'transparent', opacity: d2Wins ? 0.45 : 1 }}
        />
        <div
          className="h-full rounded-r-full transition-all duration-500"
          style={{ width: `${Math.max(4, pct2)}%`, backgroundColor: hasPair ? c2 : 'transparent', opacity: d1Wins ? 0.45 : 1 }}
        />
      </div>
    </div>
  );
}

const SESSION_STATES = {
  dnf: ['DNF', 'Did not finish'],
  dns: ['DNS', 'Did not start'],
  dnq: ['DNQ', 'Did not qualify'],
  dnpq: ['DNPQ', 'Did not pre-qualify'],
  dsq: ['DSQ', 'Disqualified'],
  nc: ['NC', 'Not classified'],
  withdrawn: ['WD', 'Withdrawn'],
  no_entry: ['No entry', 'No entry recorded for this driver'],
  no_time: ['No time', 'No qualifying time recorded'],
  no_data: ['No data', 'Session result unavailable'],
};

function SessionDuelCell({
  d1Code, d2Code, v1, v2, state1, state2, status1, status2, classified1, classified2,
  winner, c1, c2, isLight,
}) {
  const sides = [
    { key: 'd1', code: d1Code, val: v1, state: state1, status: status1, rank: classified1, color: c1 },
    { key: 'd2', code: d2Code, val: v2, state: state2, status: status2, rank: classified2, color: c2 },
  ];

  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 w-full font-mono text-xs tabular-nums">
      {sides.map((side, idx) => {
        const classified = side.state === 'classified' && side.val != null;
        const isWin = classified && winner === side.key;
        const [label, description] = classified
          ? [`P${side.val}`, `Position ${side.val}`]
          : SESSION_STATES[side.state] ?? SESSION_STATES.no_data;
        const resultDescription = !classified && side.rank != null
          ? `${description}, classified P${side.rank}`
          : description;
        const winBg = isLight ? `${side.color}16` : `${side.color}24`;
        const winBorder = `${side.color}85`;
        return (
          <React.Fragment key={side.key}>
            {idx === 1 && (
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-600 select-none" aria-hidden="true">
                vs
              </span>
            )}
            <div
              title={side.status && !classified ? `${resultDescription} · ${side.status}` : resultDescription}
              data-h2h-winner={isWin || undefined}
              className={`flex items-center justify-between gap-1.5 rounded-lg border px-2 py-1.5 transition-colors min-w-0 ${
                isWin
                  ? 'shadow-sm'
                  : 'border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02]'
              }`}
              style={isWin ? { backgroundColor: winBg, borderColor: winBorder } : undefined}
            >
              <span
                className={`text-[10px] font-bold tracking-tight truncate ${
                  isWin ? 'text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {side.code}
              </span>
              <span className="inline-flex items-center gap-1 shrink-0">
                <span
                  aria-label={isWin ? `${resultDescription}, ahead` : resultDescription}
                  className={`font-black leading-none ${classified ? 'text-slate-600 dark:text-slate-300' : 'text-[9px] text-slate-600 dark:text-slate-300'}`}
                  style={isWin ? { color: side.color } : undefined}
                >
                  {label}
                </span>
              </span>
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
}

function WeekendPointsCell({ p1, p2, c1, c2 }) {
  const d1Lead = p1 != null && p2 != null && p1 > p2;
  const d2Lead = p1 != null && p2 != null && p2 > p1;

  return (
    <div className="inline-flex items-center justify-end gap-1.5 font-mono text-xs tabular-nums whitespace-nowrap">
      <span
        className={d1Lead ? 'font-black' : 'font-semibold text-slate-600 dark:text-slate-300'}
        style={d1Lead ? { color: c1 } : undefined}
        title={p1 == null ? 'Weekend points unavailable' : undefined}
      >
        {p1 == null ? 'N/A' : `+${p1}`}
      </span>
      <span className="text-slate-300 dark:text-slate-700">/</span>
      <span
        className={d2Lead ? 'font-black' : 'font-semibold text-slate-600 dark:text-slate-300'}
        style={d2Lead ? { color: c2 } : undefined}
        title={p2 == null ? 'Weekend points unavailable' : undefined}
      >
        {p2 == null ? 'N/A' : `+${p2}`}
      </span>
    </div>
  );
}

function driverCard(standing, details) {
  return {
    ...details,
    name: details?.name ?? (standing ? `${standing.given_name} ${standing.family_name}` : '—'),
    code: details?.code ?? standing?.driver_code,
    constructor: details?.constructor ?? standing?.constructor_name ?? '—',
    constructor_id: details?.constructor_id || standing?.constructor_id,
    points: standing?.points ?? details?.points,
    wins: standing?.wins ?? details?.wins,
  };
}

export default function DriverCompareView({ compareParams = {} }) {
  const { theme } = usePreferences();
  const isLight = theme === 'light';

  const [season, setSeason] = useState(() => Number(compareParams?.season) || CURRENT_SEASON);
  const [{ d1, d2 }, setDrivers] = useState(() => ({
    d1: String(compareParams?.d1 || 'antonelli'),
    d2: String(compareParams?.d2 || 'russell'),
  }));
  const setD1 = (value) => setDrivers((previous) => ({ ...previous, d1: value }));
  const setD2 = (value) => setDrivers((previous) => ({ ...previous, d2: value }));
  const [rosterState, setRosterState] = useState({ season: 2026, drivers: FALLBACK_2026_DRIVERS });
  const roster = rosterState.drivers;
  const [comparison, setComparison] = useState(null);
  const sameSelection = d1.toLowerCase() === d2.toLowerCase();
  const comparisonKey = JSON.stringify([season, d1, d2]);
  const currentComparison = comparison?.key === comparisonKey ? comparison : null;
  const response = currentComparison?.response;
  const data = response?.data_source === 'unavailable' ? null : response;
  const loadError = currentComparison?.error;
  const rosterReady = rosterState.season === season;
  const linkedPair = season === Number(compareParams.season) && Boolean(compareParams.d1 && compareParams.d2);
  const canCompare = !sameSelection && (linkedPair || (rosterReady && roster.length >= 2));
  const loading = (!rosterReady && !linkedPair) || (canCompare && !currentComparison);

  useEffect(() => {
    if (compareParams?.season) setSeason(Number(compareParams.season));
    if (compareParams?.d1 || compareParams?.d2) {
      setDrivers((previous) => ({
        d1: String(compareParams?.d1 || previous.d1),
        d2: String(compareParams?.d2 || previous.d2),
      }));
    }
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
          const findDriverId = (selection) => {
            const key = selection.trim().toLowerCase();
            const exact = drivers.find((driver) => driver.driver_id.toLowerCase() === key);
            const aliases = drivers.filter((driver) =>
              [driver.driver_code, driver.family_name].some((value) => value?.toLowerCase() === key)
            );
            return exact?.driver_id ?? (aliases.length === 1 ? aliases[0].driver_id : null);
          };
          setDrivers((previous) => {
            const second = findDriverId(previous.d2);
            const first = findDriverId(previous.d1) ?? drivers.find((driver) => driver.driver_id !== second)?.driver_id;
            const nextSecond = second ?? drivers.find((driver) => driver.driver_id !== first)?.driver_id;
            return { d1: first ?? previous.d1, d2: nextSecond ?? previous.d2 };
          });
        } else if (season === 2026) {
          setRosterState({ season: 2026, drivers: FALLBACK_2026_DRIVERS });
        } else {
          setRosterState({ season, drivers: [] });
        }
      })
      .catch(() => {
        if (!active) return;
        if (season === 2026) {
          setRosterState({ season: 2026, drivers: FALLBACK_2026_DRIVERS });
        } else {
          setRosterState({ season, drivers: [] });
        }
      });
    return () => {
      active = false;
    };
  }, [season]);

  // Direct comparison links can load results while the season roster is being fetched.
  useEffect(() => {
    if (!canCompare) return undefined;
    let active = true;
    analyticsApi
      .getHeadToHead(season, d1, d2)
      .then((response) => {
        if (active) setComparison({ key: comparisonKey, response });
      })
      .catch((error) => {
        if (active) setComparison({
          key: comparisonKey,
          error: error.status === 422 ? error.message : 'Round-by-round comparison could not be loaded.',
        });
      });
    return () => {
      active = false;
    };
  }, [season, d1, d2, comparisonKey, canCompare]);

  const standing1 = rosterReady ? roster.find((driver) => driver.driver_id === d1) : null;
  const standing2 = rosterReady ? roster.find((driver) => driver.driver_id === d2) : null;
  const hasStandings = standing1?.points != null && standing2?.points != null;
  const hasCards = Boolean(data || hasStandings);
  const drv1 = driverCard(standing1, data?.driver1);
  const drv2 = driverCard(standing2, data?.driver2);

  const c1Raw = getTeamColor(drv1.constructor_id || drv1.constructor);
  const c2Raw = getTeamColor(drv2.constructor_id || drv2.constructor);
  const [c1, c2] = getComparisonColors(c1Raw, c2Raw, isLight);
  const isGridComparison = data?.qualifying_basis === 'starting_grid';
  const qualifyingLabel = isGridComparison ? 'Starting grid' : 'Qualifying';

  const q1 = data?.qualifying_h2h?.[d1] ?? 0;
  const q2 = data?.qualifying_h2h?.[d2] ?? 0;
  const r1 = data?.race_h2h?.[d1] ?? 0;
  const r2 = data?.race_h2h?.[d2] ?? 0;

  const progressionData = useMemo(() => {
    return (data?.round_by_round || []).map((row) => ({
      round: `R${row.round}`,
      race_name: row.race_name,
      d1: row.d1_cumulative,
      d2: row.d2_cumulative,
    }));
  }, [data]);

  const handleSwap = () => setDrivers((previous) => ({ d1: previous.d2, d2: previous.d1 }));

  return (
    <div className="space-y-6">
      <SectionHeader
        badge="1950–2026 Head-to-Head"
        title="1v1 Driver Comparison"
        subtitle="Compare two drivers’ qualifying positions, race results, and points in the same season."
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
            <label htmlFor="compare-driver-1" className="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Driver 1
            </label>
            <select
              id="compare-driver-1"
              value={d1}
              onChange={(e) => setD1(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#090D16] px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white truncate"
            >
              {roster.map((drv) => (
                <option key={`d1-${drv.driver_id}`} value={drv.driver_id} disabled={drv.driver_id === d2 && !sameSelection}>
                  {drv.given_name} {drv.family_name} ({drv.constructor_name})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleSwap}
            title="Swap drivers"
            aria-label="Swap drivers"
            disabled={sameSelection || roster.length < 2}
            className="h-9 w-full md:w-10 px-3 rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] text-slate-700 dark:text-slate-200 flex items-center justify-center transition-colors"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>

          <div className="min-w-0">
            <label htmlFor="compare-driver-2" className="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Driver 2
            </label>
            <select
              id="compare-driver-2"
              value={d2}
              onChange={(e) => setD2(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#090D16] px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white truncate"
            >
              {roster.map((drv) => (
                <option key={`d2-${drv.driver_id}`} value={drv.driver_id} disabled={drv.driver_id === d1 && !sameSelection}>
                  {drv.given_name} {drv.family_name} ({drv.constructor_name})
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {sameSelection ? (
        <p role="status" className="py-10 text-center text-sm text-slate-600 dark:text-slate-300">Select two different drivers to compare.</p>
      ) : !hasCards && loading ? (
        <div className="py-20 text-center text-sm font-mono text-slate-500 dark:text-slate-400">
          Loading {season} Grand Prix results…
        </div>
      ) : !hasCards ? (
        <p role="status" className="py-10 text-center text-sm text-slate-600 dark:text-slate-300">
          {loadError || `Comparison data is unavailable for ${season}.`}
        </p>
      ) : (
        <>
          {data?.scoring_note && (
            <div className="rounded-xl border-l-2 border-amber-500 bg-amber-50/70 dark:bg-amber-500/[0.06] px-4 py-2.5 text-xs text-slate-700 dark:text-slate-200 font-mono">
              {data.scoring_note}
            </div>
          )}
          {data?.coverage_note && (
            <p role="status" className="text-sm text-slate-600 dark:text-slate-300">{data.coverage_note}</p>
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
                <div className="absolute top-0 left-0 right-0 h-1.5" style={{ backgroundColor: color }} />
                <div className="flex items-center justify-between gap-4 pt-1">
                  <div className="flex items-center gap-4 min-w-0">
                    <DriverBadge code={drv.code} color={color} />
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono font-bold uppercase tracking-widest" style={{ color }}>
                        {side} · {drv.constructor}
                      </div>
                      <h2 className="break-words text-lg sm:text-2xl font-black text-slate-900 dark:text-white">
                        {drv.name}
                      </h2>
                      <div className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                        {drv.starts == null ? 'Season standings' : `${drv.starts} starts · Best finish ${drv.best_finish ? `P${drv.best_finish}` : '—'}`}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-3xl font-black font-mono tabular-nums" style={{ color }}>
                      {drv.points ?? 'N/A'}
                    </div>
                    <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {season} PTS
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-slate-200 dark:border-white/[0.06] text-center">
                  <div>
                    <div className="text-lg font-black font-mono tabular-nums text-slate-900 dark:text-white">{drv.wins ?? 'N/A'}</div>
                    <div className="text-[10px] font-mono uppercase text-slate-500 dark:text-slate-400">Wins</div>
                  </div>
                  <div>
                    <div className="text-lg font-black font-mono tabular-nums text-slate-900 dark:text-white">{drv.podiums ?? 'N/A'}</div>
                    <div className="text-[10px] font-mono uppercase text-slate-500 dark:text-slate-400">Podiums</div>
                  </div>
                  <div>
                    <div className="text-lg font-black font-mono tabular-nums text-slate-900 dark:text-white">{drv.poles ?? 'N/A'}</div>
                    <div className="text-[10px] font-mono uppercase text-slate-500 dark:text-slate-400">{isGridComparison ? 'Grid P1' : 'Poles'}</div>
                  </div>
                  <div>
                    <div className="text-lg font-black font-mono tabular-nums text-slate-900 dark:text-white">{drv.fastest_laps ?? 'N/A'}</div>
                    <div className="text-[10px] font-mono uppercase text-slate-500 dark:text-slate-400">Fast Laps</div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Duel Bars + Cumulative Points Curve */}
          {progressionData.length === 0 && (
            <p role="status" className="text-sm text-slate-600 dark:text-slate-300">
              {loading ? 'Loading round-by-round results…' : loadError || 'Round-by-round results are unavailable.'}
            </p>
          )}
          {progressionData.length > 0 && (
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
              <DuelBar label={`${qualifyingLabel} H2H`} v1={q1} v2={q2} c1={c1} c2={c2} />
              <DuelBar label="Race Finish H2H" v1={r1} v2={r2} c1={c1} c2={c2} />
              <DuelBar label="Season Points" v1={drv1.points} v2={drv2.points} c1={c1} c2={c2} />
              <DuelBar label="Race Wins" v1={drv1.wins} v2={drv2.wins} c1={c1} c2={c2} />
              <DuelBar label="Podiums" v1={drv1.podiums} v2={drv2.podiums} c1={c1} c2={c2} />
              <DuelBar
                label="Average starting position"
                v1={drv1.avg_grid}
                v2={drv2.avg_grid}
                c1={c1}
                c2={c2}
                lowerIsBetter
                formatFn={(v) => `P${v}`}
              />
              <DuelBar
                label="Average classified finish"
                v1={drv1.avg_finish}
                v2={drv2.avg_finish}
                c1={c1}
                c2={c2}
                lowerIsBetter
                formatFn={(v) => `P${v}`}
              />
              <DuelBar
                label="Classified finish rate"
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
                    Points earned in races and Sprints
                  </p>
                </div>
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300">
                  Source: {data?.data_source === 'jolpica' ? 'Jolpica-F1' : 'Snapshot'}
                </span>
              </div>

              {progressionData.some((row) => row.d1 != null || row.d2 != null) ? (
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
                      strokeDasharray="6 3"
                      strokeWidth={2.75}
                      dot={{ r: 2.5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              ) : <p className="text-xs text-slate-600 dark:text-slate-300">Cumulative points are unavailable.</p>}
            </section>
          </div>

          )}
          {/* Round-by-Round Quali & Race Comparison */}
          {data?.round_by_round?.length > 0 && (
            <section className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] overflow-hidden shadow-sm dark:shadow-none">
              <div className="px-4 sm:px-5 py-4 border-b border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                  <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
                    {qualifyingLabel} and race results by round
                  </h3>
                  <span className="rounded-full bg-slate-100 dark:bg-white/[0.07] px-2.5 py-0.5 text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300">
                    {data.round_by_round.length} Grands Prix
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] px-2.5 py-1">
                    <span className="text-slate-500 dark:text-slate-400 uppercase font-bold">{isGridComparison ? 'Grid' : 'Quali'}</span>
                    <span className="font-black" style={{ color: c1 }}>{drv1.code} {q1}</span>
                    <span className="text-slate-400">–</span>
                    <span className="font-black" style={{ color: c2 }}>{q2} {drv2.code}</span>
                  </div>
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] px-2.5 py-1">
                    <span className="text-slate-500 dark:text-slate-400 uppercase font-bold">Race</span>
                    <span className="font-black" style={{ color: c1 }}>{drv1.code} {r1}</span>
                    <span className="text-slate-400">–</span>
                    <span className="font-black" style={{ color: c2 }}>{r2} {drv2.code}</span>
                  </div>
                </div>
              </div>

              {/* Desktop Quali vs Race Comparison Grid */}
              <div className="hidden lg:block">
                <div className="grid grid-cols-[minmax(10rem,1.15fr)_minmax(11.5rem,1fr)_minmax(11.5rem,1fr)_6.25rem] items-center gap-4 px-5 py-2.5 border-b border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.02] text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <div>Grand Prix</div>
                  <div className="text-center">{qualifyingLabel}</div>
                  <div className="text-center">Race Comparison</div>
                  <div className="text-right">Pts ({drv1.code}/{drv2.code})</div>
                </div>

                <div className="divide-y divide-slate-200 dark:divide-white/[0.05]">
                  {data.round_by_round.map((row) => {
                    const hasSprint = row.is_sprint;
                    return (
                      <div
                        key={row.round}
                        className="grid grid-cols-[minmax(10rem,1.15fr)_minmax(11.5rem,1fr)_minmax(11.5rem,1fr)_6.25rem] items-center gap-4 px-5 py-3 hover:bg-slate-50/90 dark:hover:bg-white/[0.025] transition-colors"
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

                        <SessionDuelCell
                          d1Code={drv1.code}
                          d2Code={drv2.code}
                          v1={row.d1_quali}
                          v2={row.d2_quali}
                          state1={row.d1_quali_state}
                          state2={row.d2_quali_state}
                          winner={row.quali_winner}
                          c1={c1}
                          c2={c2}
                          isLight={isLight}
                        />

                        <SessionDuelCell
                          d1Code={drv1.code}
                          d2Code={drv2.code}
                          v1={row.d1_finish}
                          v2={row.d2_finish}
                          state1={row.d1_race_state}
                          state2={row.d2_race_state}
                          classified1={row.d1_classified_position}
                          classified2={row.d2_classified_position}
                          status1={row.d1_status}
                          status2={row.d2_status}
                          winner={row.race_winner}
                          c1={c1}
                          c2={c2}
                          isLight={isLight}
                        />

                        <div className="flex justify-end">
                          <WeekendPointsCell p1={row.d1_points} p2={row.d2_points} c1={c1} c2={c2} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Mobile & Tablet Quali vs Race Comparison Cards */}
              <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-3 p-4">
                {data.round_by_round.map((row) => {
                  const hasSprint = row.is_sprint;
                  return (
                    <div
                      key={`m-${row.round}`}
                      className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02] p-3.5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="inline-flex h-6 min-w-[2.1rem] items-center justify-center rounded-md bg-slate-200/80 dark:bg-white/[0.08] px-1.5 font-mono text-[11px] font-black text-slate-800 dark:text-slate-100 shrink-0">
                            R{row.round}
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                              {row.race_name}
                            </div>
                            {hasSprint && (
                              <div className="text-[9px] font-mono font-bold uppercase tracking-wider text-amber-600 dark:text-amber-300">
                                Sprint Weekend
                              </div>
                            )}
                          </div>
                        </div>
                        <WeekendPointsCell p1={row.d1_points} p2={row.d2_points} c1={c1} c2={c2} />
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="w-11 shrink-0 text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            {isGridComparison ? 'Grid' : 'Quali'}
                          </span>
                          <SessionDuelCell
                            d1Code={drv1.code}
                            d2Code={drv2.code}
                            v1={row.d1_quali}
                            v2={row.d2_quali}
                            state1={row.d1_quali_state}
                            state2={row.d2_quali_state}
                            winner={row.quali_winner}
                            c1={c1}
                            c2={c2}
                            isLight={isLight}
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="w-11 shrink-0 text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Race
                          </span>
                          <SessionDuelCell
                            d1Code={drv1.code}
                            d2Code={drv2.code}
                            v1={row.d1_finish}
                            v2={row.d2_finish}
                            state1={row.d1_race_state}
                            state2={row.d2_race_state}
                            classified1={row.d1_classified_position}
                            classified2={row.d2_classified_position}
                            status1={row.d1_status}
                            status2={row.d2_status}
                            winner={row.race_winner}
                            c1={c1}
                            c2={c2}
                            isLight={isLight}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
