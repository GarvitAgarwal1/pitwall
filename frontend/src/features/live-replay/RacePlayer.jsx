import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { formatLapTime } from '../../utils/formatters';
import { getTeamColor, getTyreInfo } from '../../utils/theme';
import { buildReplay, entryName, followDriver, lapTotal } from './raceData';
import { lapSteps, runningOrder } from './simulation';
import TrackSimulation from './TrackSimulation';
import './race-tools.css';

function DriverButton({ driver, selection, compact = false }) {
  const id = String(driver.number);
  const active = selection.id === id;
  return <button className="rt-driver" style={{'--paint':getTeamColor(driver.team)}}
    aria-label={entryName(driver)} aria-pressed={active} onClick={() => selection.choose(active ? '' : id)}>
    {compact ? <><b>{driver.code}</b><span>{driver.name}</span></> : entryName(driver)}
  </button>;
}

function Follow({ driver, replay, distance, seek, steps }) {
  const { current, last, result, outcomeIndex } = followDriver(driver,replay,distance);
  const target = steps.findIndex(step => step >= replay.steps[outcomeIndex]);
  return <div className="rt-watch rt-between">
    <div>
      <strong>{entryName(driver)}</strong> <span>{driver.team}</span>
      {current && <p>{[current.lap.position && 'P'+current.lap.position,
        current.lap.time && formatLapTime(current.lap.time)].filter(Boolean).join(' · ')}</p>}
    </div>
    {!result && target >= 0 && <button onClick={()=>seek(target)}>Show outcome</button>}
    {!current && last && <button onClick={()=>seek(steps.indexOf(last.number))}>Go to lap {last.number}</button>}
  </div>;
}

const score = new Intl.NumberFormat('en', {maximumFractionDigits:2,useGrouping:false});

function Classification({ drivers, selection }) {
  return <table aria-label="Final classification">
    <thead><tr><th>Pos</th><th>Driver</th><th>Laps</th><th>Points</th></tr></thead>
    <tbody>{drivers.map(d => {
      const {position,status} = d.result;
      return <tr key={d.number} className={selection.id === String(d.number) ? 'pw-following' : ''}>
        <td>{position ? 'P'+position : status || '—'}</td>
        <th scope="row"><DriverButton driver={d} selection={selection}/>
          <span className="rt-sub">{d.team}</span></th>
        <td>{d.result.laps ?? '—'}</td><td>{d.result.points == null ? '—' : score.format(d.result.points)}</td>
      </tr>;
    })}</tbody>
  </table>;
}

function OrderSheet({ replay, distance, selection }) {
  const timed = replay.timed && distance > 0;
  const rows = runningOrder(replay,distance);
  const fastest = Math.min(...rows.filter(r=>r.lap?.time > 0).map(r=>r.lap.time));
  return <>
    <p className="rt-note">{timed
      ? 'Positions are recorded at each driver’s own crossing. Change is measured from the previous lap or grid.'
      : distance < 0 ? 'Starting positions from the race archive.'
      : 'Estimated order based on the grid and completed laps. Historical overtakes are unknown. The finish uses the official classification.'}</p>
    <table aria-label={timed ? 'Recorded lap crossings' : distance < 0 ? 'Starting grid' : 'Estimated order'}>
      <thead><tr><th>{timed ? 'Pos' : 'Status'}</th><th>Driver</th>
        {timed ? <><th>Change</th><th>Tyre</th><th>Lap time</th></> : <><th>Grid</th><th>Best lap</th></>}
      </tr></thead>
      <tbody>{rows.map(({driver:d,lap,position,stint,change,result})=>{
        const compound = stint?.compound;
        return <tr key={d.number} className={selection.id === String(d.number) ? 'pw-following' : ''}>
          <td className={result ? 'rt-out' : ''} title={result ? [lapTotal(result.laps),result.reason].filter(Boolean).join(' · ') : undefined}>
            {result ? result.retired ? 'DNF' : result.code : position ? 'P'+position : '—'}
          </td>
          <th scope="row"><DriverButton driver={d} selection={selection} compact={timed}/>
            {!timed && <span className="rt-sub">{d.team}</span>}</th>
          {timed ? <>
            <td>{change == null ? '—' : change > 0 ? '+' + change : change}</td>
            <td>{compound && compound !== 'UNKNOWN' ? <span title={compound} className="rt-tyre"
              style={{borderColor:getTyreInfo(compound).hex}}>{getTyreInfo(compound).code}</span> : '—'}</td>
            <td className={lap?.time === fastest ? 'rt-best' : ''}>{lap?.time ? formatLapTime(lap.time) : '—'}</td>
          </> : <><td>{d.grid || '—'}</td><td>{d.best_lap_number > 0 && d.best_lap_number <= distance && d.best_lap
            ? formatLapTime(d.best_lap) : '—'}</td></>}
        </tr>;
      })}</tbody>
    </table>
  </>;
}

