import React, { useState } from 'react';
import { formatLapTime } from '../../utils/formatters';
import { getTyreInfo } from '../../utils/theme';
import { longRuns, places, rankedTimes } from './sessionMetrics';

export const lapText = time => time > 0 ? formatLapTime(time) : '—';
export const gapText = gap => Number.isFinite(gap) ? '+' + gap.toFixed(3) : gap || '—';
const change = value => value == null ? '—' : value > 0 ? '+' + value : String(value);

export function Driver({ driver, details = false }) {
  return <span className="sa-driver" title={driver.name} style={{ '--team': driver.colour }}>
    <b>{driver.code}</b>{details && <span>{driver.name}<small>{driver.team}</small></span>}
  </span>;
}

export function SectorBoard({ drivers }) {
  const rows = drivers.filter(d => d.best_sectors.some(Boolean)).sort((a,b) => (a.ideal_lap ?? Infinity) - (b.ideal_lap ?? Infinity));
  const minima = [0, 1, 2].map(i => Math.min(...rows.map(d => d.best_sectors[i] ?? Infinity)));
  return <>
    <div className="sa-note sa-bar-head"><p>Ideal lap combines each driver’s best sectors. Purple marks the fastest time.</p></div>
    <table className="sa-metrics" aria-label="Best recorded sectors"><thead><tr>{['Driver', 'S1', 'S2', 'S3', 'Ideal lap', 'Recorded best', 'Potential'].map(t => <th key={t}>{t}</th>)}</tr></thead>
        <tbody>{rows.map(d => <tr key={d.number}>
          <th scope="row"><Driver driver={d} /></th>
          {d.best_sectors.map((s, i) => <td key={i} data-label={'S' + (i + 1)} className={s === minima[i] ? 'sa-purple' : ''}
            style={{ background: s ? 'rgba(140, 100, 245,' + (0.22 * Math.max(0, 1 - (s - minima[i]))) + ')' : undefined }}>
            {s?.toFixed(3) ?? '—'}</td>)}
          <td data-label="Ideal lap" className="font-bold">{lapText(d.ideal_lap)}</td><td data-label="Best lap">{lapText(d.best_lap)}</td>
          <td data-label="Potential">{d.ideal_lap && d.best_lap >= d.ideal_lap ? (d.best_lap - d.ideal_lap).toFixed(3) + 's' : '—'}</td>
        </tr>)}</tbody>
      </table>
  </>;
}

const compounds = drivers => [...new Set(drivers.flatMap(d => d.stints.map(s => s.compound)))];

export function Strategy({ drivers }) {
  const [focus, setFocus] = useState(null);
  const rows = drivers.filter(d => d.stints.length);
  const last = Math.max(...drivers.flatMap(d => d.stints.map(s => s.end)));
  return <div className="sa-board">
    <div className="sa-bar-head"><div className="sa-key">{compounds(drivers).map(name =>
      <span key={name}><i style={{ background: getTyreInfo(name).hex }} />{getTyreInfo(name).name}</span>)}</div></div>
    <p aria-live="polite" className="sa-sub">{focus || 'Select a stint to inspect its compound and lap range.'}</p>
    <div className="sa-stint"><span /><div className="flex justify-between sa-sub"><span>Lap 1</span><span>Lap {last}</span></div></div>
    {rows.map(d => <div className="sa-stint" key={d.number}><Driver driver={d} />
      <div className="relative rounded bg-slate-100 dark:bg-white/5 h-6">
        {d.stints.map(({ start, end, compound }, i) => {
          const count = end - start + 1;
          const tyre = getTyreInfo(compound);
          const label = d.code + ' · ' + tyre.name + ' · Laps ' + start + '–' + end + ' · ' + count + (count === 1 ? ' lap' : ' laps');
          return <button key={i} style={{ left: (start - 1) / last * 100 + '%', width: count / last * 100 + '%', background: tyre.hex }}
            aria-label={label} title={label} onClick={() => setFocus(label)} onFocus={() => setFocus(label)}
            onMouseEnter={() => setFocus(label)} className="sa-segment">
            {count / last > 0.09 && tyre.code + ' ' + count}</button>;
        })}
      </div>
    </div>)}
  </div>;
}

export function TimeBars({ drivers, view, type }) {
  const phases = [0, 1, 2].filter(i => rankedTimes(drivers, i).length);
  const [phase, setPhase] = useState(phases.at(-1));
  const [compound, setCompound] = useState('');
  const opening = view === 'start';
  const runs = view === 'runs';
  const rows = opening
    ? drivers.map(driver => ({ driver, gain: places(driver, true) })).filter(r => r.gain != null).sort((a,b) => b.gain - a.gain)
    : runs ? longRuns(drivers, compound) : rankedTimes(drivers, view === 'phases' ? phase : null);
  const base = rows[0]?.time;
  const span = Math.max(0.001, ...rows.map(r => opening ? Math.abs(r.gain) : r.time - base));
  const description = opening ? 'Places gained or lost from the starting grid to the end of lap one.'
    : runs ? 'Median on each driver’s longest run, excluding the first and last lap and pit out-laps. Minimum four timed laps. Fuel loads are unknown.'
      : 'Gap in seconds to the fastest recorded time' + (view === 'phases' ? ' in this phase.' : '.');
  return <div className="sa-board">
    <div className="sa-bar-head"><p className="sa-sub">{description}</p>
      {view === 'phases' && <div className="sa-switch" role="group" aria-label="Qualifying phase">
        {phases.map(i => <button key={i} aria-pressed={i === phase} onClick={() => setPhase(i)}>{type === 'sq' ? 'SQ' : 'Q'}{i + 1}</button>)}
      </div>}
      {runs && <select className="sa-select" aria-label="Tyre compound" value={compound} onChange={e => setCompound(e.target.value)}>
        <option value="">All compounds</option>{compounds(drivers).map(c => <option key={c} value={c}>{getTyreInfo(c).name}</option>)}</select>}
    </div>
    {!rows.length && <p className="sa-sub">No runs meet these criteria.</p>}
    {rows.map(({ driver, time, gain, stint, count }) => {
      const amount = opening ? gain : time - base;
      const width = Math.abs(amount) / span * (opening ? 50 : 100);
      return <div key={driver.number} className="sa-bar-row">
        <Driver driver={driver} />
        <span>{opening ? 'P' + driver.grid + ' → P' + (driver.grid - gain) : lapText(time)}
          {runs && <small className="block sa-sub">{getTyreInfo(stint.compound).name} · {count} laps</small>}</span>
        <div className={'sa-bar' + (opening ? ' sa-split' : '')}><i style={{ width: width + '%',
          left: (opening ? 50 - (amount < 0 ? width : 0) : 0) + '%',
          background: opening ? (amount > 0 ? '#10b981' : '#ef5757') : driver.colour }} /></div>
        <b className={amount === 0 && !opening ? 'sa-purple' : ''}>{opening ? change(amount) : amount === 0 ? 'Best' : gapText(amount)}</b>
      </div>;
    })}
  </div>;
}
