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
import { getDriverProfile } from '../../utils/drivers';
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

function DriverAvatar({ code, name, color }) {
  const profile = getDriverProfile(code);
  const [err, setErr] = useState(false);

  if (!profile?.image || err) {
    return (
      <div
        className="w-16 h-16 rounded-2xl flex items-center justify-center font-mono font-black text-white text-lg shrink-0 shadow-sm"
        style={{ backgroundColor: color }}
      >
        {code || 'DRV'}
      </div>
    );
  }

  return (
    <div
      className="w-16 h-16 rounded-2xl overflow-hidden border-2 shrink-0 bg-slate-100 dark:bg-slate-900"
      style={{ borderColor: color }}
    >
      <img
        src={profile.image}
        alt={name}
        className="w-full h-full object-cover object-top"
        onError={() => setErr(true)}
      />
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

export default function DriverCompareView({ compareParams = {} }) {
  const { theme } = usePreferences();
  const isLight = theme === 'light';

  const [season, setSeason] = useState(() => Number(compareParams?.season) || CURRENT_SEASON);
  const [d1, setD1] = useState(() => String(compareParams?.d1 || 'antonelli'));
  const [d2, setD2] = useState(() => String(compareParams?.d2 || 'russell'));
  const [roster, setRoster] = useState(FALLBACK_2026_DRIVERS);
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

  // Load drivers roster for selected season (1950–2026)
  useEffect(() => {
    let active = true;
    standingsApi
      .getDriverStandings(season)
      .then((res) => {
        if (!active) return;
        const drivers = res?.standings || [];
        if (drivers.length > 0) {
          setRoster(drivers);
          const ids = drivers.map((x) => String(x.driver_id || '').toLowerCase());
          if (!ids.includes(d1.toLowerCase()) && drivers[0]) {
            setD1(drivers[0].driver_id);
          }
          if (!ids.includes(d2.toLowerCase()) && drivers[1]) {
            setD2(drivers[1].driver_id);
          }
        } else if (season === 2026) {
          setRoster(FALLBACK_2026_DRIVERS);
        }
      })
      .catch(() => {
        if (active && season === 2026) setRoster(FALLBACK_2026_DRIVERS);
      });
    return () => {
      active = false;
    };
  }, [season]);

  // Load detailed H2H comparison
  useEffect(() => {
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
  }, [season, d1, d2]);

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
        <div className="grid grid-cols-1 md:grid-cols-[160px_1fr_auto_1fr] gap-3 items-end">
          <div>
            <label className="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Season (1950–2026)
            </label>
            <SeasonSelect value={season} onChange={setSeason} maxYear={2026} className="w-full" />
          </div>

          <div>
            <label className="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Driver 1
            </label>
            <select
              value={d1}
              onChange={(e) => setD1(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#090D16] px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white"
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
            className="h-9 px-3 rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] text-slate-700 dark:text-slate-200 flex items-center justify-center transition-colors"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>

          <div>
            <label className="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Driver 2
            </label>
            <select
              value={d2}
              onChange={(e) => setD2(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#090D16] px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white"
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
                    <DriverAvatar code={drv.code} name={drv.name} color={color} />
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

                <div className="grid grid-cols-4 gap-2 mt-5 pt-4 border-t border-slate-200 dark:border-white/[0.06] text-center">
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
              <div className="flex items-center justify-between">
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
                      contentStyle={{
                        backgroundColor: isLight ? '#FFFFFF' : '#090B10',
                        borderColor: isLight ? '#CBD5E1' : 'rgba(255,255,255,0.14)',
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

          {/* Round-by-Round Duel Table */}
          {data?.round_by_round?.length > 0 && (
            <section className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] overflow-hidden shadow-sm dark:shadow-none">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between">
                <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
                  Round-by-Round Weekend Breakdown ({data.round_by_round.length} Grands Prix)
                </h3>
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  Q {q1}–{q2} · Race {r1}–{r2}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.02] text-slate-600 dark:text-slate-400">
                      <th className="py-2.5 px-4">Rnd</th>
                      <th className="py-2.5 px-4">Grand Prix</th>
                      <th className="py-2.5 px-4">{drv1.code} Grid→Fin</th>
                      <th className="py-2.5 px-4">{drv2.code} Grid→Fin</th>
                      <th className="py-2.5 px-4 text-right">{drv1.code} Pts</th>
                      <th className="py-2.5 px-4 text-right">{drv2.code} Pts</th>
                      <th className="py-2.5 px-4 text-right">Quali Edge</th>
                      <th className="py-2.5 px-4 text-right">Race Edge</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-white/[0.05]">
                    {data.round_by_round.map((row) => (
                      <tr key={row.round} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                        <td className="py-2.5 px-4 font-bold text-slate-700 dark:text-slate-300">R{row.round}</td>
                        <td className="py-2.5 px-4 font-sans font-semibold text-slate-900 dark:text-white">
                          {row.race_name}
                        </td>
                        <td className="py-2.5 px-4 tabular-nums">
                          {row.d1_finish ? `P${row.d1_grid || '?'} → P${row.d1_finish}` : '—'}
                        </td>
                        <td className="py-2.5 px-4 tabular-nums">
                          {row.d2_finish ? `P${row.d2_grid || '?'} → P${row.d2_finish}` : '—'}
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums text-slate-800 dark:text-slate-200">
                          +{row.d1_points} ({row.d1_cumulative})
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums text-slate-800 dark:text-slate-200">
                          +{row.d2_points} ({row.d2_cumulative})
                        </td>
                        <td className="py-2.5 px-4 text-right font-bold">
                          {row.quali_winner === 'd1' ? (
                            <span style={{ color: c1 }}>{drv1.code}</span>
                          ) : row.quali_winner === 'd2' ? (
                            <span style={{ color: c2 }}>{drv2.code}</span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-right font-bold">
                          {row.race_winner === 'd1' ? (
                            <span style={{ color: c1 }}>{drv1.code}</span>
                          ) : row.race_winner === 'd2' ? (
                            <span style={{ color: c2 }}>{drv2.code}</span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