export default function RacePlayer({ session, onInteract }) {
  const replay = useMemo(() => buildReplay(session), [session]);
  const { timed, finish, grid } = replay;
  const [simulation,setSimulation] = useState(false);
  const steps = useMemo(()=>simulation ? lapSteps(replay) : replay.steps,[simulation,replay]);
  const [index,setIndex] = useState(0);
  const [speed,setSpeed] = useState(1);
  const [playing,setPlaying] = useState(false);
  const [follow,setFollow] = useState('');
  const [pausedMidLap,setPausedMidLap] = useState(false);
  const paint = useRef(null);
  const progress = useRef(0);
  const selection = { id:follow, choose:id=>{ onInteract(); setFollow(id); } };
  const distance = steps[index];
  const end = index === steps.length-1;
  const driver = grid.find(d=>String(d.number)===follow);
  useEffect(()=>{
    if (!playing || end) return;
    const duration = (simulation ? 5500 : timed ? 1800 : 3000)/speed;
    let frame, last = performance.now();
    function tick(now) {
      progress.current = Math.min(1,progress.current + Math.max(0,now-last)/duration);
      last = now;
      paint.current?.(progress.current);
      if (progress.current >= 1) {
        progress.current = 0;
        setIndex(index+1);
        if (index+2 === steps.length) setPlaying(false);
      } else frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  },[index,end,playing,speed,simulation,timed,steps]);
  function togglePlayback() {
    if (end) setIndex(0);
    setPausedMidLap(playing && simulation && progress.current > 0);
    setPlaying(!playing);
  }
  function seek(n) {
    setPausedMidLap(false);
    setPlaying(false);
    progress.current = 0;
    paint.current?.(0);
    setIndex(Math.max(0,Math.min(steps.length-1,n)));
  }
  function toggleSimulation() {
    const target = simulation ? replay.steps : lapSteps(replay);
    const frame = !simulation && index === 0 ? 0 : target.findLastIndex(step=>step<=distance);
    seek(0);
    setIndex(Math.max(0,frame));
    setSimulation(!simulation);
  }
  const inLap = simulation && !end && (playing || pausedMidLap);
  const label = inLap ? 'Lap '+steps[index+1] : end ? 'Finish' : distance < 0 ? 'Starting grid' : distance === 0 ? 'Opening lap' :
    timed || simulation ? 'Lap '+distance : 'After '+lapTotal(distance);
  const context = inLap ? '/ '+finish : !end && distance > 0 ? (simulation || timed ? '/ '+finish : 'of '+finish) : '· '+lapTotal(finish);
  return <>
    <section className="rt-panel rt-play" onPointerDownCapture={onInteract} onKeyDownCapture={onInteract}>
      <div className="rt-between"><h2>{label} <span>{context}</span></h2>
        <small>{timed ? session.timing + ' · Lap by lap' : session.source + ' · Race milestones'}</small></div>
      {simulation && <TrackSimulation sessionKey={session.session_key} replay={replay}
        index={index} follow={follow} paint={paint} progress={progress}/>}
      {simulation && <small className="rt-frame">Table · {end ? 'Final results' : distance < 0 ? 'Starting grid' : 'End of lap '+distance}</small>}
      <input type="range" aria-label={timed || simulation ? 'Race lap' : 'Race milestone'} aria-valuetext={label}
        min="1" max={steps.length} value={index+1} onChange={e => seek(+e.target.value-1)}/>
      <div className="rt-actions">
        <button aria-label="Restart" onClick={() => seek(0)}><RotateCcw size={17}/></button>
        <button aria-label={timed || simulation ? 'Previous lap' : 'Previous milestone'} disabled={index === 0 && !inLap} onClick={() => seek(inLap ? index : index-1)}><ChevronLeft size={18}/></button>
        <button className="rt-primary" onClick={togglePlayback}>
          {playing ? <Pause size={16}/> : <Play size={16}/>}{playing ? 'Pause' : 'Play'}</button>
        <button aria-label={timed || simulation ? 'Next lap' : 'Next milestone'} disabled={end} onClick={() => seek(index+1)}><ChevronRight size={18}/></button>
        <select value={speed} aria-label="Playback speed" onChange={e => setSpeed(+e.target.value)}>
          {[.5,1,2,4].map(v => <option key={v} value={v}>{v}×</option>)}
        </select>
        <button aria-pressed={simulation} onClick={toggleSimulation}>Track simulation</button>
        <button disabled={end} onClick={()=>seek(steps.length-1)}>Finish</button>
        <select aria-label="Follow driver" value={follow} onChange={e => setFollow(e.target.value)}>
          <option value="">Follow a driver</option>
          {grid.map(d => <option key={d.number} value={d.number}>{entryName(d)}</option>)}
        </select>
      </div>
      {driver && <Follow driver={driver} distance={distance} replay={replay} steps={steps} seek={seek}/>}
    </section>
    {end ? <section><h2>Final classification</h2><Classification drivers={session.drivers} selection={selection}/></section>
      : <OrderSheet replay={replay} distance={distance} selection={selection}/>}
    <p className="rt-note">Race results and circuit outlines adapted from <a className="underline" href="https://github.com/f1db/f1db">F1DB</a> · CC BY 4.0</p>
  </>;
}
