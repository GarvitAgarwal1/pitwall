import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import layouts from '../../data/raceLayouts.json';
import { getTeamColor } from '../../utils/theme';
import { simulationFrames } from './simulation';

const samples = 900;

// Sample the curve once per layout. Animation frames only move existing markers.
function sample(path, direction) {
  const length = path.getTotalLength();
  const points = Array.from({length:samples},(_,i)=>path.getPointAtLength(i*length/samples));
  const area = points.reduce((sum,p,i)=>{
    const next = points[(i+1)%samples];
    return sum + p.x*next.y - next.x*p.y;
  },0);
  if ((area > 0) !== (direction === 'CLOCKWISE')) points.splice(1,samples-1,...points.slice(1).reverse());
  return points;
}

export default function TrackSimulation({ sessionKey, replay, index, follow, paint, progress }) {
  const [year,round] = sessionKey.split('/');
  const [layout,direction,name] = layouts[year]?.[round] || [];
  const [curve,setCurve] = useState(null);
  const path = useRef(null);
  const group = useRef(null);
  const frames = useMemo(()=>simulationFrames(replay),[replay]);
  useEffect(()=>{
    if (!layout) return;
    const controller = new AbortController();
    fetch('/circuits/layouts/'+layout+'.svg',{signal:controller.signal})
      .then(response => response.text()).then(text=>{
        const p = new DOMParser().parseFromString(text,'image/svg+xml').querySelector('path');
        if (!p) throw new Error('No path');
        if (!controller.signal.aborted) setCurve({d:p.getAttribute('d'),transform:p.getAttribute('transform') || undefined});
      }).catch(()=>{ if (!controller.signal.aborted) setCurve(false); });
    return ()=>controller.abort();
  },[layout]);
  const points = useRef([]);
  useLayoutEffect(()=>{
    if (path.current) points.current = sample(path.current,direction);
  },[curve,direction]);
  const start = frames[index];
  const next = frames[index+1] || start;
  const drivers = Array.from(start.keys()).reverse().sort((a,b)=>Number(String(a.number)===follow)-Number(String(b.number)===follow));
  useLayoutEffect(()=>{
    if (!curve || !group.current) return;
    const markers = Array.from(group.current.children);
    paint.current = phase => {
      drivers.forEach((driver,i)=>{
        const from = start.get(driver);
        // If a car leaves the field, keep its final known crossing until the next frame.
        const to = next.get(driver) ?? from;
        const distance = from + (to-from)*phase;
        const point = points.current[((Math.round(distance*samples)%samples)+samples)%samples];
        markers[i].setAttribute('transform', 'translate('+point.x+' '+point.y+')');
      });
    };
    paint.current(progress.current);
    return ()=>{ paint.current = null; };
  },[curve,start,next,follow,paint,progress]);
  if (!layout || curve === false) return <p>Track outline unavailable. Lap playback is still active.</p>;
  const focused = drivers.find(d=>String(d.number)===follow) || (!follow && drivers.at(-1));
  return <div className="rt-map">
    <div>
      <small>Track simulation · {year}</small>
      <h2>{name}</h2>
      <p>{replay.timed ? 'Cars move between recorded crossings. Spacing is estimated when timing is incomplete.' :
        'Cars follow the starting order as the field thins. Overtakes and actual gaps are unknown.'}</p>
      <p>Illustrative motion · No GPS data</p>
      {focused && <b><i style={{background:getTeamColor(focused.team)}}/>{focused.name}</b>}
    </div>
    {curve ? <svg viewBox="-25 -25 550 550" role="img" aria-label={name + ' simulated lap'}>
      <g transform={curve.transform}>
        <path d={curve.d} ref={path} fill="none" stroke="var(--quiet)" strokeWidth="12" strokeLinejoin="round"/>
        <path d={curve.d} fill="none" stroke="var(--surface)" strokeWidth="6" strokeLinejoin="round"/>
        <g ref={group}>{drivers.map(d=>{
          const active=d===focused;
          return <g key={d.number}>
            <circle r={active ? 13 : 8} fill={getTeamColor(d.team)} stroke={active ? 'var(--ink)' : 'var(--surface)'} strokeWidth={active ? 4 : 2}/>
            {active && <circle r="4" fill="var(--ink)"/>}
          </g>;
        })}</g>
      </g>
    </svg> : <p>Loading circuit…</p>}
  </div>;
}
