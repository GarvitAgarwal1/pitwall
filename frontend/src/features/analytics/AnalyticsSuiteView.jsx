import React, { useEffect, useMemo, useState } from 'react';
import {
  LineChart as LineChartIcon,
  Gauge,
  Users,
  Trophy,
  Download,
  Sliders,
  Filter,
  Sparkles,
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
import { usePreferences } from '../../store/preferences';
import { formatLapTime, formatSpeed } from '../../utils/formatters';
import { EraNotice, SeasonSelect, SectionHeader } from '../../components/ui/Primitives';

const DRIVER_OPTIONS_22 = [
  { num: 12, code: 'ANT', name: 'Kimi Antonelli', id: 'antonelli', color: '#27F4D2' },
  { num: 63, code: 'RUS', name: 'George Russell', id: 'russell', color: '#27F4D2' },
  { num: 16, code: 'LEC', name: 'Charles Leclerc', id: 'leclerc', color: '#E8002D' },
  { num: 44, code: 'HAM', name: 'Lewis Hamilton', id: 'hamilton', color: '#E8002D' },
  { num: 3, code: 'VER', name: 'Max Verstappen', id: 'max_verstappen', color: '#3671C6' },
  { num: 6, code: 'HAD', name: 'Isack Hadjar', id: 'hadjar', color: '#3671C6' },
  { num: 4, code: 'NOR', name: 'Lando Norris', id: 'norris', color: '#FF8000' },
  { num: 81, code: 'PIA', name: 'Oscar Piastri', id: 'piastri', color: '#FF8000' },
  { num: 14, code: 'ALO', name: 'Fernando Alonso', id: 'alonso', color: '#229971' },
  { num: 55, code: 'SAI', name: 'Carlos Sainz', id: 'sainz', color: '#64C4FF' },
  { num: 27, code: 'HUL', name: 'Nico Hülkenberg', id: 'hulkenberg', color: '#F50537' },
  { num: 11, code: 'PER', name: 'Sergio Pérez', id: 'perez', color: '#D4AF37' },
];

export default function AnalyticsSuiteView({ initialTab = 'pace' }) {
  const { speedUnit, selectedSeason } = usePreferences();
  const [activeTab, setActiveTab] = useState(initialTab); // 'pace' | 'telemetry' | 'h2h' | 'explorer'
  const [season, setSeason] = useState(Math.min(2026, selectedSeason || 2026));
  const [roundNum, setRoundNum] = useState(23);

  // Tab A state
  const [cleanAirOnly, setCleanAirOnly] = useState(true);
  const [paceData, setPaceData] = useState(null);
  const [selectedPaceDrivers, setSelectedPaceDrivers] = useState(['ANT', 'VER', 'LEC', 'NOR']);

  // Tab B state
  const [telD1, setTelD1] = useState(12);
  const [telD2, setTelD2] = useState(3);
  const [telLap, setTelLap] = useState(15);
  const [telData, setTelData] = useState(null);

  // Tab C state
  const [h2hD1, setH2hD1] = useState('antonelli');
  const [h2hD2, setH2hD2] = useState('russell');
  const [h2hData, setH2hData] = useState(null);

  // Tab D state
  const [eraFilter, setEraFilter] = useState('all');
  const [explorerData, setExplorerData] = useState(null);

  // Fetch active tab data
  useEffect(() => {
    let active = true;
    if (activeTab === 'pace') {
      analyticsApi
        .getRacePace(season, roundNum, cleanAirOnly)
        .then((res) => active && setPaceData(res))
        .catch(() => {});
    } else if (activeTab === 'telemetry') {
      analyticsApi
        .getTelemetryCompare(season, roundNum, telD1, telD2, telLap)
        .then((res) => active && setTelData(res))
        .catch(() => {});
    } else if (activeTab === 'h2h') {
      analyticsApi
        .getHeadToHead(season, h2hD1, h2hD2)
        .then((res) => active && setH2hData(res))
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
  }, [activeTab, season, roundNum, cleanAirOnly, telD1, telD2, telLap, h2hD1, h2hD2, eraFilter]);

  // Transform degradation curves for Recharts by tyre_age
  const degChartRows = useMemo(() => {
    if (!paceData?.degradation_curves?.length) return [];
    const byAge = {};
    paceData.degradation_curves.forEach((pt) => {
      if (!selectedPaceDrivers.includes(pt.driver_code)) return;
      if (!byAge[pt.tyre_age]) byAge[pt.tyre_age] = { tyre_age: pt.tyre_age };
      byAge[pt.tyre_age][pt.driver_code] = pt.lap_time;
    });
    return Object.values(byAge).sort((a, b) => a.tyre_age - b.tyre_age);
  }, [paceData, selectedPaceDrivers]);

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

  // Combine H2H cumulative points curve
  const h2hPointsRows = useMemo(() => {
    if (!h2hData?.driver1 || !h2hData?.driver2) return [];
    const map = {};
    (h2hData.driver1.round_points || []).forEach((p) => {
      map[p.round] = { round: p.round, d1: p.cumulative_points };
    });
    (h2hData.driver2.round_points || []).forEach((p) => {
      if (!map[p.round]) map[p.round] = { round: p.round };
      map[p.round].d2 = p.cumulative_points;
    });
    return Object.values(map).sort((a, b) => a.round - b.round);
  }, [h2hData]);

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
    } else if (activeTab === 'h2h' && h2hData?.driver1) {
      rows = [
        `${h2hData.driver1.name} (${h2hData.driver1.points} pts, ${h2hData.driver1.wins} wins)`,
        `VS`,
        `${h2hData.driver2.name} (${h2hData.driver2.points} pts, ${h2hData.driver2.wins} wins)`,
        `Quali H2H: ${Object.values(h2hData.qualifying_h2h || {}).join(' - ')}`,
        `Race  H2H: ${Object.values(h2hData.race_h2h || {}).join(' - ')}`,
      ];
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

  return (
    <div className="space-y-6">
      <SectionHeader
        badge="Flagship Analytics Suite"
        subtitle="1950–2026 Multi-Era Historical + 2023–2026 High-Frequency OpenF1 Telemetry"
        title="Pitwall Motorsport Analytics Hub"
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
                {Array.from({ length: 24 }, (_, i) => i + 1).map((r) => (
                  <option key={r} value={r}>
                    Round {r}
                  </option>
                ))}
              </select>
            )}
            <button
              onClick={exportPngSnapshot}
              className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-mono font-bold text-xs flex items-center gap-1.5 hover:opacity-90 transition-opacity"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export PNG Card</span>
            </button>
          </div>
        }
      />

      {/* 4 Flagship Tab Switcher */}
      <div className="flex flex-wrap gap-1 border-b border-slate-200 dark:border-white/[0.08] pb-3">
        {[
          { id: 'pace', label: 'A. Race Pace & Degradation', icon: LineChartIcon, span: '2023–2026' },
          { id: 'telemetry', label: 'B. Telemetry & Track Dominance', icon: Gauge, span: '2023–2026' },
          { id: 'h2h', label: 'C. Driver & Constructor H2H', icon: Users, span: '1950–2026' },
          { id: 'explorer', label: 'D. Season & Era Explorer', icon: Trophy, span: '1950–2026' },
        ].map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex-1 min-w-0 sm:min-w-[180px] px-4 py-2.5 rounded-xl font-mono text-xs font-bold flex items-center justify-between transition-all ${
                isActive
                  ? 'bg-[#E10600] text-white shadow-md'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.05] hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2">
                <Icon className="w-4 h-4" />
                <span>{t.label}</span>
              </span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded ${isActive ? 'bg-black/25' : 'bg-slate-200 dark:bg-[#1C2230]'}`}>
                {t.span}
              </span>
            </button>
          );
        })}
      </div>

      {/* ==================== TAB A: RACE PACE & DEGRADATION ==================== */}
      {activeTab === 'pace' && (
        <div className="space-y-5">
          {paceData?.era_notice && <EraNotice title="Telemetry Era Boundary" message={paceData.era_notice} />}

          {paceData?.telemetry_available && (
            <>
              <div className="pb-4 border-b border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-slate-500 mr-1 flex items-center gap-1">
                    <Filter className="w-3.5 h-3.5" /> Drivers:
                  </span>
                  {(paceData.drivers || []).slice(0, 10).map((d) => {
                    const active = selectedPaceDrivers.includes(d.driver_code);
                    return (
                      <button
                        key={d.driver_code}
                        onClick={() =>
                          setSelectedPaceDrivers((prev) =>
                            prev.includes(d.driver_code)
                              ? prev.filter((x) => x !== d.driver_code)
                              : [...prev, d.driver_code]
                          )
                        }
                        className={`px-2.5 py-1 rounded-lg border font-bold transition-all ${
                          active
                            ? 'text-black border-transparent'
                            : 'border-slate-300 dark:border-white/15 text-slate-600 dark:text-slate-300 hover:border-slate-400 dark:hover:border-white/30'
                        }`}
                        style={active ? { backgroundColor: d.team_colour } : undefined}
                      >
                        {d.driver_code}
                      </button>
                    );
                  })}
                </div>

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

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <div className="pt-2">
                  <h3 className="font-bold uppercase text-sm text-slate-900 dark:text-white mb-4">
                    Tyre Age vs. Lap Time Degradation
                  </h3>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={degChartRows}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#2A3245" opacity={0.4} />
                        <XAxis dataKey="tyre_age" stroke="#64748B" fontSize={11} />
                        <YAxis stroke="#64748B" fontSize={11} domain={['auto', 'auto']} />
                        <Tooltip contentStyle={{ backgroundColor: '#12161F', borderColor: '#2A3245', color: '#fff', fontSize: 12 }} />
                        <Legend />
                        {selectedPaceDrivers.map((code, i) => {
                          const colors = ['#27F4D2', '#3671C6', '#E8002D', '#FF8000', '#F50537', '#D4AF37'];
                          return (
                            <Line
                              key={code}
                              type="monotone"
                              dataKey={code}
                              stroke={colors[i % colors.length]}
                              strokeWidth={2}
                              dot={false}
                            />
                          );
                        })}
                      </LineChart>
                    </ResponsiveContainer>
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
                      {(paceData.lap_distributions || []).slice(0, 12).map((row) => (
                        <tr key={row.driver_number}>
                          <td className="py-2 font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <span className="w-1.5 h-4 rounded-full" style={{ backgroundColor: row.team_colour }} />
                            {row.driver_code}
                          </td>
                          <td className="py-2 text-right font-bold text-[#00F0FF]">{formatLapTime(row.median_pace)}</td>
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
          {telData?.era_notice && <EraNotice title="Telemetry Era Boundary" message={telData.era_notice} />}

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
                    {DRIVER_OPTIONS_22.map((d) => (
                      <option key={d.num} value={d.num}>#{d.num} {d.code} — {d.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 uppercase mb-1">Driver B</label>
                  <select
                    value={telD2}
                    onChange={(e) => setTelD2(Number(e.target.value))}
                    className="w-full bg-white dark:bg-[#111520] border border-slate-300 dark:border-white/15 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
                  >
                    {DRIVER_OPTIONS_22.map((d) => (
                      <option key={d.num} value={d.num}>#{d.num} {d.code} — {d.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 uppercase mb-1">Lap ({telLap})</label>
                  <input
                    type="range"
                    min="1"
                    max="58"
                    value={telLap}
                    onChange={(e) => setTelLap(Number(e.target.value))}
                    className="w-full accent-[#E10600]"
                  />
                </div>
              </div>

              {/* Track Dominance Mini-Sector Ribbon */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold uppercase text-sm text-slate-900 dark:text-white">
                    12-Segment Track Dominance Map
                  </h3>
                  <span className="text-xs font-mono text-slate-500">
                    {telData.driver1?.driver_code} vs {telData.driver2?.driver_code}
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
                        <CartesianGrid strokeDasharray="3 3" stroke="#2A3245" opacity={0.4} />
                        <XAxis dataKey="distance_m" stroke="#64748B" fontSize={11} />
                        <YAxis stroke="#64748B" fontSize={11} />
                        <Tooltip contentStyle={{ backgroundColor: '#12161F', borderColor: '#2A3245', color: '#fff', fontSize: 12 }} />
                        <Legend />
                        <Line type="monotone" dataKey="d1_speed_unit" name={telData.driver1?.driver_code} stroke={telData.driver1?.color || '#27F4D2'} strokeWidth={2} dot={false} />
                        <Line type="monotone" dataKey="d2_speed_unit" name={telData.driver2?.driver_code} stroke={telData.driver2?.color || '#E8002D'} strokeWidth={2} dot={false} />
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
                        <CartesianGrid strokeDasharray="3 3" stroke="#2A3245" opacity={0.4} />
                        <XAxis dataKey="distance_m" stroke="#64748B" fontSize={11} />
                        <YAxis stroke="#64748B" fontSize={11} />
                        <Tooltip contentStyle={{ backgroundColor: '#12161F', borderColor: '#2A3245', color: '#fff', fontSize: 12 }} />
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

      {/* ==================== TAB C: DRIVER & CONSTRUCTOR H2H (1950–2026) ==================== */}
      {activeTab === 'h2h' && (
        <div className="space-y-5">
          <div className="pb-4 border-b border-slate-200 dark:border-white/[0.08] grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-xs">
            <div>
              <label className="block text-[10px] text-slate-500 uppercase mb-1">Driver 1 (ID or Code)</label>
              <input
                type="text"
                value={h2hD1}
                onChange={(e) => setH2hD1(e.target.value)}
                className="w-full bg-slate-50 dark:bg-[#1C2230] border border-slate-200 dark:border-[#2A3245] rounded-lg px-3 py-2 text-slate-900 dark:text-white"
                placeholder="e.g. antonelli, senna, hamilton"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-500 uppercase mb-1">Driver 2 (ID or Code)</label>
              <input
                type="text"
                value={h2hD2}
                onChange={(e) => setH2hD2(e.target.value)}
                className="w-full bg-slate-50 dark:bg-[#1C2230] border border-slate-200 dark:border-[#2A3245] rounded-lg px-3 py-2 text-slate-900 dark:text-white"
                placeholder="e.g. russell, prost, max_verstappen"
              />
            </div>
            <div className="flex items-end gap-1.5 flex-wrap">
              {[
                { label: 'ANT vs RUS', d1: 'antonelli', d2: 'russell', yr: 2026 },
                { label: 'LEC vs HAM', d1: 'leclerc', d2: 'hamilton', yr: 2026 },
                { label: 'SEN vs PRO 88', d1: 'senna', d2: 'prost', yr: 1988 },
              ].map((p) => (
                <button
                  key={p.label}
                  onClick={() => { setH2hD1(p.d1); setH2hD2(p.d2); setSeason(p.yr); }}
                  className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-white/15 hover:border-[#E10600] text-[10px] font-bold text-slate-800 dark:text-slate-200"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {h2hData && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-5 font-mono text-xs">
                <div className="grid grid-cols-2 gap-4">
                  {[h2hData.driver1, h2hData.driver2].map((d, idx) => (
                    <div key={idx} className="border-t-2 border-slate-300 dark:border-white/20 pt-3">
                      <div className="text-sm font-black text-slate-900 dark:text-white">{d.name}</div>
                      <div className="text-[11px] text-slate-500 mb-3">{d.constructor}</div>
                      <div className="space-y-1 tabular-nums">
                        <div className="flex justify-between"><span>Points</span><strong className="text-[#00F0FF]">{d.points}</strong></div>
                        <div className="flex justify-between"><span>Wins / Podiums</span><strong>{d.wins} / {d.podiums}</strong></div>
                        <div className="flex justify-between"><span>Avg Grid → Finish</span><strong>{d.avg_grid} → {d.avg_finish}</strong></div>
                        <div className="flex justify-between"><span>Reliability</span><strong className="text-emerald-500">{d.reliability_pct}%</strong></div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t border-slate-200 dark:border-white/[0.08] space-y-2">
                  <div className="flex justify-between">
                    <span>Qualifying H2H</span>
                    <strong>{Object.entries(h2hData.qualifying_h2h || {}).map(([k, v]) => `${k.toUpperCase()}: ${v}`).join('  vs  ')}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Race Finish H2H</span>
                    <strong>{Object.entries(h2hData.race_h2h || {}).map(([k, v]) => `${k.toUpperCase()}: ${v}`).join('  vs  ')}</strong>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-[#12161F] border border-slate-200 dark:border-[#2A3245] rounded-2xl p-5">
                <h3 className="font-bold uppercase text-sm text-slate-900 dark:text-white mb-4">
                  Season Points Progression ({season})
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={h2hPointsRows}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2A3245" opacity={0.4} />
                      <XAxis dataKey="round" stroke="#64748B" fontSize={11} />
                      <YAxis stroke="#64748B" fontSize={11} />
                      <Tooltip contentStyle={{ backgroundColor: '#12161F', borderColor: '#2A3245', color: '#fff', fontSize: 12 }} />
                      <Legend />
                      <Line type="monotone" dataKey="d1" name={h2hData.driver1?.code} stroke="#27F4D2" strokeWidth={2.5} dot={false} />
                      <Line type="monotone" dataKey="d2" name={h2hData.driver2?.code} stroke="#E10600" strokeWidth={2.5} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB D: SEASON & ERA EXPLORER (1950–2026) ==================== */}
      {activeTab === 'explorer' && explorerData && (
        <div className="space-y-5">
          {explorerData.era_notice && <EraNotice message={explorerData.era_notice} />}

          <div className="bg-white dark:bg-[#12161F] border border-slate-200 dark:border-[#2A3245] rounded-2xl p-5">
            <h3 className="font-bold uppercase text-sm text-slate-900 dark:text-white mb-4">
              {season} Championship Battle Trajectory (Top 6 Contenders)
            </h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={explorerData.championship_progression || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2A3245" opacity={0.4} />
                  <XAxis dataKey="round" stroke="#64748B" fontSize={11} />
                  <YAxis stroke="#64748B" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#12161F', borderColor: '#2A3245', color: '#fff', fontSize: 12 }} />
                  <Legend />
                  {(explorerData.top_driver_codes || []).map((code, i) => {
                    const colors = ['#27F4D2', '#3671C6', '#E8002D', '#FF8000', '#00F0FF', '#F59E0B'];
                    return (
                      <Line key={code} type="monotone" dataKey={code} stroke={colors[i % colors.length]} strokeWidth={2} dot={false} />
                    );
                  })}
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
