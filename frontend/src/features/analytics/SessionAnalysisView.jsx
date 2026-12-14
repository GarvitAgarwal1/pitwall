import React, { useEffect, useMemo, useState } from 'react';
import { Activity, ArrowUpRight, Flag, Gauge, Timer } from 'lucide-react';
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { analyticsApi } from '../../api/analyticsApi';
import { EraNotice, StatCard } from '../../components/ui/Primitives';
import { usePreferences } from '../../store/preferences';
import { formatDate, formatLapTime, formatSectorTime, formatSpeed } from '../../utils/formatters';

const panel = 'min-w-0 rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#131922]';
const select = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-600 dark:border-white/20 dark:bg-[#171d29] dark:text-slate-100';
const label = 'block space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300';
const muted = 'text-sm leading-relaxed text-slate-600 dark:text-slate-400';
const metrics = [
  { id: 'time', label: 'Lap Times', description: 'Recorded laps with a time. Pit out-laps are hidden by default.' },
  { id: 'position', label: 'Lap Standings', description: 'Running race order at each lap finish across all recorded drivers.' },
  { id: 'delta', label: 'Pace Delta', description: 'Lap time minus the reference driver’s time on the same numbered lap. Negative is quicker.' },
  { id: 'gap', label: 'Gap at Line', description: 'Estimated gap when each driver completes the same numbered lap. Positive means they crossed after the reference driver.' },
];
const colors = {
  light: ['#C80500', '#007A6E', '#0056B3', '#D97706', '#7C3AED', '#DB2777', '#059669', '#2563EB', '#B45309', '#4F46E5', '#BE123C', '#0E7490'],
  dark: ['#F43F5E', '#27F4D2', '#60A5FA', '#FBBF24', '#A78BFA', '#F472B6', '#34D399', '#38BDF8', '#FB923C', '#818CF8', '#FF5C77', '#22D3EE'],
};
const compounds = {
  SOFT: 'bg-[#bd243b] text-white',
  MEDIUM: 'bg-[#f0c64b] text-[#342707]',
  HARD: 'bg-[#edf1f5] text-slate-800 ring-1 ring-inset ring-slate-300',
  INTERMEDIATE: 'bg-[#137046] text-white',
  WET: 'bg-[#1f58ac] text-white',
  UNKNOWN: 'bg-slate-500 text-white',
};

function useAnalysisRequest(key, load) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (key == null) return undefined;
    const controller = new AbortController();
    load(key, controller.signal).then(
      (data) => { if (!controller.signal.aborted) setResult({ key, attempt, data }); },
      () => { if (!controller.signal.aborted) setResult({ key, attempt, error: true }); },
    );
    return () => controller.abort();
  }, [key, attempt, load]);

  const current = result && result.key === key && result.attempt === attempt ? result : null;
  return { data: current?.data, loading: key != null && !current, retry: () => setAttempt((value) => value + 1) };
}

