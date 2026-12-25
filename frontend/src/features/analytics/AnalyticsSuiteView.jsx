import React, { useEffect, useMemo, useState } from 'react';
import {
  LineChart as LineChartIcon,
  Gauge,
  Users,
  Trophy,
  Download,
  Flag,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  BarChart,
  Bar,
} from 'recharts';
import { analyticsApi } from '../../api/analyticsApi';
import { calendarApi } from '../../api/domainApis';
import { usePreferences } from '../../store/preferences';
import { formatLapTime, formatSpeed } from '../../utils/formatters';
import { getAccessibleAccentColor, getTeamColor } from '../../utils/theme';
import { EraNotice, SeasonSelect, SectionHeader } from '../../components/ui/Primitives';
import SessionAnalysisView from './SessionAnalysisView';

const DISTINCT_DRIVER_PALETTE = {
  light: ['#C80500', '#007A6E', '#0056B3', '#D97706', '#7C3AED', '#DB2777', '#059669', '#2563EB', '#B45309', '#4F46E5', '#BE123C', '#0E7490'],
  dark: ['#F43F5E', '#27F4D2', '#60A5FA', '#FBBF24', '#A78BFA', '#F472B6', '#34D399', '#38BDF8', '#FB923C', '#818CF8', '#FF5C77', '#22D3EE'],
};

const DRIVER_OPTIONS_22 = [
  { num: 12, code: 'ANT', name: 'Kimi Antonelli', id: 'antonelli', color: '#27F4D2' },
  { num: 63, code: 'RUS', name: 'George Russell', id: 'russell', color: '#27F4D2' },
  { num: 16, code: 'LEC', name: 'Charles Leclerc', id: 'leclerc', color: '#E8002D' },
  { num: 44, code: 'HAM', name: 'Lewis Hamilton', id: 'hamilton', color: '#E8002D' },
  { num: 3, code: 'VER', name: 'Max Verstappen', id: 'max_verstappen', color: '#2446AC' },
  { num: 6, code: 'HAD', name: 'Isack Hadjar', id: 'hadjar', color: '#2446AC' },
  { num: 1, code: 'NOR', name: 'Lando Norris', id: 'norris', color: '#FF8000' },
  { num: 81, code: 'PIA', name: 'Oscar Piastri', id: 'piastri', color: '#FF8000' },
  { num: 14, code: 'ALO', name: 'Fernando Alonso', id: 'alonso', color: '#009575' },
  { num: 55, code: 'SAI', name: 'Carlos Sainz', id: 'sainz', color: '#279DFA' },
  { num: 27, code: 'HUL', name: 'Nico Hülkenberg', id: 'hulkenberg', color: '#F54122' },
  { num: 11, code: 'PER', name: 'Sergio Pérez', id: 'perez', color: '#F2F2F2' },
];

