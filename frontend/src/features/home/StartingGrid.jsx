import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatCountdown, formatSessionInTimezone } from '../../utils/formatters';
import CountryFlag from '../../components/common/CountryFlag';
import { usePreferences } from '../../store/preferences';
import Livery from '../../components/common/Livery';
import { CarStage } from './CarStage';
import { weekendSpan } from '../calendar/sessionTimes';
import './starting-grid.css';

const units = { days: 'Days', hours: 'Hrs', minutes: 'Min', seconds: 'Sec' };

const features = [
  { photo: 'launch', label: 'Formula 1', first: 'Inside', second: 'the race',
    copy: 'Explore race results, lap times and driver battles across 77 seasons of Formula 1.',
    action: 'Enter Pitwall' },
  { photo: 'apex', label: 'Circuit directory', first: 'Around', second: 'the world',
    copy: 'Explore circuit layouts, lap records and the drivers who won at each track.',
    action: 'Explore circuits', page: 'circuits' },
  { photo: 'garage', label: 'Driver comparison', first: 'Head to', second: 'head',
    copy: 'Choose two drivers and compare their qualifying positions, race finishes and points.',
    action: 'Compare drivers', page: 'compare' },
];

export function Landing({ onNavigate }) {
  const { favoriteTeam } = usePreferences();
  const [index, setIndex] = useState(0);
  const touch = useRef(null);
  const item = features[index];
  const move = step => setIndex(i => (i + step + features.length) % features.length);
  const enter = () => {
    if (item.page) return onNavigate(item.page);
    const dashboard = document.getElementById('weekend');
    dashboard.focus({ preventScroll: true });
    dashboard.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };
  return <section className="pw-launch" aria-label="Pitwall highlights" aria-roledescription="carousel"
    onTouchStart={e => { touch.current = e.target.closest('.pw-car-stage, dialog') ? null : e.touches[0]; }}
    onTouchEnd={e => {
      if (!touch.current) return;
      const dx = e.changedTouches[0].clientX - touch.current.clientX;
      const dy = e.changedTouches[0].clientY - touch.current.clientY;
      if (Math.abs(dx) > Math.max(55, Math.abs(dy) * 1.5)) move(dx > 0 ? -1 : 1);
      touch.current = null;
    }}>
    <Livery team={favoriteTeam} />
    {index === 0 ? <picture className="pw-studio-light">
      <source media="(max-width: 760px)" srcSet="/studio-sm.webp" />
      <img src="/studio.webp" alt="" />
    </picture> : <picture key={item.photo} className={'pw-shot ' + item.photo} data-active="true">
      <source media="(max-width: 700px)" srcSet={'/' + item.photo + '-sm.webp'} />
      <img src={'/' + item.photo + '.webp'} alt="" />
    </picture>}
    <div className="pw-wrap pw-stage">
      <div aria-live="polite" aria-atomic="true">
        <div key={item.photo} className="pw-story">
          <div className="pw-eyebrow"><i />{item.label}</div>
          <h1>{item.first}<br/>{item.second}<em>.</em></h1>
          <p>{item.copy}</p>
          <div className="pw-cta-row">
            <button className="pw-enter" onClick={enter}>{item.action}{item.page ? <ArrowUpRight/> : <ArrowDown/>}</button>
            <button className="pw-explore" onClick={() => onNavigate('analytics')}>Race analytics <ArrowUpRight/></button>
          </div>
        </div>
      </div>
      {index === 0 && <CarStage key={favoriteTeam} favoriteTeam={favoriteTeam} />}
      <div className="pw-controls">
        <div className="pw-sequence"><b>0{index + 1}</b>
          {features.map(({ label }, i) => <button key={label} aria-label={'Show ' + label} aria-pressed={index === i} onClick={() => setIndex(i)} />)}
          <span>03</span>
        </div>
        <div className="pw-arrows">
          <button aria-label="Previous highlight" onClick={() => move(-1)}><ChevronLeft/></button>
          <button aria-label="Next highlight" onClick={() => move(1)}><ChevronRight/></button>
        </div>
      </div>
    </div>
  </section>;
}

export function Weekend({ calendar, timezone, onNavigate }) {
  const [now, setNow] = useState(Date.now);
  const race = calendar?.races?.find(r => Date.parse(r.sessions?.find(s => s.id === 'race')?.start_utc) > now);
  const start = race?.sessions?.find(s => s.id === 'race')?.start_utc;
  const testing = calendar?.pre_season_testing;
  useEffect(() => {
    if (!start) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [start]);
  const countdown = formatCountdown(Math.ceil((Date.parse(start) - now) / 1000));
  return <section className="pw-weekend" id="weekend" tabIndex={-1} aria-label="Upcoming race">
    <div className="pw-wrap">
      <div className="pw-race-name">
        <span className="pw-eyebrow">{race ? 'Next race  /  Round ' + String(race.round).padStart(2,'0') : '2027 calendar'}</span>
        <h2>{race && <CountryFlag key={race.country} value={race.country} showName={false} />}{race?.race_name ||
          (calendar === undefined ? 'Loading schedule…' : calendar ? 'Season schedule' : 'Schedule unavailable')}</h2>
      </div>
      {race && <>
        <div className="pw-track-date"><span>{race.circuit_name}</span>
          <strong>{formatSessionInTimezone(race.date, start, timezone)}</strong>
        </div>
        <div className="pw-countdown" role="timer" aria-label="Time until race start">
          {Object.entries(countdown).map(([label, value]) => <div key={label}><b>{value}</b><span>{units[label]}</span></div>)}
        </div>
      </>}
      <button className="pw-calendar-link" onClick={() => onNavigate('calendar')}>Race calendar <ArrowRight size={18}/></button>
    </div>
    {testing?.start_date && Date.parse(testing.end_date + 'T23:59:59Z') >= now &&
      <div className="pw-wrap pw-testing">Pre-season testing · {testing.country} · {weekendSpan(testing, timezone)}, {testing.start_date.slice(0, 4)}</div>}
  </section>;
}
