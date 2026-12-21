import React, { useMemo, useState } from 'react';
import { ChevronDown, SlidersHorizontal } from 'lucide-react';
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatSpeed } from '../../utils/formatters';
import { getTyreInfo } from '../../utils/theme';
import { usePreferences } from '../../store/preferences';
import { traceData } from './sessionMetrics';
import { Driver, lapText } from './SessionBoards';

const palettes = {
  dark: ['#4adeeb', '#ffae52', '#b898ff', '#fc6882', '#65dea4', '#ffea75'],
  light: ['#007798', '#bc5100', '#7242ce', '#c42657', '#007853', '#856000'],
};

const descriptions = {
  position: 'Running order at each lap finish. P1 is at the top.',
  time: 'Individual lap times by lap number. Lower is faster.',
  gap: 'Estimated seconds between crossings of the same lap. Positive means behind the reference.',
  delta: 'Lap time minus the reference time on the same lap. Negative is quicker.',
};

function valueText(value, metric) {
  if (!Number.isFinite(value)) return '—';
  if (metric === 'position') return 'P' + value;
  if (metric === 'time') return lapText(value);
  return (value > 0 ? '+' : '') + value.toFixed(3) + 's';
}

function LapTooltip({ active, label, payload, metric }) {
  if (!active || !payload?.length) return null;
  return <div className="sa-tip">
    <strong>Lap {label}</strong>
    {[...payload].filter(p => Number.isFinite(p.value)).sort((a,b) => a.value - b.value).map(p =>
      <div key={p.dataKey}><span><i style={{ background: p.color }} />{p.name}</span><b>{valueText(p.value, metric)}</b></div>)}
  </div>;
}

function LapInspector({ drivers, lastLap, race, lap, setLap }) {
  const { speedUnit } = usePreferences();
  const tyres = drivers.some(d => d.stints.length);
  const sectors = drivers.some(d => d.best_sectors.some(Boolean));
  const speed = drivers.some(d => d.top_speed);
  const rows = drivers.map(d => ({
    d, record: d.laps.find(l => l.number === lap),
    tyre: d.stints.find(s => s.start <= lap && s.end >= lap),
  })).filter(r => r.record).sort((a,b) => race
    ? (a.record.position ?? Infinity) - (b.record.position ?? Infinity)
    : (a.record.time ?? Infinity) - (b.record.time ?? Infinity));
  return <div className="sa-inspect">
    <label>Lap {lap} / {lastLap}
      <input aria-label="Inspect lap" type="range" min="1" max={lastLap} value={lap} onChange={e => setLap(Number(e.target.value))} />
    </label>
    <table className="sa-metrics" aria-label="Recorded laps"><thead><tr>{race && <th>Pos</th>}<th className="sa-left">Driver</th>{tyres && <th>Tyre</th>}<th>Lap time</th>
        {sectors && <><th>S1</th><th>S2</th><th>S3</th></>}{speed && <th>Trap</th>}</tr></thead>
        <tbody>{rows.map(({ d, record, tyre }) => <tr key={d.number}>
          {race && <td data-label="Pos">{record.position ?? '—'}</td>}<th scope="row"><Driver driver={d} /></th>
          {tyres && <td data-label="Tyre">{tyre ? getTyreInfo(tyre.compound).name : '—'}</td>}
          <td data-label="Lap time">{record.out_lap && 'OUT '}{lapText(record.time)}</td>
          {sectors && record.sectors.map((s,i) => <td key={i} data-label={'S' + (i + 1)}>{s?.toFixed(3) ?? '—'}</td>)}
          {speed && <td data-label="Trap">{record.speed ? formatSpeed(record.speed, true, speedUnit) : '—'}</td>}
        </tr>)}</tbody>
      </table>
      {!rows.length && <p className="sa-note">No timing recorded for this lap.</p>}
  </div>;
}

