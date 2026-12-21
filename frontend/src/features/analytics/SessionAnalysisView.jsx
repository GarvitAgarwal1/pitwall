import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, Flag, Gauge, Layers, Timer, Trophy, TrendingUp, Zap } from 'lucide-react';
import { analyticsApi } from '../../api/analyticsApi';
import CountryFlag from '../../components/common/CountryFlag';
import { usePreferences } from '../../store/preferences';
import { formatDate, formatSpeed } from '../../utils/formatters';
import { getTeamColor } from '../../utils/theme';
import { places, sessionHighlights, sessionType, views } from './sessionMetrics';
import Classification from './Classification';
import { SectorBoard, Strategy, TimeBars, gapText, lapText } from './SessionBoards';
import LapChart from './LapChart';
import './session.css';

const viewLabels = {
  classification: 'Classification', movement: 'Grid to finish', stops: 'Pit stops', positions: 'Positions', pace: 'Lap times', strategy: 'Tyre strategy', sectors: 'Sectors',
  start: 'Opening lap', phases: 'Phase gaps', best: 'Best laps', runs: 'Long runs',
};

function useAnalysisRequest(key, load) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (key == null) return;
    const controller = new AbortController();
    load(key, controller.signal).then(
      data => { if (!controller.signal.aborted) setResult({ key, attempt, data }); },
      () => { if (!controller.signal.aborted) setResult({ key, attempt, error: true }); },
    );
    return () => controller.abort();
  }, [key, attempt, load]);
  const current = result?.key === key && result?.attempt === attempt ? result : null;
  return { data: current?.data, loading: key != null && !current, retry: () => setAttempt(v => v + 1) };
}

function Feedback({ loading, retry, message }) {
  return <div className="sa-feedback" role="status">
    {loading && <span className="size-4 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin" />}
    {message}
    {!loading && <button className="font-bold underline" onClick={retry}>Retry</button>}
  </div>;
}

function Highlights({ drivers, type, format }) {
  const { speedUnit } = usePreferences();
  const { winner, second, fastest, mover, speed, distance, margin, top, phase } = sessionHighlights(drivers, type);
  const racing = type === 'race' || type === 'sprint';
  const winners = drivers.filter(d => d.result.position === 1 && !d.result.status);
  const practice = type === 'practice';
  const phaseLabel = phase == null ? null : (type === 'sq' ? 'SQ' : 'Q') + (phase + 1);
  const entries = [Layers, 'Entries', drivers.length];
  const stats = racing ? [
    [Trophy, type === 'sprint' ? 'Sprint winner' : winners.length > 1 ? 'Shared win' : 'Race winner',
      winners.map(d => d.code).join(' / '), winner?.team],
    [Flag, 'Winning margin', winner && second && gapText(second.result.gap), second && 'to ' + second.code],
    fastest ? [Timer, 'Fastest lap', lapText(fastest.best_lap), fastest.code + (fastest.best_lap_number ? ' · L' + fastest.best_lap_number : '')] : entries,
    [TrendingUp, 'Most places gained', mover && '+' + places(mover), mover?.code],
  ] : [
    [Trophy, practice ? 'Session leader' : 'Qualified first', winner?.code, winner?.team],
    [Timer, phaseLabel ? 'Best ' + phaseLabel : format === 'AGGREGATE' && !practice ? 'Aggregate time' : 'Best time', top[0] && lapText(top[0].time), top[0]?.driver.code],
    [Zap, phaseLabel ? phaseLabel + ' gap' : 'Gap to second', margin != null && gapText(margin), top[1]?.driver.code],
    speed && !practice ? [Gauge, 'Speed trap', formatSpeed(speed.top_speed, true, speedUnit), speed.code]
      : distance ? [Layers, 'Most laps', distance.result.laps, distance.code] : entries,
  ];
  return <dl className="sa-stats">{stats.map(([Icon, label, value, context]) =>
    <div key={label}><dt><Icon size={14} aria-hidden />{label}</dt>
      <dd>{value || '—'}{value && context ? <small>{context}</small> : null}</dd>
    </div>)}</dl>;
}

