import CarCutaway from './CarCutaway';
import React, { useState } from 'react';
import { getCurrentCarImage } from '../../utils/drivers';
import { usePreferences } from '../../store/preferences';
import { carParts } from './carParts';
import './car-explorer.css';

// Keep the same landmarks available if a team photograph cannot load.
function CarOutline() {
  return <svg viewBox="0 0 1000 220" className="fg-outline" role="img" aria-label="Formula 1 car schematic">
    <g stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" fill="var(--raised)">
      <path d="M15 30H154L166 63H110L67 141H48L14 66Z" />
      <path d="M113 148L208 91L402 26L446 18L470 82H629L812 98L986 171L958 180L790 134L689 166L665 197H208Z" />
      <path d="M472 82Q573 21 632 83H609Q573 43 507 83Z" fill="var(--ink)" />
      <path d="M222 153L259 174L546 178L586 121L690 139L683 200L218 196Z" />
      <path d="M192 117Q354 84 569 103L514 148L260 165Z" fill="var(--livery)" />
      <path d="M880 136L986 167L997 198H869Z" />
      {[146,812].map(x => <g key={x}>
        <circle cx={x} cy="147" r="70" fill="#16181d"/>
        <circle cx={x} cy="147" r="49" stroke="#adb5c1" fill="#333840"/>
        <circle cx={x} cy="147" r="31" fill="#121519" stroke="var(--livery)"/>
      </g>)}
    </g>
  </svg>;
}

const front = carParts.find(part => part.id === 'front');

export default function CarExplorer() {
  const { favoriteTeam } = usePreferences();
  const src = getCurrentCarImage(favoriteTeam) || getCurrentCarImage('mclaren');
  const [failed, setFailed] = useState(null);
  const [active, setActive] = useState(front);
  const [revision, replay] = useState(0);
  const select = part => {
    setActive(part);
    replay(n => n + 1);
  };
  return <div className="fg-explorer">
    <div className="fg-part-tabs" role="group" aria-label="Car components">
      {carParts.map(part => <button key={part.id} aria-pressed={active.id === part.id}
        onClick={() => select(part)}>{part.name}</button>)}
    </div>
    <div className="fg-inspection">
      <div className="fg-studio">
        <div className="fg-elevation" style={{ '--pin-x': active.x / 10 + '%', '--pin-y': active.y / 2.2 + '%' }}>
          {failed === src ? <CarOutline/> :
            <img key={src} className={active.internal ? '' : 'pw-muted-car'} alt="2026 Formula 1 car in profile" src={src} onError={() => setFailed(src)}/>}
          <CarCutaway key={revision} part={active} src={failed === src ? null : src}/>
          <div aria-hidden="true" className="fg-callout" data-part={active.id}><span>{active.name}</span></div>
          {carParts.map(part => <button type="button" key={part.id}
            className="fg-pin" aria-label={'Locate ' + part.name} title={part.name}
            style={{ left: part.x / 10 + '%', top: part.y / 2.2 + '%' }}
            aria-pressed={active.id === part.id} onClick={() => select(part)} />)}
        </div>
      </div>
      <div className="fg-component-copy" aria-live="polite" aria-atomic="true">
        {failed !== src && <div className="fg-closeup">
          <CarCutaway key={revision} part={active} src={src} closeup/>
        </div>}
        {carParts.map(part => <div key={part.id} aria-hidden={active.id !== part.id}>
          <small>{part.internal ? 'Illustrative cutaway' : 'Car anatomy'}</small>
          <h3>{part.name}</h3>
          <p>{part.text}</p>
          <p>{part.watch}</p>
        </div>)}
      </div>
    </div>
  </div>;
}
