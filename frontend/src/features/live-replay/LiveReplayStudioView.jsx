import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Play } from 'lucide-react';
import { analyticsApi } from '../../api/analyticsApi';
import { calendarApi } from '../../api/domainApis';
import { usePreferences } from '../../store/preferences';
import { formatSessionInTimezone } from '../../utils/formatters';
import RacePlayer from './RacePlayer';
import { SectionHeader } from '../../components/ui/Primitives';
import { archiveYears, availableRaces } from './raceData';
import './race-tools.css';

function Live({ onNavigate }) {
  const { timezone } = usePreferences();
  const [calendar, setCalendar] = useState();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    let active = true;
    calendarApi.getSeasonCalendar().then(data => { if (active) setCalendar(data); })
      .catch(() => { if (active) setCalendar(null); });
    const clock = setInterval(() => setNow(Date.now()), 30000);
    return () => { active = false; clearInterval(clock); };
  }, []);
  const race = calendar?.races?.find(r => r.sessions?.some(s => Date.parse(s.start_utc) > now));
  const sessions = race?.sessions.filter(s => Date.parse(s.start_utc) > now) || [];
  return <div className="rt">
    <SectionHeader title="Live timing" badge="Under maintenance"
      subtitle="Live timing is offline. Explore a recorded race or check the next scheduled sessions."/>
    <div className="rt-actions">
      <button className="rt-primary" onClick={() => onNavigate('replay')}>Replay a race <Play size={16}/></button>
      <button onClick={() => onNavigate('calendar')}>Full calendar <ArrowUpRight size={17}/></button>
    </div>
    {race ? <section className="rt-panel">
      <small>Upcoming sessions · {timezone}</small>
      <h2>{race.race_name}</h2>
      {sessions.map(s => <div key={s.id || s.start_utc} className="rt-line"><b>{s.name || s.label || s.id}</b>
        <time dateTime={s.start_utc}>{formatSessionInTimezone(race.date,s.start_utc,timezone)}</time></div>)}
    </section> : <p role="status">{calendar === undefined ? 'Checking the schedule…' : 'No upcoming session times available.'}</p>}
  </div>;
}

function Replay() {
  const [year,setYear] = useState(archiveYears[0]);
  const [races,setRaces] = useState([]);
  const [key,setKey] = useState('');
  const [session,setSession] = useState(null);
  const [error,setError] = useState('');
  const [catalogRetry,setCatalogRetry] = useState(0);
  const [retry,setRetry] = useState(0);
  const [timingState,setTimingState] = useState('');
  const [ready,setReady] = useState(null);
  const interacted = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    analyticsApi.getAnalysisSessions(year,controller.signal).then(data => {
      if (controller.signal.aborted) return;
      const choices = availableRaces(data.meetings);
      setRaces(choices);
      setKey(choices[0]?.key || '');
      if (!choices.length) setError('No recorded races for this season.');
    }).catch(() => { if (!controller.signal.aborted) setError('The race archive is unavailable.'); });
    return () => controller.abort();
  }, [year,catalogRetry]);
  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    const { signal } = controller;
    let full = false;
    let recordsFailed = false;
    let timingFailed = year < 1996;
    const failed = () => {
      if (recordsFailed && timingFailed) setError('Race records are unavailable. Choose another race or retry.');
    };
    analyticsApi.getSessionAnalysis(key,signal).then(data=>{
      if (!signal.aborted && !full) setSession(data);
    }).catch(()=>{
      if (!signal.aborted) { recordsFailed = true; failed(); }
    });
    if (year >= 1996) {
      setTimingState('loading');
      analyticsApi.getSessionTiming(key,signal).then(data=>{
        if (signal.aborted) return;
        if (!data.drivers.some(d=>d.laps?.length)) throw new Error('Missing laps');
        full = true;
        // Never reset a replay already in progress when slower timing arrives.
        if (interacted.current) {
          setReady(data);
          setTimingState('ready');
        } else {
          setSession(data);
          setTimingState('');
        }
      }).catch(()=>{
        if (signal.aborted) return;
        timingFailed = true;
        setTimingState('unavailable');
        failed();
      });
    }
    return () => controller.abort();
  }, [key,year,retry]);
  function choose(id) {
    interacted.current = false;
    setSession(null); setError(''); setKey(id); setTimingState(''); setReady(null);
  }
  function reload() {
    choose(key);
    if (key) setRetry(n => n+1);
    else setCatalogRetry(n => n+1);
  }
  return <div className="rt">
    <SectionHeader title="Replay studio" badge="Race archive" subtitle="Explore races from 1950. Follow a driver through recorded milestones or lap by lap where timing is available."/>
    <div className="rt-actions">
      <label>Season<select value={year} onChange={e => { choose(''); setRaces([]); setYear(+e.target.value); }}>
        {archiveYears.map(y => <option key={y}>{y}</option>)}</select></label>
      <label>Grand Prix<select value={key} disabled={!races.length} onChange={e => choose(e.target.value)}>
        {races.map(s => <option key={s.key} value={s.key}>{s.name}</option>)}</select></label>
    </div>
    {error ? <div role="status" className="rt-actions">{error}<button onClick={reload}>Retry</button></div> :
      session ? <>
        {timingState && <div className="rt-actions rt-note" role="status">
          {timingState === 'loading' && 'Loading lap times. You can play recorded milestones now.'}
          {timingState === 'unavailable' && <>Lap times unavailable. <button onClick={reload}>Retry timing</button></>}
          {timingState === 'ready' && <button onClick={()=>{
            setSession(ready); setReady(null); setTimingState('');
          }}>Switch to recorded laps</button>}
        </div>}
        <RacePlayer session={session} key={key + (session.drivers.some(d=>d.laps?.length) ? '-laps' : '-archive')}
          onInteract={()=>{ interacted.current = true; }}/>
      </> : <div className="rt-actions" role="status">{key ? 'Loading race records…' : 'Opening race archive…'}</div>}
  </div>;
}

export default function LiveReplayStudioView({ mode, onNavigate }) {
  return mode === 'live' ? <Live onNavigate={onNavigate}/> : <Replay/>;
}