function Feedback({ loading, message, retry }) {
  return (
    <div role="status" className={`${panel} flex flex-wrap items-center gap-3 px-5 py-7 ${muted}`}>
      {loading && <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none" />}
      <span>{message}</span>
      {retry && <button className="font-bold text-red-700 underline dark:text-red-300" onClick={retry}>Retry</button>}
    </div>
  );
}

export default function SessionAnalysisView({ season }) {
  const catalog = useAnalysisRequest(season, analyticsApi.getAnalysisSessions);
  const [meetingChoice, setMeetingChoice] = useState(null);
  const [sessionChoice, setSessionChoice] = useState(null);
  const meetings = catalog.data?.meetings || [];
  const meeting = meetings.find(({ key }) => key === meetingChoice) || meetings[0];
  const session = meeting?.sessions.find(({ key }) => key === sessionChoice)
    || meeting?.sessions.find(({ name }) => name === 'Race') || meeting?.sessions.at(-1);
  const analysis = useAnalysisRequest(session?.key, analyticsApi.getSessionAnalysis);

  if (catalog.loading) return <Feedback loading message="Finding recorded sessions…" />;
  if (catalog.data?.era_notice) return <EraNotice title="Session coverage" message={catalog.data.era_notice} />;
  if (!meeting) return <Feedback message="OpenF1 session listings are unavailable for this season." retry={catalog.retry} />;

  return (
    <section className="space-y-5" aria-label="Recorded session analysis">
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-white via-white to-rose-50 p-4 dark:border-white/10 dark:from-[#161d28] dark:via-[#131821] dark:to-[#321b26] sm:p-6">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(15rem,0.5fr)] lg:items-end">
          <div className="min-w-0">
            <p className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs font-semibold text-red-700 dark:text-rose-300">
              <Flag className="size-4" aria-hidden="true" /> {session.name} <span aria-hidden="true">/</span> {formatDate(session.date, { timeZone: 'UTC' })}
            </p>
            <h2 className="break-words text-2xl font-black tracking-tight text-slate-950 dark:text-white sm:text-4xl">{meeting.name}</h2>
            {meeting.circuit && meeting.circuit !== meeting.name && <p className={`mt-1 ${muted}`}>{meeting.circuit}</p>}
          </div>
          <label className={label}>
            <span>Grand Prix</span>
            <select className={select} value={meeting.key} onChange={(event) => {
              setMeetingChoice(Number(event.target.value));
              setSessionChoice(null);
            }}>
              {meetings.map((entry) => <option key={entry.key} value={entry.key}>{entry.name}</option>)}
            </select>
          </label>
        </div>
        <div role="group" aria-label="Session" className="mt-5 flex flex-wrap gap-2 border-t border-slate-200 pt-4 dark:border-white/10">
          {meeting.sessions.map((entry) => (
            <button key={entry.key} aria-pressed={entry.key === session.key} onClick={() => setSessionChoice(entry.key)}
              className={`rounded-lg border px-3 py-1.5 text-sm font-semibold ${entry.key === session.key
                ? 'border-red-700 bg-red-700 text-white dark:border-rose-300 dark:bg-rose-300 dark:text-slate-950'
                : 'border-slate-300 bg-white text-slate-700 hover:border-red-600 dark:border-white/15 dark:bg-[#171d29] dark:text-slate-200 dark:hover:border-rose-300'}`}>
              {entry.name}
            </button>
          ))}
        </div>
      </div>

      {analysis.loading ? <Feedback loading message="Loading recorded timing and tyre stints…" />
        : analysis.data?.drivers?.length ? <SessionCharts key={session.key} drivers={analysis.data.drivers} />
          : <Feedback message="Recorded laps are unavailable for this session." retry={analysis.retry} />}

      <a href="https://openf1.org/docs/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:underline dark:text-slate-300">
        Timing data from OpenF1 <ArrowUpRight className="size-3" aria-hidden="true" />
      </a>
    </section>
  );
}

function formatMetric(value, id) {
  if (!Number.isFinite(value)) return '—';
  if (id === 'time') return formatLapTime(value);
  if (id === 'position') return `P${value}`;
  return `${value > 0 ? '+' : ''}${value.toFixed(id === 'gap' ? 1 : 3)} s`;
}

function SessionTooltip({ active, payload, label: lapNum, metric, theme }) {
  if (!active || !payload?.length) return null;
  const sorted = [...payload]
    .filter((entry) => Number.isFinite(entry.value))
    .sort((a, b) => (a.value ?? 0) - (b.value ?? 0));
  if (!sorted.length) return null;
  const isDark = theme === 'dark';

  return (
    <div
      className={`pointer-events-none rounded-xl border px-3 py-2.5 shadow-lg backdrop-blur-md text-xs font-mono ${
        isDark
          ? 'bg-[#0B0F19]/92 border-white/15 text-slate-100'
          : 'bg-white/95 border-slate-300 text-slate-900'
      }`}
    >
      <div className="mb-1.5 pb-1 border-b border-slate-200 dark:border-white/10 font-bold text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
        Lap {lapNum}
      </div>
      <div className={`grid gap-x-3.5 gap-y-1 ${sorted.length > 12 ? 'grid-cols-3' : sorted.length > 4 ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {sorted.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-3 tabular-nums">
            <span className="inline-flex items-center gap-1.5 font-bold">
              <span className="size-2 rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
              {entry.name}
            </span>
            <span className="font-semibold">{formatMetric(entry.value, metric)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function SessionCharts({ drivers }) {
  const { theme, speedUnit } = usePreferences();
  const [hoveredDriver, setHoveredDriver] = useState(null);
  const [reference, setReference] = useState(drivers[0].number);
  const [metric, setMetric] = useState('time');
  const [includeOutLaps, setIncludeOutLaps] = useState(false);
  const [includeScOutliers, setIncludeScOutliers] = useState(false);
  const maxLap = Math.max(...drivers.map(({ laps }) => laps.at(-1).number));
  const [firstLap, setFirstLap] = useState(1);
  const [lastLap, setLastLap] = useState(maxLap);
  const [inspectedLap, setInspectedLap] = useState(maxLap);
  const driversByLap = useMemo(() => new Map(drivers.map(({ number, laps }) => [number, new Map(laps.map((lap) => [lap.number, lap]))])), [drivers]);
  const driverMedian = useMemo(() => {
    const out = new Map();
    drivers.forEach((d) => {
      const times = d.laps
        .filter((l) => l.time != null && !l.out_lap && l.number > 1)
        .map((l) => l.time)
        .sort((a, b) => a - b);
      if (times.length) {
        out.set(d.number, times[Math.floor(times.length / 2)]);
      } else if (d.best_lap) {
        out.set(d.number, d.best_lap);
      }
    });
    return out;
  }, [drivers]);
  const targetLap = Math.min(Math.max(1, inspectedLap), maxLap);
  const lapStandings = useMemo(() => (
    drivers
      .map((driver) => {
        const lap = driversByLap.get(driver.number)?.get(targetLap);
        const compound = driver.stints?.find((s) => targetLap >= s.start && targetLap <= s.end)?.compound || 'UNKNOWN';
        return {
          driver,
          lap,
          compound,
          pos: lap?.position ?? null,
        };
      })
      .filter((entry) => entry.lap != null)
      .sort((a, b) => {
        if (a.pos != null && b.pos != null && a.pos !== b.pos) return a.pos - b.pos;
        if (a.pos != null && b.pos == null) return -1;
        if (b.pos != null && a.pos == null) return 1;
        const fa = a.lap?.finish_time ?? a.lap?.time ?? Infinity;
        const fb = b.lap?.finish_time ?? b.lap?.time ?? Infinity;
        return fa - fb;
      })
  ), [drivers, driversByLap, targetLap]);
  const driverColors = colors[theme] || colors.dark;
  const comparesDrivers = metric === 'delta' || metric === 'gap';
  const active = useMemo(
    () =>
      drivers.map((driver, index) => ({
        ...driver,
        color: driverColors[index % driverColors.length],
        dash: index >= driverColors.length ? '5 3' : undefined,
      })),
    [drivers, driverColors],
  );
  const lapNumbers = Array.from({ length: maxLap }, (_, index) => index + 1);
  const availableMetrics = metrics.filter(({ id }) => id === 'time' || id === 'delta'
    || drivers.some(({ laps }) => laps.some((lap) => lap[id === 'gap' ? 'finish_time' : id] != null)));
  const rows = lapNumbers.slice(firstLap - 1, lastLap).map((number) => {
    const row = { lap: number };
    const baseline = driversByLap.get(reference).get(number);
    const refMedian = driverMedian.get(reference);
    active.forEach((driver) => {
      const lap = driversByLap.get(driver.number).get(number);
      if (!lap) return;
      const med = driverMedian.get(driver.number);
      if (metric === 'time' || metric === 'delta') {
        if (lap.time == null || (!includeOutLaps && lap.out_lap)) return;
        if (!includeScOutliers && med && lap.time > med * 1.12) return;
        if (metric === 'delta') {
          if (baseline?.time == null || (!includeOutLaps && baseline.out_lap)) return;
          if (!includeScOutliers && refMedian && baseline.time > refMedian * 1.12) return;
        }
      }
      if (metric === 'gap') {
        if (lap.finish_time == null || baseline?.finish_time == null) return;
        row[`car${driver.number}`] = lap.finish_time - baseline.finish_time;
      } else {
        row[`car${driver.number}`] = metric === 'delta' ? lap.time - baseline.time : lap[metric];
      }
    });
    return row;
  });
  const numeric = rows.some((row) => active.some(({ number }) => Number.isFinite(row[`car${number}`])));
  const axis = theme === 'dark' ? '#b1bdd0' : '#475569';
  const grid = theme === 'dark' ? '#2c3543' : '#e2e8f0';
  const fastest = drivers.find(({ best_lap }) => best_lap != null);
  const speed = drivers.reduce((leader, driver) => driver.top_speed > (leader?.top_speed ?? 0) ? driver : leader, null);
  const stintDrivers = active.filter(({ stints }) => stints.length);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 sm:gap-x-5 [&>*:last-child]:col-span-2 sm:[&>*:last-child]:col-span-1">
        <StatCard icon={Timer} label="Fastest lap" value={fastest ? formatLapTime(fastest.best_lap) : '—'} subtext={fastest && `${fastest.code} · Lap ${fastest.best_lap_number}`} accent="red" />
        <StatCard icon={Gauge} label="Speed trap" value={speed ? formatSpeed(speed.top_speed, true, speedUnit) : '—'} subtext={speed?.name} accent="cyan" />
        <StatCard icon={Activity} label="Drivers recorded" value={drivers.length} subtext={`Highest recorded lap: ${maxLap}`} />
      </div>

      {/* Full-Width Spacious Lap Trace & Standings Chart */}
      <section aria-label="Lap analysis" className={`${panel} p-5 sm:p-6 space-y-5`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
              {metrics.find(({ id }) => id === metric).label}
            </h3>
            <p className={`mt-0.5 ${muted}`}>
              {metrics.find(({ id }) => id === metric).description}
              {(metric === 'time' || metric === 'delta') && !includeScOutliers
                ? ' Safety Car / pit spikes bridged cleanly.'
                : ''}
            </p>
          </div>
          <div role="group" aria-label="Chart metric" className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#0d121a] border border-slate-200 dark:border-white/10">
            {availableMetrics.map(({ id, label: metricLabel }) => (
              <button key={id} aria-pressed={id === metric} onClick={() => setMetric(id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${id === metric
                  ? 'bg-white text-slate-950 shadow-sm dark:bg-[#293345] dark:text-white'
                  : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'}`}>
                {metricLabel}
              </button>
            ))}
          </div>
        </div>

        {numeric ? (
          <div className="h-[400px] sm:h-[500px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rows} margin={{ top: 12, bottom: 8, left: 6, right: 18 }} accessibilityLayer>
                <CartesianGrid stroke={grid} vertical={false} strokeDasharray="3 4" />
                <XAxis dataKey="lap" stroke={axis} tickLine={false} tickMargin={10} fontSize={12} minTickGap={22} />
                <YAxis width={68} stroke={axis} tickLine={false} axisLine={false} fontSize={12}
                  reversed={metric === 'position'} allowDecimals={metric !== 'position'}
                  domain={metric === 'position' ? [1, drivers.length] : ['auto', 'auto']}
                  tickFormatter={(value) => metric === 'time' ? formatLapTime(value).slice(0, -2) : formatMetric(value, metric).replace(/\.0+ s$/, ' s')} />
                {comparesDrivers && <ReferenceLine y={0} stroke={axis} strokeDasharray="5 4" />}
                <Tooltip
                  cursor={{ stroke: axis, strokeDasharray: '3 3', strokeOpacity: 0.6 }}
                  content={(props) => <SessionTooltip {...props} metric={metric} theme={theme} />}
                />
                {active.map((driver) => {
                  const isDimmed = hoveredDriver != null && hoveredDriver !== driver.number;
                  const isFocused = hoveredDriver === driver.number;
                  return (
                    <Line
                      key={driver.number}
                      name={driver.code}
                      dataKey={`car${driver.number}`}
                      stroke={driver.color}
                      strokeDasharray={driver.dash}
                      strokeOpacity={isDimmed ? 0.14 : isFocused ? 1 : 0.9}
                      type={metric === 'position' ? 'stepAfter' : 'monotone'}
                      strokeWidth={hoveredDriver != null ? (isFocused ? 3.5 : 1.4) : 1.95}
                      connectNulls
                      isAnimationActive={false}
                      dot={false}
                      activeDot={{ r: 4.5, strokeWidth: 0 }}
                    />
                  );
                })}
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : <p role="status" className={`my-16 text-center ${muted}`}>No readings recorded for these laps.</p>}

        {/* Clean Controls + Full-Grid Legend */}
        <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-white/10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-end gap-3">
              <label className={label}>First lap
                <select className={select} value={firstLap} onChange={(event) => setFirstLap(Number(event.target.value))}>
                  {lapNumbers.slice(0, lastLap).map((lap) => <option key={lap}>{lap}</option>)}
                </select>
              </label>
              <label className={label}>Last lap
                <select className={select} value={lastLap} onChange={(event) => setLastLap(Number(event.target.value))}>
                  {lapNumbers.slice(firstLap - 1).map((lap) => <option key={lap}>{lap}</option>)}
                </select>
              </label>
              {comparesDrivers && <label className={label}>Reference driver
                <select className={select} value={reference} onChange={(event) => setReference(Number(event.target.value))}>
                  {drivers.map((driver) => <option key={driver.number} value={driver.number}>{driver.code}</option>)}
                </select>
              </label>}
            </div>

            {(metric === 'time' || metric === 'delta') && (
              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input type="checkbox" checked={includeOutLaps} onChange={(event) => setIncludeOutLaps(event.target.checked)} className="accent-red-700" />
                  Include pit out-laps
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input type="checkbox" checked={includeScOutliers} onChange={(event) => setIncludeScOutliers(event.target.checked)} className="accent-red-700" />
                  Include SC / pit-in spikes
                </label>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <h4 className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              All {active.length} Drivers Plotted · Hover a driver to highlight curve
            </h4>
            <div className="flex flex-wrap gap-1.5" aria-label="Driver color legend">
              {active.map((driver) => {
                const isFocused = hoveredDriver === driver.number;
                return (
                  <span
                    key={driver.number}
                    title={driver.name}
                    onMouseEnter={() => setHoveredDriver(driver.number)}
                    onMouseLeave={() => setHoveredDriver(null)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 font-mono text-xs font-bold transition-colors cursor-default ${
                      isFocused
                        ? 'bg-slate-100 text-slate-950 dark:bg-[#232d3d] dark:text-white shadow-sm'
                        : 'border-slate-200 bg-slate-50/70 text-slate-800 dark:border-white/10 dark:bg-[#171d29]/60 dark:text-slate-200'
                    }`}
                    style={isFocused ? { borderColor: driver.color } : undefined}
                  >
                    <span
                      aria-hidden="true"
                      className="w-3.5 shrink-0 border-t-2"
                      style={{
                        borderColor: driver.color,
                        borderTopStyle: driver.dash ? 'dashed' : 'solid',
                      }}
                    />
                    <span>{driver.code}</span>
                    {driver.last_position != null && (
                      <span className="text-[10px] opacity-60 font-normal">P{driver.last_position}</span>
                    )}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Each-Lap Standing & Lap Time Classification Table */}
      <section className={`${panel} p-4 sm:p-5`} aria-label="Each lap standing classification">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Each-Lap Standing &amp; Timing — Lap {targetLap} / {maxLap}
            </h3>
            <p className={`mt-1 ${muted}`}>
              Scrub any lap to inspect running classification order, sector times, tyre compound, and trap speed on that lap.
            </p>
          </div>
          <div className="flex items-center gap-2 font-mono text-xs">
            <button
              type="button"
              onClick={() => setInspectedLap(Math.max(1, targetLap - 1))}
              disabled={targetLap <= 1}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-white/15 disabled:opacity-40 font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/10"
            >
              Prev
            </button>
            <select
              aria-label="Select lap standing"
              value={targetLap}
              onChange={(event) => setInspectedLap(Number(event.target.value))}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-bold text-slate-900 dark:border-white/20 dark:bg-[#171d29] dark:text-slate-100"
            >
              {lapNumbers.map((num) => (
                <option key={num} value={num}>
                  Lap {num}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setInspectedLap(Math.min(maxLap, targetLap + 1))}
              disabled={targetLap >= maxLap}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-white/15 disabled:opacity-40 font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/10"
            >
              Next
            </button>
          </div>
        </div>

        <div className="mt-3">
          <input
            type="range"
            min={1}
            max={maxLap}
            value={targetLap}
            onChange={(event) => setInspectedLap(Number(event.target.value))}
            className="w-full accent-[#E10600] cursor-pointer"
            aria-label="Lap slider"
          />
        </div>

        <div className="mt-4 overflow-x-auto max-h-80 overflow-y-auto" tabIndex={0}>
          <table className="w-full min-w-[38rem] text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-600 dark:border-white/15 dark:text-slate-300 sticky top-0 bg-white dark:bg-[#131922]">
              <tr>
                <th className="py-2 pr-3">Pos</th>
                <th className="py-2 pr-3">Driver</th>
                <th className="py-2 pr-3">Tyre</th>
                <th className="py-2 pr-3 text-right">Lap Time</th>
                <th className="py-2 pr-3 text-right">S1</th>
                <th className="py-2 pr-3 text-right">S2</th>
                <th className="py-2 pr-3 text-right">S3</th>
                <th className="py-2 pr-3 text-right">Trap</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono tabular-nums text-slate-800 dark:divide-white/10 dark:text-slate-100">
              {lapStandings.map(({ driver, lap, compound, pos }, idx) => (
                <tr key={driver.number} className="hover:bg-slate-50 dark:hover:bg-white/[0.03]">
                  <td className="py-2 pr-3 font-black">{pos != null ? `P${pos}` : `~${idx + 1}`}</td>
                  <th scope="row" className="py-2 pr-3 font-sans">
                    <span className="font-mono font-bold mr-1.5">{driver.code}</span>
                    <span className="text-slate-600 dark:text-slate-400">{driver.name}</span>
                  </th>
                  <td className="py-2 pr-3">
                    <span className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${compounds[compound] || compounds.UNKNOWN}`}>
                      {compound === 'UNKNOWN' ? '—' : compound[0]}
                    </span>
                  </td>
                  <td className="py-2 pr-3 text-right font-bold">
                    {lap.time == null ? '—' : formatLapTime(lap.time)}
                    {lap.out_lap && <span className="ml-1 text-[10px] text-amber-500">PIT</span>}
                  </td>
                  {lap.sectors.map((sVal, sIdx) => (
                    <td key={sIdx} className="py-2 pr-3 text-right">
                      {sVal == null ? '—' : formatSectorTime(sVal)}
                    </td>
                  ))}
                  <td className="py-2 pr-3 text-right">
                    {lap.speed == null ? '—' : formatSpeed(lap.speed, true, speedUnit)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {!!stintDrivers.length && (
        <section className={`${panel} p-4 sm:p-5`}>
          <h3 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">Tyre stints</h3>
          <p className={`mt-1 ${muted}`}>Recorded compounds across the full session for all drivers.</p>
          <div className="my-4 flex flex-wrap gap-x-3 gap-y-2 text-xs text-slate-600 dark:text-slate-300">
            {Object.entries(compounds).filter(([name]) => stintDrivers.some(({ stints }) => stints.some(({ compound }) => compound === name))).map(([name, style]) => (
              <span key={name} className="inline-flex items-center gap-1.5"><span aria-hidden="true" className={`size-2.5 rounded-sm ${style}`} />{name}</span>
            ))}
          </div>
          <div className="space-y-2.5">
            {stintDrivers.map((driver) => (
              <div key={driver.number} className="grid grid-cols-[2.75rem_minmax(0,1fr)] items-center gap-2">
                <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">{driver.code}</span>
                <div className="relative h-6 rounded bg-slate-100 dark:bg-[#0d121a]">
                  {driver.stints.map(({ start, end, compound }, index) => start <= maxLap && (
                    <span key={`${start}-${index}`} title={`${driver.code} · ${compound} · Laps ${start}–${end}`}
                      style={{ left: `${(start - 1) / maxLap * 100}%`, width: `${(Math.min(end, maxLap) - start + 1) / maxLap * 100}%` }}
                      className={`absolute inset-y-0 flex items-center justify-center overflow-hidden rounded-sm border-r border-black/15 text-[10px] font-bold ${compounds[compound] || compounds.UNKNOWN}`}>
                      {Math.min(end, maxLap) - start + 1 >= maxLap * 0.04 && <span aria-hidden="true">{compound[0]}</span>}
                      <span className="sr-only">{compound}, laps {start}–{end}.</span>
                    </span>
                  ))}
                </div>
              </div>
            ))}
            <div className="ml-[3.25rem] flex justify-between font-mono text-xs text-slate-600 dark:text-slate-400"><span>Lap 1</span><span>Lap {maxLap}</span></div>
          </div>
        </section>
      )}

      <section className={`${panel} p-4 sm:p-5`}>
        <h3 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">Lap and sector leaderboard</h3>
        <p className={`mt-1 ${muted}`}>Ranked by recorded best lap. Ideal lap adds a driver’s three quickest sectors from timed laps.</p>
        <div className="mt-4 overflow-x-auto" tabIndex={0} role="region" aria-label="Lap and sector leaderboard table">
          <table className="w-full min-w-[34rem] text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-600 dark:border-white/15 dark:text-slate-300">
              <tr>{['Driver', 'Best lap', 'S1', 'S2', 'S3', 'Ideal lap', 'Trap speed'].map((heading, index) => <th key={heading} scope="col" className={`whitespace-nowrap py-2 pr-3 ${index ? 'text-right' : ''}`}>{heading}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono tabular-nums text-slate-800 dark:divide-white/10 dark:text-slate-100">
              {drivers.map((driver) => (
                <tr key={driver.number}>
                  <th scope="row" className="py-2.5 pr-3"><span className="font-bold">{driver.code}</span> <span className="font-sans font-normal text-slate-600 dark:text-slate-400">{driver.name}</span></th>
                  <td className="whitespace-nowrap pr-3 text-right font-bold">{driver.best_lap == null ? '—' : formatLapTime(driver.best_lap)}</td>
                  {driver.best_sectors.map((value, index) => <td key={index} className="pr-3 text-right">{value == null ? '—' : formatSectorTime(value)}</td>)}
                  <td className="whitespace-nowrap pr-3 text-right text-teal-800 dark:text-teal-300">{driver.ideal_lap == null ? '—' : formatLapTime(driver.ideal_lap)}</td>
                  <td className="whitespace-nowrap pr-3 text-right">{driver.top_speed == null ? '—' : formatSpeed(driver.top_speed, true, speedUnit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
