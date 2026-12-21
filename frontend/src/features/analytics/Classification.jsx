import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { usePreferences } from '../../store/preferences';
import { formatSpeed } from '../../utils/formatters';
import { places } from './sessionMetrics';
import { gapText, lapText } from './SessionBoards';

function Detail({ driver: d, race, phase, format }) {
  const { speedUnit } = usePreferences();
  const r = d.result;
  const stats = [
    ['Position', r.position && 'P' + r.position], ['Status', r.status], ['Reason', d.reason],
    ['Grid', d.grid], ['Laps', r.laps], ['Points', r.points],
    ['Gap', r.gap != null && gapText(r.gap)],
    ...r.phases.map((time, i) => [phase + (i + 1), time && lapText(time)]),
    [format === 'AGGREGATE' && phase === 'Q' ? 'Aggregate' : 'Time', r.duration && !race ? lapText(r.duration) : null],
    ['Best lap', d.best_lap && lapText(d.best_lap)], ['Set on lap', d.best_lap_number],
    ['Speed trap', d.top_speed && formatSpeed(d.top_speed, true, speedUnit)],
  ].filter(([,value]) => value != null && value !== false);
  return <div className="sa-detail">
    <strong>{d.team} {d.car && ' · #' + d.car} {d.shared && ' · Shared drive'}</strong>
    <dl>
      {stats.map(([key,value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}
      {d.stops.map(([lap,time], i) => <div key={i}><dt>Pit stop {i + 1}</dt><dd>Lap {lap ?? '—'} · {time ? time.toFixed(3) + 's' : '—'}</dd></div>)}
    </dl>
    {d.stints.length > 0 && <p>{d.stints.map(s => s.compound + ' L' + s.start + '–' + s.end).join(' · ')}</p>}
  </div>;
}

export default function Classification({ drivers, type, view, format }) {
  const [detail, setDetail] = useState(null);
  const race = type === 'race' || type === 'sprint';
  const phase = type === 'sq' ? 'SQ' : 'Q';
  const movement = view === 'movement';
  const stops = view === 'stops';
  const phased = drivers.some(d => d.result.phases.length);
  const hasCounts = drivers.some(d => d.result.laps != null);
  const best = Math.min(...drivers.map(d => d.result.duration || Infinity));
  const list = movement ? drivers.filter(d => places(d) != null).sort((a,b) => places(b) - places(a))
    : stops ? drivers.filter(d => d.stops.length) : drivers;
  const results = !movement && !stops;
  const showGrid = results && race && drivers.some(d => d.grid != null);
  const showBest = results && race && drivers.some(d => d.best_lap);
  const showStops = results && race && drivers.some(d => d.stops.length);
  const headings = movement ? ['Grid', 'Finish', '+/−'] : stops ? ['Stops', 'Pit laps']
    : race ? ['Gap / status', 'Pts'] : phased ? ['Phase', 'Time']
      : [format === 'AGGREGATE' && type === 'quali' ? 'Total' : 'Time', hasCounts ? 'Laps' : 'Gap'];
  const columnCount = 3 + Number(showGrid) + Number(showBest) + Number(showStops) + headings.length;

  return <section className="sa-results" aria-label="Session results" data-view={view}>
    <table>
      <thead><tr>
        <th>Pos</th><th className="sa-left">Driver</th><th className="sa-team sa-left">Team</th>
        {showGrid && <th className="sa-extra">Grid</th>}
        {showStops && <th className="sa-extra">Stops</th>}
        {showBest && <th className="sa-extra">Best lap</th>}
        {headings.map(h => <th key={h}>{h}</th>)}
      </tr></thead>
      <tbody>{list.map(d => {
        const r = d.result;
        const gain = places(d);
        const phaseIndex = r.phases.findLastIndex(Boolean);
        const gap = r.status || (r.position === 1 ? 'Leader' : d.shared && r.gap == null ? 'Shared' : gapText(r.gap));
        const expanded = detail === d.number;
        return <React.Fragment key={d.number}>
          <tr className="sa-driver-row" onClick={() => setDetail(expanded ? null : d.number)}>
            <td>{r.position ?? (race ? '—' : r.status || '—')}</td>
            <th scope="row">
              <button type="button" aria-expanded={expanded} title={d.name + ' · ' + d.team} style={{ '--team': d.colour }}>
                <b>{d.code}</b><span>{d.name}{d.shared ? ' · shared' : ''}</span>
                <ChevronDown size={14} aria-hidden />
              </button>
            </th>
            <td className="sa-team sa-left">{d.team}</td>
            {showGrid && <td className="sa-extra">{d.grid ?? '—'}</td>}
            {showStops && <td className="sa-extra">{d.stops.length}</td>}
            {showBest && <td className="sa-extra">{lapText(d.best_lap)}</td>}
            {movement ? <><td>{d.grid}</td><td>{r.position}</td>
              <td className={gain > 0 ? 'sa-positive' : gain < 0 ? 'sa-negative' : ''}>{gain > 0 ? '+' : ''}{gain}</td></>
              : stops ? <><td>{d.stops.length}</td><td className="sa-pit-laps">{d.stops.map(([l]) => l ?? '—').join(', ')}</td></>
              : race ? <><td>{gap}</td><td>{r.points ?? '—'}</td></>
              : phased ? <><td>{phaseIndex >= 0 ? phase + (phaseIndex + 1) : '—'}</td><td>{lapText(r.phases[phaseIndex])}</td></>
              : <><td>{lapText(r.duration)}</td><td>{hasCounts ? r.laps ?? '—' : !r.duration ? '—' : r.duration === best ? 'Best' : gapText(r.duration - best)}</td></>}
          </tr>
          {expanded && <tr><td colSpan={columnCount}>
            <Detail driver={d} race={race} phase={phase} format={format} />
          </td></tr>}
        </React.Fragment>;
      })}</tbody>
    </table>
    <div className="sa-results-foot">
      <span>{stops ? 'Recorded stops only' : 'Select a driver for details'}</span>
      <span>{list.length} entries</span>
    </div>
  </section>;
}
