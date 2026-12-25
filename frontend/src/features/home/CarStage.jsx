import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';
import { CONSTRUCTORS_LIST as teams } from '../../data/constructorsCareerFallback';
import { getCurrentCarImage } from '../../utils/drivers';
import { teamSwatch } from '../../utils/theme';
import LiveryStudio from './LiveryStudio';
import './car-stage.css';

function TeamSelector({ team, move }) {
  return <div className="pw-car-select">
    <button aria-label="Previous livery" onClick={() => move(-1)}><ChevronLeft size={19}/></button>
    <span aria-live="polite" aria-atomic="true"><i/>{team.constructor_name}</span>
    <button aria-label="Next livery" onClick={() => move(1)}><ChevronRight size={19}/></button>
  </div>;
}

export function CarStage({ favoriteTeam }) {
  const [index, setIndex] = useState(() => Math.max(0, teams.findIndex(t => t.constructor_id === favoriteTeam)));
  const [open, setOpen] = useState(false);
  const [missing, setMissing] = useState(null);
  const start = useRef(null);
  const team = teams[index];
  const src = getCurrentCarImage(team.constructor_id);
  const small = src.replace('/liveries/', '/liveries/small/');
  const move = step => setIndex(i => (i + step + teams.length) % teams.length);
  const inspect = () => setOpen(true);

  return <div className="pw-car-stage" style={{ '--car-paint': team.color, '--car-stripe': teamSwatch(team.constructor_id) }}>
    <button className="pw-car-profile" onClick={e => {
      if (e.detail === 0 || start.current !== 'drag') inspect();
    }} aria-label={'Inspect ' + team.constructor_name + ' livery'}
      onKeyDown={e => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          move(e.key === 'ArrowLeft' ? -1 : 1);
        }
      }}
      onPointerDown={e => {
        start.current = e.clientX;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerUp={e => {
        const dx = e.clientX - start.current;
        if (Math.abs(dx) > 42) {
          start.current = 'drag';
          move(dx < 0 ? 1 : -1);
        }
      }}>
      {missing === src ? <span>Profile unavailable</span> :
        <span className="pw-car-body" key={src} style={{ '--profile': 'url(' + src + ')', '--small-profile': 'url(' + small + ')' }}>
          <picture>
            <source media="(max-width: 760px)" srcSet={small}/>
            <img alt={team.constructor_name + ' 2026 livery'} draggable="false" src={src} fetchpriority="high"
              onError={() => setMissing(src)} />
          </picture>
        </span>}
    </button>
    <div className="pw-car-tools">
      <TeamSelector team={team} move={move}/>
      <button className="pw-inspect" onClick={inspect}><Maximize2 size={15}/>Explore car</button>
    </div>
    {open && <LiveryStudio team={team} src={src} onClose={() => setOpen(false)}
      selector={<TeamSelector team={team} move={move}/>} move={move}/>}
  </div>;
}
