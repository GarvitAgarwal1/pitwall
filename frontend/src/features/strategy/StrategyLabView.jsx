import React, { useEffect, useMemo, useState } from 'react';
import { Cpu, Zap, TrendingDown, CheckCircle2, RefreshCw } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceArea,
} from 'recharts';
import { strategyApi } from '../../api/telemetryApis';
import { getTeamColor } from '../../utils/theme';
import { SectionHeader, StatCard } from '../../components/ui/Primitives';

const GRID_DRIVERS = [
  { number: 12, code: 'ANT', name: 'Kimi Antonelli', team: 'Mercedes' },
  { number: 63, code: 'RUS', name: 'George Russell', team: 'Mercedes' },
  { number: 16, code: 'LEC', name: 'Charles Leclerc', team: 'Ferrari' },
  { number: 44, code: 'HAM', name: 'Lewis Hamilton', team: 'Ferrari' },
  { number: 3, code: 'VER', name: 'Max Verstappen', team: 'Red Bull Racing' },
  { number: 6, code: 'HAD', name: 'Isack Hadjar', team: 'Red Bull Racing' },
  { number: 4, code: 'NOR', name: 'Lando Norris', team: 'McLaren' },
  { number: 81, code: 'PIA', name: 'Oscar Piastri', team: 'McLaren' },
  { number: 14, code: 'ALO', name: 'Fernando Alonso', team: 'Aston Martin' },
  { number: 27, code: 'HUL', name: 'Nico Hülkenberg', team: 'Audi' },
  { number: 11, code: 'PER', name: 'Sergio Pérez', team: 'Cadillac' },
];