function Workspace({ data, type }) {
  const { theme } = usePreferences();
  const race = type === 'race' || type === 'sprint';
  const [view, setView] = useState('classification');
  const [loadTiming, setLoadTiming] = useState(false);
  const timing = useAnalysisRequest(loadTiming ? data.session_key : null, analyticsApi.getSessionTiming);
  const source = timing.data || data;
  const drivers = useMemo(() => source.drivers.map(d => ({
    ...d, colour: /^[a-f0-9]{6}$/i.test(d.colour) ? '#' + d.colour : getTeamColor(d.team),
  })), [source]);
  const [selection, setSelection] = useState(null);
  const cars = selection || drivers.filter(d => d.laps.length).slice(0, 3).map(d => d.number);
  const local = ['classification'];
  if (race && drivers.some(d => places(d) != null)) local.push('movement');
  if (drivers.some(d => d.stops.length)) local.push('stops');
  if (!race) {
    if (drivers.some(d => d.result.phases.some(Boolean))) local.push('phases');
    else if (drivers.some(d => d.result.duration)) local.push('best');
  }
  const charts = data.timing ? views[type].filter(id => {
    if (['phases','best'].includes(id)) return false;
    if (data.timing === 'Jolpica' && !['positions','pace'].includes(id)) return false;
    return true;
  }) : [];
  const remote = charts.includes(view);
  const choices = [...local, ...charts];
  const available = {
    start: drivers.some(d => places(d, true) != null),
    positions: drivers.some(d => d.laps.some(l => l.position)),
    strategy: drivers.some(d => d.stints.length),
    runs: drivers.some(d => d.stints.length),
    sectors: drivers.some(d => d.best_sectors.some(Boolean)),
    pace: drivers.some(d => d.laps.some(l => l.time)),
  };
  const pick = id => {
    if (charts.includes(id)) setLoadTiming(true);
    setView(id);
  };
  return <>
    <Highlights drivers={drivers} type={type} format={data.format} />
    <section className="sa-panel" aria-label="Session analysis">
      <div className="sa-toolbar">
        <div className="sa-tabs" role="group" aria-label="Analysis view">
          {choices.map(id => <button key={id} aria-pressed={id === view} onClick={() => pick(id)}>
            {id === 'best' && data.format === 'AGGREGATE' && type === 'quali' ? 'Aggregate times' : viewLabels[id]}
          </button>)}
        </div>
      </div>
      {remote && (timing.loading || !timing.data) ?
        <Feedback loading={timing.loading} retry={timing.retry} message={timing.loading
          ? 'Loading recorded laps from ' + data.timing + '…' : 'Timing unavailable. The classification is still available.'} />
        : remote && !available[view] ? <p className="sa-note">No recorded data for this view in the selected session.</p>
        : <>
          {['classification','movement','stops'].includes(view) &&
            <Classification key={view} drivers={drivers} type={type} view={view} format={data.format} />}
          {['positions', 'pace'].includes(view) &&
            <LapChart key={view} drivers={drivers} cars={cars} setCars={setSelection} positions={view === 'positions'} race={race} theme={theme} />}
          {view === 'strategy' && <Strategy drivers={drivers} />}
          {view === 'sectors' && <SectorBoard drivers={drivers} />}
          {['best', 'phases', 'runs', 'start'].includes(view) && <TimeBars key={view} drivers={drivers} view={view} type={type} />}
        </>}
    </section>
    <footer className="sa-sub">Results adapted from <a className="underline" href="https://github.com/f1db/f1db/releases/tag/v2026.23.0" target="_blank" rel="noreferrer">F1DB v2026.23.0</a> · <a className="underline" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>{timing.data && ' · Timing by ' + source.timing}</footer>
  </>;
}

export default function SessionAnalysisView({ season, onSeason, onTool }) {
  const catalog = useAnalysisRequest(season, analyticsApi.getAnalysisSessions);
  const [meetingChoice, setMeeting] = useState(null);
  const [sessionName, setSession] = useState('Race');
  const meetings = (catalog.data?.meetings || []).filter(m => m.sessions?.length && !/testing/i.test(m.name));
  const meeting = meetings.find(m => m.key === meetingChoice) || meetings[0];
  const session = meeting?.sessions.find(s => s.name === sessionName)
    || meeting?.sessions.find(s => s.name === 'Race') || meeting?.sessions.at(-1);
  const analysis = useAnalysisRequest(session?.key, analyticsApi.getSessionAnalysis);
  return <div className="sa">
    <header className="sa-header">
      <div className="min-w-0">
        <div className="pw-kicker">Session analytics</div>
        <h1 className="sa-title">
          {meeting?.country && <CountryFlag key={meeting.country} value={meeting.country} showName={false} />}
          <span className="relative min-w-0">
            <span>{meeting?.name || 'Session analysis'} {meeting && <ChevronDown className="inline" size={21} />}</span>
            {meeting && <select className="sa-overlay" aria-label="Grand Prix" value={meeting.key}
              onChange={e => setMeeting(Number(e.target.value))}>
              {meetings.map(m => <option key={m.key} value={m.key}>{m.name}</option>)}
            </select>}
          </span>
        </h1>
        {session && <p className="sa-sub">{meeting.circuit} · {!session.date && 'Race day '}{formatDate(session.date || meeting.date, { timeZone: 'UTC' })} · {session.name}</p>}
      </div>
      <div className="sa-pickers">
        <select className="sa-select" aria-label="Season" value={season} onChange={e => onSeason(Number(e.target.value))}>
          {Array.from({ length: 77 }, (_, i) => 2026 - i).map(year => <option key={year} value={year}>{year}</option>)}
        </select>
        <select className="sa-select" value="" aria-label="More analytics tools" onChange={e => onTool(e.target.value)}>
          <option disabled value="">More tools</option>
          <option value="teammates">Teammate H2H</option>
          <option value="explorer">Season standings</option>
          {season >= 2023 && <option value="pace">Race pace</option>}
          {season >= 2023 && <option value="telemetry">Telemetry</option>}
        </select>
      </div>
    </header>
    {catalog.loading || !session ? <Feedback loading={catalog.loading} retry={catalog.retry}
      message={catalog.loading ? 'Finding recorded sessions…' : 'Unable to load the session archive for this season.'} /> : <>
      <div className="sa-sessions" role="group" aria-label="Session">
        {meeting.sessions.map(s => <button key={s.key} aria-pressed={session.key === s.key} onClick={() => setSession(s.name)}>
          <span className="hidden sm:inline">{s.name}</span>
          <span className="sm:hidden">{s.name.replace('Practice ', 'FP').replace(/Sprint (Qualifying|Shootout)/,'SQ').replace('Qualifying','Quali')}</span>
        </button>)}
      </div>
      {analysis.loading || !analysis.data?.drivers?.length
        ? <Feedback loading={analysis.loading} retry={analysis.retry}
          message={analysis.loading ? 'Loading ' + session.name.toLowerCase() + ' timing…' : 'No recorded data returned for this session.'} />
        : <Workspace key={session.key} data={analysis.data} type={sessionType(session.name)} />}
    </>}
  </div>;
}