export default function LapChart({ drivers, cars, setCars, positions, race, theme }) {
  const [metric, setMetric] = useState(positions ? 'position' : 'time');
  const [filter, setFilter] = useState(true);
  const [choose, setChoose] = useState(false);
  const [reference, setReference] = useState(cars[0]);
  const [inspect, setInspect] = useState(false);
  const [lap, setLap] = useState(1);
  const [focus, setFocus] = useState(null);
  const comparing = metric === 'delta' || metric === 'gap';
  const ref = cars.includes(reference) ? reference : cars[0];
  const lineup = useMemo(() => cars.map(n => drivers.find(d => d.number === n)), [cars, drivers]);
  const lastLap = Math.max(1, ...drivers.map(d => d.laps.at(-1)?.number || 0));
  const [start, setStart] = useState(1);
  const [end, setEnd] = useState(lastLap);
  const rows = useMemo(() => traceData(lineup, metric, ref, filter, lastLap),
    [lineup, metric, ref, filter, lastLap]);
  const visible = rows.slice(start - 1, end);
  const values = visible.flatMap(row => cars.map(n => row[n])).filter(Number.isFinite);
  const colours = palettes[theme] || palettes.dark;
  const axis = theme === 'dark' ? '#9daabc' : '#526278';
  const grid = theme === 'dark' ? '#28303c' : '#e0e6ed';
  const worst = Math.max(2, ...values);
  const tickStep = worst <= 10 ? 1 : worst <= 16 ? 2 : 3;
  const ticks = positions ? Array.from({ length: Math.ceil(worst / tickStep) }, (_,i) => 1 + tickStep * i) : undefined;
  const candidates = drivers.filter(d => d.laps.length);
  function toggleCar(number) {
    setCars(cars.includes(number) ? cars.filter(n => n !== number) : [...cars, number]);
  }
  return <>
    <div className="sa-chart-top">
      <div className="sa-key" aria-label="Chart legend">{lineup.map((d,i) =>
        <button key={d.number} title={'Highlight ' + d.name} aria-pressed={focus === d.number}
          style={{ opacity: focus && focus !== d.number ? 0.5 : 1 }}
          onClick={() => setFocus(focus === d.number ? null : d.number)}>
          <i style={{ background: colours[i] }} />{d.code}
        </button>)}</div>
      <button className="sa-control" aria-expanded={choose} onClick={() => { setChoose(!choose); setFocus(null); }}>
        <SlidersHorizontal size={14} /> Drivers <ChevronDown size={13} /></button>
    </div>
    {choose && <div className="sa-choose">
      <div className="sa-bar-head"><span className="sa-sub">Compare up to four drivers</span>
        <button className="font-bold text-xs" onClick={() => setCars(candidates.slice(0, 3).map(d => d.number))}>Reset</button></div>
      <div className="sa-cars">{candidates.map(d => {
        const selected = cars.includes(d.number);
        return <button key={d.number} aria-pressed={selected} disabled={selected ? cars.length === 1 : cars.length >= 4}
          onClick={() => { setFocus(null); toggleCar(d.number); }}>
          <Driver driver={d} /><span>{selected ? '✓' : '+'}</span>
        </button>;
      })}</div>
    </div>}
    {!positions && <div className="sa-filters">
      <div className="sa-switch" role="group" aria-label="Lap metric">
        <button aria-pressed={metric === 'time'} onClick={() => setMetric('time')}>Time</button>
        {race && <><button aria-pressed={metric === 'delta'} onClick={() => setMetric('delta')}>Pace delta</button>
          {drivers.some(d => d.laps.some(l => l.finish_time != null)) && <button aria-pressed={metric === 'gap'} onClick={() => setMetric('gap')}>Gap at line</button>}</>}
      </div>
      {comparing && <label>Reference <select className="sa-select" value={ref} onChange={e => setReference(Number(e.target.value))}>
        {lineup.map(d => <option key={d.number} value={d.number}>{d.code}</option>)}</select></label>}
      {metric !== 'gap' && <label><input type="checkbox" checked={filter} onChange={e => setFilter(e.target.checked)} /> Hide out-laps and times over 112% of driver median</label>}
    </div>}
    <div className="sa-plot" role="img" aria-label={descriptions[metric] + ' Laps ' + start + ' to ' + end}>
      {values.length ? <ResponsiveContainer width="100%" height="100%">
        <LineChart data={visible} margin={{ top: 12, left: 0, right: 18, bottom: 4 }} accessibilityLayer>
          <CartesianGrid stroke={grid} strokeDasharray="3 4" vertical={false} />
          <XAxis dataKey="lap" tickLine={false} axisLine={false} stroke={axis} fontSize={11} tickMargin={8}
            minTickGap={24} interval="preserveStartEnd" />
          <YAxis reversed={positions} tickLine={false} axisLine={false} stroke={axis} fontSize={11}
            domain={positions ? [1, worst] : ['auto', 'auto']} tickCount={6}
            ticks={ticks} allowDecimals={!positions} width={positions ? 38 : 76}
            tickFormatter={value => positions ? 'P' + value : metric === 'time' ? lapText(value) : +value.toFixed(2) + 's'} />
          <Tooltip content={<LapTooltip metric={metric} />} cursor={{ stroke: axis, strokeDasharray: '4 3' }} isAnimationActive={false} />
          {comparing && <ReferenceLine y={0} stroke={axis} />}
          {inspect && <ReferenceLine x={lap} stroke={axis} strokeDasharray="4 4" />}
          {lineup.map((d,i) => <Line key={d.number} dataKey={String(d.number)} name={d.code} stroke={colours[i]}
            strokeWidth={focus === d.number ? 3 : 2.2} strokeOpacity={focus && focus !== d.number ? 0.14 : 1}
            dot={positions && visible.length > 30 ? false : { r: 2, strokeWidth: 0, fill: colours[i], opacity: focus && focus !== d.number ? 0.14 : 1 }}
            activeDot={{ r: 4 }} isAnimationActive={false} type="linear" connectNulls={false} />)}
        </LineChart>
      </ResponsiveContainer> : <p className="sa-note">No matching timing samples. Change drivers or adjust the lap range.</p>}
    </div>
    <div className="sa-chart-bottom">
      <span className="sa-sub">{descriptions[metric]}</span>
      <div className="sa-range">
        Laps <LapNumber label="First lap" min={1} max={end} value={start} setValue={setStart} />
        – <LapNumber label="Last lap" min={start} max={lastLap} value={end} setValue={setEnd} />
        <button className="sa-control" aria-expanded={inspect} onClick={() => { setInspect(!inspect); setLap(start); }}>Inspect lap <ChevronDown size={14} /></button>
      </div>
    </div>
    {inspect && <LapInspector drivers={lineup} race={race} lastLap={lastLap} lap={lap} setLap={setLap} />}
  </>;
}

function LapNumber({ label, min, max, value, setValue }) {
  const [draft, setDraft] = useState(null);
  return <input type="number" aria-label={label} min={min} max={max} value={draft ?? value}
    onFocus={event => event.target.select()}
    onChange={event => {
      const next = event.target.value;
      setDraft(next);
      if (event.target.validity.valid && next) setValue(Number(next));
    }}
    onKeyDown={event => { if (event.key === 'Enter') event.target.blur(); }}
    onBlur={() => setDraft(null)} />;
}