export default function StrategyLabView() {
  const [driverNumber, setDriverNumber] = useState(12);
  const [currentLap, setCurrentLap] = useState(24);
  const [totalLaps, setTotalLaps] = useState(58);
  const [compound, setCompound] = useState('MEDIUM');
  const [tyreAge, setTyreAge] = useState(16);
  const [gapAhead, setGapAhead] = useState(1.45);
  const [pitWindow, setPitWindow] = useState(null);
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(false);

  const runSimulation = () => {
    setLoading(true);
    Promise.allSettled([
      strategyApi.getPitWindow(202623, driverNumber, {
        tyre_age: tyreAge,
        compound,
        gap_ahead: gapAhead,
        current_lap: currentLap,
        remaining_laps: Math.max(1, totalLaps - currentLap),
      }),
      strategyApi.predictRace(202623, currentLap, totalLaps),
    ])
      .then(([pwRes, prRes]) => {
        if (pwRes.status === 'fulfilled') setPitWindow(pwRes.value);
        if (prRes.status === 'fulfilled') setPredictions(prRes.value?.predictions || []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    runSimulation();
  }, [driverNumber, currentLap, compound, tyreAge]);

  const degradationData = useMemo(() => {
    const rate = pitWindow?.degradation_rate_sec_per_lap || 0.085;
    const cliff = pitWindow?.estimated_cliff_lap || 28;
    const pts = [];
    for (let l = 1; l <= 36; l += 1) {
      const cliffPen = l > cliff ? (l - cliff) * 0.42 : 0;
      pts.push({
        lap_age: l,
        lap_time: Number((86.2 + l * rate + cliffPen).toFixed(3)),
      });
    }
    return pts;
  }, [pitWindow]);

  return (
    <div className="space-y-6">
      <SectionHeader
        badge="22-Car Strategy Lab"
        subtitle="Calibrated for 11-Team Grid • Powered by /api/v1/strategy"
        title="Pit Window & Race Result Simulator"
        rightContent={
          <button
            onClick={runSimulation}
            className="px-4 py-2 rounded-xl bg-[#E10600] hover:bg-red-700 text-white font-mono font-bold text-xs flex items-center gap-2"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Re-Simulate</span>
          </button>
        }
      />

      {/* Controls */}
      <div className="pb-5 border-b border-slate-200 dark:border-white/[0.08] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 font-mono text-xs">
        <div>
          <label className="block text-[10px] text-slate-500 uppercase mb-1">Target Driver</label>
          <select
            value={driverNumber}
            onChange={(e) => setDriverNumber(Number(e.target.value))}
            className="w-full bg-white dark:bg-[#111520] border border-slate-300 dark:border-white/15 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
          >
            {GRID_DRIVERS.map((d) => (
              <option key={d.number} value={d.number}>
                #{d.number} {d.code} ({d.team})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] text-slate-500 uppercase mb-1">Compound</label>
          <select
            value={compound}
            onChange={(e) => setCompound(e.target.value)}
            className="w-full bg-white dark:bg-[#111520] border border-slate-300 dark:border-white/15 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
          >
            <option value="SOFT">SOFT</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="HARD">HARD</option>
            <option value="INTERMEDIATE">INTERMEDIATE</option>
          </select>
        </div>

        <div>
          <label className="block text-[10px] text-slate-500 uppercase mb-1">Current Lap ({currentLap}/{totalLaps})</label>
          <input
            type="range"
            min="5"
            max="52"
            value={currentLap}
            onChange={(e) => setCurrentLap(Number(e.target.value))}
            className="w-full accent-[#E10600]"
          />
        </div>

        <div>
          <label className="block text-[10px] text-slate-500 uppercase mb-1">Tyre Age ({tyreAge} laps)</label>
          <input
            type="range"
            min="2"
            max="35"
            value={tyreAge}
            onChange={(e) => setTyreAge(Number(e.target.value))}
            className="w-full accent-[#E10600]"
          />
        </div>

        <div>
          <label className="block text-[10px] text-slate-500 uppercase mb-1">Gap Ahead ({gapAhead}s)</label>
          <input
            type="range"
            min="0.3"
            max="5.0"
            step="0.1"
            value={gapAhead}
            onChange={(e) => setGapAhead(Number(e.target.value))}
            className="w-full accent-[#E10600]"
          />
        </div>
      </div>

      {/* KPI Metrics */}
      {pitWindow && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Optimal Pit Lap"
            value={`LAP ${pitWindow.recommended_pit_lap}`}
            subtext={`Window: L${pitWindow.earliest_pit_lap} – L${pitWindow.latest_pit_lap}`}
            accent="red"
            icon={Cpu}
          />
          <StatCard
            label="Undercut Verdict"
            value={pitWindow.undercut_status}
            subtext={`Projected rejoin P${pitWindow.projected_rejoin_position}`}
            accent="green"
            icon={Zap}
          />
          <StatCard
            label="Degradation Slope"
            value={`+${pitWindow.degradation_rate_sec_per_lap.toFixed(3)}s`}
            subtext="per lap thermal wear"
            accent="amber"
            icon={TrendingDown}
          />
          <StatCard
            label="Estimated Tyre Cliff"
            value={`${pitWindow.laps_until_cliff} Laps`}
            subtext={`Cliff at tyre age ${pitWindow.estimated_cliff_lap}`}
            accent="cyan"
            icon={CheckCircle2}
          />
        </div>
      )}

      {/* Charts + 22-Car Finish Predictor */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="pt-2">
          <h3 className="font-bold uppercase text-sm text-slate-900 dark:text-white mb-4">
            Compound Thermal Degradation Curve
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={degradationData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2A3245" opacity={0.4} />
                <XAxis dataKey="lap_age" stroke="#64748B" fontSize={11} />
                <YAxis stroke="#64748B" fontSize={11} domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#12161F', borderColor: '#2A3245', color: '#fff', fontSize: 12 }}
                />
                {pitWindow && (
                  <ReferenceArea x1={pitWindow.earliest_pit_lap} x2={pitWindow.latest_pit_lap} fill="#E10600" fillOpacity={0.12} />
                )}
                <Line type="monotone" dataKey="lap_time" stroke="#00F0FF" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          {pitWindow?.explanation && (
            <p className="text-xs font-mono text-slate-700 dark:text-slate-300 mt-3 border-l-2 border-cyan-500 pl-3 py-1">
              {pitWindow.explanation}
            </p>
          )}
        </div>

        {/* 22-Car Finish Projection */}
        <div className="pt-2 overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold uppercase text-sm text-slate-900 dark:text-white">
              Projected Race Classification ({predictions.length} Cars)
            </h3>
            <span className="text-[10px] font-mono text-[#00F0FF]">From Lap {currentLap}</span>
          </div>
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-[#2A3245]/60 font-mono text-xs">
            {predictions.map((p) => {
              const color = getTeamColor(p.team_name);
              return (
                <div key={p.driver_number} className="py-2 px-2 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 font-black text-slate-900 dark:text-white tabular-nums">
                      P{p.predicted_position}
                    </span>
                    <span className="w-1 h-4 rounded-full" style={{ backgroundColor: color }} />
                    <span className="font-bold text-slate-900 dark:text-white">{p.driver_code}</span>
                    <span className="text-slate-500 text-[11px]">{p.team_name}</span>
                  </div>
                  <div className="flex items-center gap-3 tabular-nums">
                    <span className="text-slate-600 dark:text-slate-300">
                      {p.time_delta_to_winner_sec === 0 ? 'WIN' : `+${p.time_delta_to_winner_sec}s`}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10px]">
                      {Math.round(p.confidence_score * 100)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
