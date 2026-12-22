import React, { useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, CarFront, CircleDot, Flag, Headphones,
  Route, Trophy,
} from 'lucide-react';
import Chapter from '../features/guide/Chapter';
import { chapters } from '../features/guide/handbook';
import '../features/guide/guide.css';

const icons = { weekend: CalendarDays, points: Trophy, tyres: CircleDot, circuits: Route, cars: CarFront, flags: Flag, radio: Headphones };

export default function F1GuidePage() {
  const [active, setActive] = useState('weekend');
  const nav = useRef(null);
  const index = chapters.findIndex(([id]) => id === active);

  function choose(id, returnToNav = false) {
    setActive(id);
    if (returnToNav) {
      nav.current.focus({preventScroll: true});
      nav.current.scrollIntoView({block: 'start'});
    }
  }

  return <div className="fg">
    <header className="fg-hero">
      <div className="pw-kicker">Pitwall handbook</div>
      <h1><span>Formula 1</span> guide</h1>
    </header>

    <nav aria-label="Guide topics" ref={nav} tabIndex={-1}>
      <div className="fg-nav">
        {chapters.map(([id, label]) => {
          const Icon = icons[id];
          return <button key={id} aria-pressed={active === id} onClick={() => choose(id)}>
            <Icon size={18} />{label}
          </button>;
        })}
      </div>
      <label className="fg-mobile">Topic
        <select value={active} onChange={e => choose(e.target.value)}>
          {chapters.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
    </nav>

    <article data-topic={active}>
      <Chapter key={active} id={active} title={chapters[index][2]}/>
      <nav aria-label="More topics" className="fg-pager">
        {index > 0 && <button onClick={() => choose(chapters[index-1][0], true)}><ArrowLeft size={18}/>{chapters[index-1][1]}</button>}
        {index < chapters.length-1 && <button data-next onClick={() => choose(chapters[index+1][0], true)}>{chapters[index+1][1]}<ArrowRight size={18}/></button>}
      </nav>
    </article>
    <footer className="fg-sources">
      <span>Based on the 2026 season</span>
      <a href="https://www.fia.com/regulation/category/110" target="_blank" rel="noreferrer">
        FIA rules and updates <ArrowUpRight size={14}/>
      </a>
    </footer>
  </div>;
}