function PaceTooltip({ active, payload, label, paceChartMode, isLight }) {
  if (!active || !payload?.length) return null;
  const sorted = [...payload]
    .filter((entry) => Number.isFinite(entry.value))
    .sort((a, b) => (a.value ?? 0) - (b.value ?? 0));
  if (!sorted.length) return null;

  return (
    <div
      className={`pointer-events-none rounded-xl border px-3 py-2.5 shadow-lg backdrop-blur-md text-xs font-mono ${
        isLight
          ? 'bg-white/95 border-slate-300 text-slate-900'
          : 'bg-[#0B0F19]/92 border-white/15 text-slate-100'
      }`}
    >
      <div className="mb-1.5 pb-1 border-b border-slate-200 dark:border-white/10 font-bold text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {paceChartMode === 'laps' ? `Race Lap ${label}` : `Stint Age: Lap ${label}`}
      </div>
      <div className={`grid gap-x-3.5 gap-y-1 ${sorted.length > 12 ? 'grid-cols-3' : sorted.length > 4 ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {sorted.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-2.5 tabular-nums">
            <span className="inline-flex items-center gap-1.5 font-bold">
              <span className="size-2 rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
              {entry.name}
            </span>
            <span className="font-semibold">{formatLapTime(entry.value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AnalyticsSuiteView({ initialTab = 'session' }) {
  const { speedUnit, selectedSeason, theme } = usePreferences();
  const isLight = theme === 'light';
  const [activeTab, setActiveTab] = useState(initialTab === 'h2h' ? 'teammates' : initialTab);
  const [season, setSeason] = useState(Math.min(2026, selectedSeason || 2026));
  const [roundNum, setRoundNum] = useState(23);
  const [scheduleRaces, setScheduleRaces] = useState([]);

  // Teammate H2H (All 11 teams) state
  const [teammateData, setTeammateData] = useState(null);
  const [teammateLoading, setTeammateLoading] = useState(false);

  // Tab A state
  const [cleanAirOnly, setCleanAirOnly] = useState(true);
  const [paceData, setPaceData] = useState(null);
  const [paceChartMode, setPaceChartMode] = useState('laps');
  const [hoveredPaceDriver, setHoveredPaceDriver] = useState(null);

  // Tab B state (0 = auto fastest clean lap for each driver)
  const [telD1, setTelD1] = useState(12);
  const [telD2, setTelD2] = useState(3);
  const [telLap, setTelLap] = useState(0);
  const [telData, setTelData] = useState(null);

  // Tab D state
  const [eraFilter, setEraFilter] = useState('all');
  const [explorerData, setExplorerData] = useState(null);
  const [explorerChartMode, setExplorerChartMode] = useState('drivers');

  // Keep schedule synced for accurate GP round names when switching seasons
  useEffect(() => {
    if (activeTab !== 'pace' && activeTab !== 'telemetry') return;
    let active = true;
    calendarApi
      .getSeasonCalendar(season)
      .then((res) => {
        if (!active) return;
        const races = res?.races || [];
        setScheduleRaces(races);
        if (races.length > 0 && roundNum > races.length) {
          setRoundNum(races.length);
        }
      })
      .catch(() => {
        if (active) setScheduleRaces([]);
      });
    return () => {
      active = false;
    };
  }, [season, activeTab]);

  // Fetch active tab data
  useEffect(() => {
    let active = true;
    if (activeTab === 'teammates') {
      setTeammateLoading(true);
      analyticsApi
        .getTeammateH2H(season)
        .then((res) => active && setTeammateData(res))
        .catch(() => {})
        .finally(() => active && setTeammateLoading(false));
    } else if (activeTab === 'pace') {
      analyticsApi
        .getRacePace(season, roundNum, cleanAirOnly)
        .then((res) => {
          if (!active) return;
          setPaceData(res);
        })
        .catch(() => {});
    } else if (activeTab === 'telemetry') {
      analyticsApi
        .getTelemetryCompare(season, roundNum, telD1, telD2, telLap)
        .then((res) => {
          if (!active) return;
          setTelData(res);
          const availNums = (res?.drivers || []).map((d) => d.driver_number);
          if (availNums.length >= 2) {
            if (!availNums.includes(telD1)) setTelD1(availNums[0]);
            if (!availNums.includes(telD2)) setTelD2(availNums[1]);
          }
        })
        .catch(() => {});
    } else if (activeTab === 'explorer') {
      analyticsApi
        .getSeasonExplorer(season, eraFilter)
        .then((res) => active && setExplorerData(res))
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [activeTab, season, roundNum, cleanAirOnly, telD1, telD2, telLap, eraFilter]);

  // Transform either lap-by-lap pace evolution or longest single-stint degradation for all drivers
  const paceChartRows = useMemo(() => {
    if (paceChartMode === 'laps' && paceData?.lap_pace_series?.length) {
      const byLap = {};
      paceData.lap_pace_series.forEach((pt) => {
        if (!byLap[pt.lap]) byLap[pt.lap] = { x: pt.lap };
        byLap[pt.lap][pt.driver_code] = pt.lap_time;
      });
      return Object.values(byLap).sort((a, b) => a.x - b.x);
    }
    if (!paceData?.degradation_curves?.length) return [];
    const byAge = {};
    paceData.degradation_curves.forEach((pt) => {
      if (!byAge[pt.tyre_age]) byAge[pt.tyre_age] = { x: pt.tyre_age };
      byAge[pt.tyre_age][pt.driver_code] = pt.lap_time;
    });
    return Object.values(byAge).sort((a, b) => a.x - b.x);
  }, [paceData, paceChartMode]);

  // Convert telemetry speeds if user prefers mph
  const telTraceDisplay = useMemo(() => {
    if (!telData?.trace) return [];
    const factor = speedUnit === 'mph' ? 0.621371 : 1.0;
    return telData.trace.map((pt) => ({
      ...pt,
      d1_speed_unit: Math.round(pt.d1_speed * factor),
      d2_speed_unit: Math.round(pt.d2_speed * factor),
    }));
  }, [telData, speedUnit]);

  // 1-Click Shareable PNG Snapshot Generator (Canvas API)
  const exportPngSnapshot = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Carbon background
    ctx.fillStyle = '#0B0E14';
    ctx.fillRect(0, 0, 1200, 630);

    // Top racing accent bar
    ctx.fillStyle = '#E10600';
    ctx.fillRect(0, 0, 1200, 8);

    // Header
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 38px sans-serif';
    ctx.fillText('PITWALL MOTORSPORT ANALYTICS', 56, 78);

    ctx.fillStyle = '#00F0FF';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(`SEASON ${season}  •  ROUND ${roundNum}  •  VIEW: ${activeTab.toUpperCase()}`, 56, 114);

    // Summary Card Box
    ctx.fillStyle = '#12161F';
    ctx.strokeStyle = '#2A3245';
    ctx.lineWidth = 2;
    ctx.fillRect(56, 150, 1088, 390);
    ctx.strokeRect(56, 150, 1088, 390);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = 'bold 22px monospace';
    let rows = [];
    if (activeTab === 'pace' && paceData?.lap_distributions?.length) {
      rows = paceData.lap_distributions.slice(0, 6).map(
        (d, i) => `P${i + 1}  ${d.driver_code.padEnd(4)}  Median: ${formatLapTime(d.median_pace)}   Best: ${formatLapTime(d.best_lap)}   Clean Laps: ${d.clean_laps_count}`
      );
    } else if (activeTab === 'telemetry' && telData?.driver1) {
      rows = [
        `Compare: ${telData.driver1.driver_code} vs ${telData.driver2.driver_code} (Lap ${telLap})`,
        `Unit: ${speedUnit.toUpperCase()}`,
        ...(telData.mini_sectors || []).slice(0, 5).map(
          (s) => `${s.label.padEnd(8)} Dominant: ${s.dominant_driver}  (${s.speed_diff_kmh > 0 ? '+' : ''}${s.speed_diff_kmh} km/h)`
        ),
      ];
    } else if (activeTab === 'teammates' && teammateData?.matchups?.length) {
      rows = teammateData.matchups.slice(0, 6).map(
        (m) => `${m.constructor_name.padEnd(14)} ${m.driver1.code} vs ${m.driver2.code}   Q: ${m.qualifying_h2h?.d1}-${m.qualifying_h2h?.d2}   R: ${m.race_h2h?.d1}-${m.race_h2h?.d2}`
      );
    } else if (explorerData?.racecraft_matrix) {
      rows = explorerData.racecraft_matrix.slice(0, 6).map(
        (r) => `P${String(r.position).padStart(2)}  ${r.driver_code}  ${r.points} pts   Consistency: ${r.finish_consistency}%   Reliability: ${r.reliability_pct}%`
      );
    } else {
      rows = [`Pitwall ${season} Analytics Snapshot`];
    }

    rows.forEach((line, idx) => {
      ctx.fillStyle = idx === 0 ? '#00F0FF' : '#F8FAFC';
      ctx.fillText(line, 92, 215 + idx * 52);
    });

    // Watermark
    ctx.fillStyle = '#64748B';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('Generated by Pitwall F1 Analytics • pitwall.app', 56, 588);

    const link = document.createElement('a');
    link.download = `pitwall-analytics-${season}-${activeTab}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  if (activeTab === 'session') {
    const year = season >= 1950 ? season : 2026;
    return <SessionAnalysisView key={year} season={year} onSeason={setSeason}
      onTool={tab => { setSeason(year); setActiveTab(tab); }} />;
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Motorsport analytics"
        rightContent={
          <div className="flex flex-wrap items-center gap-2">
            <SeasonSelect value={season} onChange={setSeason} maxYear={2026} />
            {(activeTab === 'pace' || activeTab === 'telemetry') && (
              <select
                value={roundNum}
                onChange={(e) => setRoundNum(Number(e.target.value))}
                className="bg-white dark:bg-[#111520] border border-slate-300 dark:border-white/15 rounded-lg px-3 py-1.5 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:border-[#E10600]"
                aria-label="Select Round"
              >
                {scheduleRaces.length > 0
                  ? scheduleRaces.map((r) => (
                      <option key={r.round} value={r.round}>
                        R{r.round} · {r.race_name}
                      </option>
                    ))
                  : Array.from({ length: 24 }, (_, i) => i + 1).map((r) => (
                      <option key={r} value={r}>
                        Round {r}
                      </option>
                    ))}
              </select>
            )}
            {activeTab !== 'session' && <button
              onClick={exportPngSnapshot}
              className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-mono font-bold text-xs flex items-center gap-1.5 hover:opacity-90 transition-opacity"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export PNG Card</span>
            </button>}
          </div>
        }
      />

      <div className="flex flex-wrap gap-1 border-b border-slate-200 dark:border-white/[0.08] pb-3">
        {[
          { id: 'session', label: 'Session analysis', icon: Flag },
          { id: 'teammates', label: 'Teammate H2H (All Teams)', icon: Users },
          { id: 'explorer', label: 'Season Standings Graph', icon: Trophy },
          { id: 'pace', label: 'Pace & Degradation', icon: LineChartIcon },
          { id: 'telemetry', label: 'Telemetry', icon: Gauge },
        ].map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              aria-pressed={isActive}
              className={`px-3 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 transition-all ${
                isActive
                  ? 'bg-[#E10600] text-white shadow-md'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.05] hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2">
                <Icon className="w-4 h-4" />
                <span>{t.label}</span>
              </span>
            </button>
          );
        })}
      </div>


      {/* ==================== TAB TEAMMATES: ALL 11 CONSTRUCTORS H2H MATRIX ==================== */}
      {activeTab === 'teammates' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-4 shadow-sm dark:shadow-none">
            <h2 className="text-lg font-black text-slate-900 dark:text-white">
              {season} Teammate Head-to-Head Matrix
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Constructor-scoped Qualifying and Grand Prix finish duels (including Sprint &amp; GP points scored for each team).
            </p>
          </div>

          {teammateLoading && !teammateData ? (
            <div className="py-16 text-center text-sm font-mono text-slate-500 dark:text-slate-400">
              Aggregating {season} qualifying &amp; race teammate duels...
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {(teammateData?.matchups || []).map((m) => {
                const rawTeam = getTeamColor(m.constructor_name);
                const teamInk = getAccessibleAccentColor(rawTeam, isLight);
                const qTotal = Math.max(1, (m.qualifying_h2h?.d1 || 0) + (m.qualifying_h2h?.d2 || 0));
                const rTotal = Math.max(1, (m.race_h2h?.d1 || 0) + (m.race_h2h?.d2 || 0));
                return (
                  <div
                    key={m.constructor_id}
                    className="relative rounded-2xl border border-slate-300 dark:border-white/10 bg-white dark:bg-[#0D111A] p-5 overflow-hidden flex flex-col justify-between gap-4 shadow-sm dark:shadow-none"
                  >
                    <div className="absolute top-0 left-0 right-0 h-1.5" style={{ backgroundColor: rawTeam }} />
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div>
                        <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          P{m.constructor_position} WCC · {m.constructor_points} PTS
                        </span>
                        <h3 className="text-base font-black text-slate-900 dark:text-white">
                          {m.constructor_name}
                        </h3>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                      {[m.driver1, m.driver2].map((drv, idx) => (
                        <div
                          key={drv.driver_id}
                          className={`rounded-xl p-3 border ${
                            idx === 0
                              ? 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03]'
                              : 'border-slate-200 dark:border-white/10 bg-white dark:bg-transparent'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-black text-sm text-slate-900 dark:text-white">{drv.code}</span>
                            <span className="font-bold tabular-nums" style={{ color: teamInk }}>
                              {drv.points} pts
                            </span>
                          </div>
                          <div className="font-sans text-xs text-slate-600 dark:text-slate-300 truncate mt-0.5">
                            {drv.name}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1.5">
                            {drv.wins}W · {drv.podiums}P · Avg {drv.avg_finish ? `P${drv.avg_finish}` : '—'}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2 pt-1 text-[11px] font-mono">
                      <div>
                        <div className="flex justify-between text-slate-600 dark:text-slate-300 mb-1">
                          <span>{m.driver1.code} {m.qualifying_h2h?.d1 ?? 0}</span>
                          <span className="text-[10px] uppercase tracking-wider text-slate-500">
                            Quali ({m.qualifying_h2h?.shared_rounds ?? 0} shared)
                          </span>
                          <span>{m.qualifying_h2h?.d2 ?? 0} {m.driver2.code}</span>
                        </div>
                        <div className="h-2 rounded-full overflow-hidden flex bg-slate-200 dark:bg-white/10">
                          <div
                            style={{ width: `${((m.qualifying_h2h?.d1 || 0) / qTotal) * 100}%`, backgroundColor: rawTeam }}
                          />
                          <div
                            style={{ width: `${((m.qualifying_h2h?.d2 || 0) / qTotal) * 100}%`, backgroundColor: isLight ? '#64748B' : '#475569' }}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-slate-600 dark:text-slate-300 mb-1">
                          <span>{m.driver1.code} {m.race_h2h?.d1 ?? 0}</span>
                          <span className="text-[10px] uppercase tracking-wider text-slate-500">
                            Race ({m.race_h2h?.shared_rounds ?? 0} shared)
                          </span>
                          <span>{m.race_h2h?.d2 ?? 0} {m.driver2.code}</span>
                        </div>
                        <div className="h-2 rounded-full overflow-hidden flex bg-slate-200 dark:bg-white/10">
                          <div
                            style={{ width: `${((m.race_h2h?.d1 || 0) / rTotal) * 100}%`, backgroundColor: rawTeam }}
                          />
                          <div
                            style={{ width: `${((m.race_h2h?.d2 || 0) / rTotal) * 100}%`, backgroundColor: isLight ? '#64748B' : '#475569' }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB A: RACE PACE & DEGRADATION ==================== */}
      {activeTab === 'pace' && (
        <div className="space-y-5">
          {paceData?.era_notice && <EraNotice title="Telemetry Era Boundary" message={paceData.era_notice} />}

          {paceData?.telemetry_available && (
            <>
              <div className="pb-4 border-b border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
                <span className="text-slate-600 dark:text-slate-300 font-bold">
                  Full Grid Comparison · {(paceData.drivers || []).length} Drivers Plotted
                </span>

                <button
                  onClick={() => setCleanAirOnly(!cleanAirOnly)}
                  className={`px-3 py-1.5 rounded-lg border font-bold ${
                    cleanAirOnly
                      ? 'bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-[#00D26A]'
                      : 'border-slate-300 dark:border-white/15 text-slate-600 dark:text-slate-300 hover:border-slate-400 dark:hover:border-white/30'
                  }`}
                >
                  {cleanAirOnly ? '✓ Clean-Air Outlier Filter ON' : 'Raw Laps (Inc. Pit/SC)'}
                </button>
              </div>

              <div className="space-y-6">
                <div className="pt-2 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-bold uppercase text-sm text-slate-900 dark:text-white">
                      {paceChartMode === 'laps' ? 'Clean Race Pace Progression' : 'Longest Stint Tyre Degradation'}
                    </h3>
                    <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-[#0D111A] p-0.5 border border-slate-200 dark:border-white/10 font-mono text-[11px]">
                      <button
                        type="button"
                        onClick={() => setPaceChartMode('laps')}
                        className={`px-2 py-1 rounded-md font-bold ${paceChartMode === 'laps' ? 'bg-white dark:bg-[#232D3D] text-slate-950 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}
                      >
                        Race Laps
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaceChartMode('stint')}
                        className={`px-2 py-1 rounded-md font-bold ${paceChartMode === 'stint' ? 'bg-white dark:bg-[#232D3D] text-slate-950 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}
                      >
                        Single Stint
                      </button>
                    </div>
                  </div>
                  <div className="h-80 sm:h-96">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={paceChartRows}>
                        <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#E2E8F0' : '#2A3245'} opacity={isLight ? 0.8 : 0.4} />
                        <XAxis dataKey="x" tick={{ fill: isLight ? '#475569' : '#94A3B8', fontSize: 11 }} />
                        <YAxis tick={{ fill: isLight ? '#475569' : '#94A3B8', fontSize: 11 }} domain={['auto', 'auto']} tickFormatter={(v) => formatLapTime(v).slice(0, -2)} />
                        <Tooltip
                          cursor={{ stroke: isLight ? '#475569' : '#94A3B8', strokeDasharray: '3 3', strokeOpacity: 0.6 }}
                          content={(props) => <PaceTooltip {...props} paceChartMode={paceChartMode} isLight={isLight} />}
                        />
                        {(paceData.drivers || []).map((drv, i) => {
                          const palette = isLight ? DISTINCT_DRIVER_PALETTE.light : DISTINCT_DRIVER_PALETTE.dark;
                          const isDimmed = hoveredPaceDriver != null && hoveredPaceDriver !== drv.driver_code;
                          const isFocused = hoveredPaceDriver === drv.driver_code;
                          return (
                            <Line
                              key={drv.driver_code}
                              type="monotone"
                              dataKey={drv.driver_code}
                              stroke={palette[i % palette.length]}
                              strokeDasharray={i >= palette.length ? '5 3' : undefined}
                              strokeOpacity={isDimmed ? 0.14 : isFocused ? 1 : 0.9}
                              strokeWidth={hoveredPaceDriver != null ? (isFocused ? 3.5 : 1.4) : 1.85}
                              connectNulls
                              isAnimationActive={false}
                              dot={false}
                            />
                          );
                        })}
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1" aria-label="Pace driver legend">
                    {(paceData.drivers || []).map((drv, i) => {
                      const palette = isLight ? DISTINCT_DRIVER_PALETTE.light : DISTINCT_DRIVER_PALETTE.dark;
                      const stroke = palette[i % palette.length];
                      const isFocused = hoveredPaceDriver === drv.driver_code;
                      return (
                        <span
                          key={drv.driver_code}
                          title={drv.driver_name}
                          onMouseEnter={() => setHoveredPaceDriver(drv.driver_code)}
                          onMouseLeave={() => setHoveredPaceDriver(null)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 font-mono text-xs font-bold cursor-default transition-colors ${
                            isFocused
                              ? 'bg-slate-100 text-slate-950 dark:bg-[#232D3D] dark:text-white'
                              : 'border-slate-200 bg-slate-50/70 text-slate-800 dark:border-white/10 dark:bg-[#171d29]/60 dark:text-slate-200'
                          }`}
                          style={isFocused ? { borderColor: stroke } : undefined}
                        >
                          <span
                            aria-hidden="true"
                            className="w-3.5 shrink-0 border-t-2"
                            style={{
                              borderColor: stroke,
                              borderTopStyle: i >= palette.length ? 'dashed' : 'solid',
                            }}
                          />
                          {drv.driver_code}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* Pace Distribution Summary Table */}
                <div className="pt-4 border-t border-slate-200 dark:border-white/[0.08] overflow-x-auto">
                  <h3 className="font-bold uppercase text-sm text-slate-900 dark:text-white mb-4">
                    Lap Pace Distribution Summary
                  </h3>
                  <table className="w-full text-left font-mono text-xs tabular-nums">
                    <thead>
                      <tr className="text-slate-500 dark:text-slate-400 border-b border-slate-300 dark:border-white/15 text-[10px] uppercase">
                        <th className="py-2">DRIVER</th>
                        <th className="py-2 text-right">MEDIAN</th>
                        <th className="py-2 text-right">BEST</th>
                        <th className="py-2 text-right">STD DEV</th>
                        <th className="py-2 text-right">LAPS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-[#2A3245]/50">
                      {(paceData.lap_distributions || []).map((row) => (
                        <tr key={row.driver_number}>
                          <td className="py-2 font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <span className="w-1.5 h-4 rounded-full" style={{ backgroundColor: row.team_colour }} />
                            {row.driver_code}
                          </td>
                          <td className="py-2 text-right font-bold text-[#007A85] dark:text-[#00F0FF]">{formatLapTime(row.median_pace)}</td>
                          <td className="py-2 text-right text-slate-700 dark:text-slate-300">{formatLapTime(row.best_lap)}</td>
                          <td className="py-2 text-right text-slate-500">±{row.std_dev}s</td>
                          <td className="py-2 text-right text-slate-500">{row.clean_laps_count}/{row.total_laps_count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ==================== TAB B: TELEMETRY & TRACK DOMINANCE ==================== */}
      {activeTab === 'telemetry' && (
        <div className="space-y-5">
          {telData?.era_notice && <EraNotice title="Telemetry Notice" message={telData.era_notice} />}

          {telData?.telemetry_available && (
            <>
              <div className="pb-4 border-b border-slate-200 dark:border-white/[0.08] grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono text-xs">
                <div>
                  <label className="block text-[10px] text-slate-500 uppercase mb-1">Driver A</label>
                  <select
                    value={telD1}
                    onChange={(e) => setTelD1(Number(e.target.value))}
                    className="w-full bg-white dark:bg-[#111520] border border-slate-300 dark:border-white/15 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
                  >
                    {(telData.drivers?.length ? telData.drivers : DRIVER_OPTIONS_22).map((d) => {
                      const num = d.driver_number ?? d.num;
                      const code = d.driver_code ?? d.code;
                      const name = d.driver_name ?? d.name;
                      return (
                        <option key={num} value={num}>#{num} {code} — {name}</option>
                      );
                    })}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 uppercase mb-1">Driver B</label>
                  <select
                    value={telD2}
                    onChange={(e) => setTelD2(Number(e.target.value))}
                    className="w-full bg-white dark:bg-[#111520] border border-slate-300 dark:border-white/15 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
                  >
                    {(telData.drivers?.length ? telData.drivers : DRIVER_OPTIONS_22).map((d) => {
                      const num = d.driver_number ?? d.num;
                      const code = d.driver_code ?? d.code;
                      const name = d.driver_name ?? d.name;
                      return (
                        <option key={num} value={num}>#{num} {code} — {name}</option>
                      );
                    })}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 uppercase mb-1">
                    Lap Selection ({telLap === 0 ? 'Fastest Clean Lap Each' : `Lap ${telLap}`})
                  </label>
                  <div className="flex items-center gap-2">
                    <select
                      value={telLap}
                      onChange={(e) => setTelLap(Number(e.target.value))}
                      className="w-full bg-white dark:bg-[#111520] border border-slate-300 dark:border-white/15 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
                    >
                      <option value={0}>Fastest Clean Laps (Auto)</option>
                      {Array.from({ length: 65 }, (_, i) => i + 1).map((n) => (
                        <option key={n} value={n}>Lap {n}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Track Dominance Mini-Sector Ribbon */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold uppercase text-sm text-slate-900 dark:text-white">
                    12-Segment Track Dominance Map
                  </h3>
                  <span className="text-xs font-mono text-slate-500">
                    {telData.driver1?.driver_code} (Lap {telData.lap1 ?? telData.lap}) vs {telData.driver2?.driver_code} (Lap {telData.lap2 ?? telData.lap}) · Source: {telData.source || 'OpenF1'}
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-12 gap-2 font-mono text-[10px]">
                  {(telData.mini_sectors || []).map((seg) => (
                    <div
                      key={seg.sector_index}
                      className="p-2 border border-slate-200 dark:border-white/10 rounded-lg text-center"
                      style={{ borderTopWidth: '4px', borderTopColor: seg.color }}
                    >
                      <div className="text-slate-500">{seg.label}</div>
                      <div className="font-black text-slate-900 dark:text-white text-xs">{seg.dominant_driver}</div>
                      <div className="text-[9px] text-slate-500">
                        {seg.speed_diff_kmh > 0 ? `+${seg.speed_diff_kmh}` : seg.speed_diff_kmh}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Speed + Delta Traces */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <div className="pt-2">
                  <h3 className="font-bold uppercase text-sm text-slate-900 dark:text-white mb-4">
                    Speed Trace Comparison ({speedUnit.toUpperCase()})
                  </h3>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={telTraceDisplay}>
                        <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#E2E8F0' : '#2A3245'} opacity={isLight ? 0.8 : 0.4} />
                        <XAxis dataKey="distance_m" tick={{ fill: isLight ? '#475569' : '#94A3B8', fontSize: 11 }} />
                        <YAxis tick={{ fill: isLight ? '#475569' : '#94A3B8', fontSize: 11 }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: isLight ? '#FFFFFF' : '#12161F',
                            borderColor: isLight ? '#CBD5E1' : '#2A3245',
                            color: isLight ? '#0F172A' : '#FFFFFF',
                            borderRadius: '0.75rem',
                            fontSize: 12,
                          }}
                        />
                        <Legend />
                        <Line
                          type="monotone"
                          dataKey="d1_speed_unit"
                          name={telData.driver1?.driver_code}
                          stroke={getAccessibleAccentColor(telData.driver1?.color || '#27F4D2', isLight)}
                          strokeWidth={2.25}
                          dot={false}
                        />
                        <Line
                          type="monotone"
                          dataKey="d2_speed_unit"
                          name={telData.driver2?.driver_code}
                          stroke={
                            telData.driver2?.color?.toLowerCase() === telData.driver1?.color?.toLowerCase()
                              ? (isLight ? '#D97706' : '#F59E0B')
                              : getAccessibleAccentColor(telData.driver2?.color || '#E8002D', isLight)
                          }
                          strokeWidth={2.25}
                          dot={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="pt-2">
                  <h3 className="font-bold uppercase text-sm text-slate-900 dark:text-white mb-4">
                    Time Delta Trace (Δt along Lap Distance)
                  </h3>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={telTraceDisplay}>
                        <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#E2E8F0' : '#2A3245'} opacity={isLight ? 0.8 : 0.4} />
                        <XAxis dataKey="distance_m" tick={{ fill: isLight ? '#475569' : '#94A3B8', fontSize: 11 }} />
                        <YAxis tick={{ fill: isLight ? '#475569' : '#94A3B8', fontSize: 11 }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: isLight ? '#FFFFFF' : '#12161F',
                            borderColor: isLight ? '#CBD5E1' : '#2A3245',
                            color: isLight ? '#0F172A' : '#FFFFFF',
                            borderRadius: '0.75rem',
                            fontSize: 12,
                          }}
                        />
                        <Line type="monotone" dataKey="delta_time" name="Delta (s)" stroke="#F59E0B" strokeWidth={2.5} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ==================== TAB D: SEASON STANDINGS GRAPH & ERA EXPLORER (1950–2026) ==================== */}
      {activeTab === 'explorer' && explorerData && (
        <div className="space-y-5">
          {explorerData.era_notice && <EraNotice message={explorerData.era_notice} />}

          <div className="bg-white dark:bg-[#12161F] border border-slate-200 dark:border-[#2A3245] rounded-2xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="font-bold uppercase text-sm text-slate-900 dark:text-white">
                  {season} {explorerChartMode === 'drivers' ? 'Drivers’' : 'Constructors’'} Championship Standings Progression
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Cumulative championship points across every Grand Prix round ({explorerData.data_source === 'jolpica' ? 'Jolpica-F1 Race Results' : 'Season Snapshot'})
                </p>
              </div>
              <div className="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-[#0D111A] p-1 border border-slate-200 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setExplorerChartMode('drivers')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-colors ${
                    explorerChartMode === 'drivers'
                      ? 'bg-white dark:bg-[#232D3D] text-slate-950 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  WDC Drivers (Top 10)
                </button>
                <button
                  type="button"
                  onClick={() => setExplorerChartMode('constructors')}
                  disabled={!explorerData.constructor_progression?.length}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-colors disabled:opacity-40 ${
                    explorerChartMode === 'constructors'
                      ? 'bg-white dark:bg-[#232D3D] text-slate-950 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  WCC Constructors ({explorerData.top_constructor_names?.length || 11})
                </button>
              </div>
            </div>

            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={
                    explorerChartMode === 'constructors' && explorerData.constructor_progression?.length
                      ? explorerData.constructor_progression
                      : explorerData.championship_progression || []
                  }
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#E2E8F0' : '#2A3245'} opacity={isLight ? 0.8 : 0.4} />
                  <XAxis dataKey="round" tick={{ fill: isLight ? '#475569' : '#94A3B8', fontSize: 11 }} />
                  <YAxis tick={{ fill: isLight ? '#475569' : '#94A3B8', fontSize: 11 }} />
                  <Tooltip
                    labelFormatter={(rnd, payload) => {
                      const raceName = payload?.[0]?.payload?.race_name;
                      return raceName ? `R${rnd} · ${raceName}` : `Round ${rnd}`;
                    }}
                    contentStyle={{
                      backgroundColor: isLight ? '#FFFFFF' : '#12161F',
                      borderColor: isLight ? '#CBD5E1' : '#2A3245',
                      color: isLight ? '#0F172A' : '#FFFFFF',
                      borderRadius: '0.75rem',
                      fontSize: 12,
                    }}
                  />
                  <Legend />
                  {explorerChartMode === 'constructors' && explorerData.constructor_progression?.length
                    ? (explorerData.top_constructor_names || []).map((cname, idx) => (
                        <Line
                          key={cname}
                          type="monotone"
                          dataKey={cname}
                          stroke={getAccessibleAccentColor(getTeamColor(cname), isLight)}
                          strokeWidth={2.25}
                          strokeDasharray={idx >= 7 ? '4 2' : undefined}
                          dot={false}
                        />
                      ))
                    : (explorerData.driver_meta || (explorerData.top_driver_codes || []).map((code) => ({ code }))).map(
                        (drv, i) => {
                          const code = drv.code || drv;
                          const palette = isLight ? DISTINCT_DRIVER_PALETTE.light : DISTINCT_DRIVER_PALETTE.dark;
                          const stroke = palette[i % palette.length];
                          return (
                            <Line
                              key={code}
                              type="monotone"
                              dataKey={code}
                              name={drv.name ? `${code} (${drv.constructor_name})` : code}
                              stroke={stroke}
                              strokeWidth={2.25}
                              strokeDasharray={i >= 7 ? '4 2' : undefined}
                              dot={false}
                            />
                          );
                        }
                      )}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-[#12161F] border border-slate-200 dark:border-[#2A3245] rounded-2xl p-5 overflow-x-auto">
              <h3 className="font-bold uppercase text-sm text-slate-900 dark:text-white mb-3">
                Consistency & Racecraft Matrix
              </h3>
              <table className="w-full text-left font-mono text-xs tabular-nums">
                <thead>
                  <tr className="text-slate-500 dark:text-slate-400 border-b border-slate-300 dark:border-white/15 text-[10px]">
                    <th className="py-2">DRIVER</th>
                    <th className="py-2 text-right">PTS</th>
                    <th className="py-2 text-right">GRID Δ</th>
                    <th className="py-2 text-right">CONSISTENCY</th>
                    <th className="py-2 text-right">RELIABILITY</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#2A3245]/50">
                  {(explorerData.racecraft_matrix || []).slice(0, 12).map((r) => (
                    <tr key={r.driver_code}>
                      <td className="py-2 font-bold text-slate-900 dark:text-white">{r.driver_code} ({r.constructor_name})</td>
                      <td className="py-2 text-right font-bold text-[#00F0FF]">{r.points}</td>
                      <td className="py-2 text-right text-slate-600 dark:text-slate-300">{r.avg_grid_delta > 0 ? `+${r.avg_grid_delta}` : r.avg_grid_delta}</td>
                      <td className="py-2 text-right">{r.finish_consistency}%</td>
                      <td className="py-2 text-right text-emerald-500">{r.reliability_pct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-white dark:bg-[#12161F] border border-slate-200 dark:border-[#2A3245] rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold uppercase text-sm text-slate-900 dark:text-white">Era Records Filter</h3>
                <select
                  value={eraFilter}
                  onChange={(e) => setEraFilter(e.target.value)}
                  className="bg-white dark:bg-[#111520] border border-slate-300 dark:border-white/15 rounded-lg px-2.5 py-1 text-xs font-mono text-slate-900 dark:text-white"
                >
                  <option value="all">All Eras (1950–2026)</option>
                  <option value="new_regs_2026">2026 Active Aero</option>
                  <option value="ground_effect">Ground Effect (2022–2025)</option>
                  <option value="hybrid_v6">Turbo-Hybrid (2014–2021)</option>
                  <option value="classic">Classic (1950–2013)</option>
                </select>
              </div>
              <div className="space-y-2.5 font-mono text-xs">
                {(explorerData.era_records || []).map((er) => (
                  <div key={er.era} className="py-3 border-b border-slate-200 dark:border-white/[0.07]">
                    <div className="font-bold text-[#E10600]">{er.label}</div>
                    <div className="font-bold text-slate-900 dark:text-white mt-0.5">{er.champion}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{er.key_stat}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
