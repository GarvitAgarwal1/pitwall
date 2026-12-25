import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { standingsApi } from '../../api/domainApis';
import useCurrentTeams from '../../hooks/useCurrentTeams';
import { usePreferences } from '../../store/preferences';
import { getAccessibleAccentColor, teamSwatch } from '../../utils/theme';
import { CURRENT_DRIVER_SEASONS, getDriverProfile } from '../../utils/drivers';
import CountryFlag from '../../components/common/CountryFlag';
import GridLink from './GridLink';
import { driverStories } from './driverStories';
import records from '../../data/driverRecords.json';
import './driver-profile.css';

export default function DriverProfile({ driverId, onNavigate }) {
  const teams = useCurrentTeams();
  const { theme } = usePreferences();
  const [failed, setFailed] = useState(false);
  const [results, setResults] = useState([]);
  useEffect(() => {
    let active = true;
    standingsApi.getDriverStandings(2026).then(data => {
      if (active) setResults(data.standings || []);
    }).catch(() => { /* The profile also works offline. */ });
    return () => { active = false; };
  }, []);
  const select = id => onNavigate('teams', id);
  const team = teams.find(t => t.drivers?.some(d => d.driver_id === driverId));
  const back = <GridLink className="dp-back" id="drivers" select={select}><ArrowLeft size={18}/> All drivers</GridLink>;
  if (!team) return <div>{back}<h1>Driver unavailable on this grid</h1></div>;
  const driver = team.drivers.find(d => d.driver_id === driverId);
  const mate = team.drivers.find(d => d !== driver);
  const code = driver.driver_code;
  const profile = getDriverProfile(code);
  const career = records[code];
  const season = CURRENT_DRIVER_SEASONS[code];
  // Archive IDs can differ from the short IDs on the upcoming grid.
  const result = results.find(r => r.driver_code === code);
  const other = results.find(r => r.driver_code === mate?.driver_code);
  const birthday = profile?.birthDate && new Date(profile.birthDate).toLocaleDateString('en-GB', {
    dateStyle: 'long', timeZone: 'UTC',
  });
  return <div className="dp" style={{'--paint':team.color, '--stripe':teamSwatch(team.constructor_id),
    '--accent':getAccessibleAccentColor(team.color,theme === 'light')}}>
    <div className="grid-profile-nav">{back}
      <select aria-label="Switch driver" value={driverId} onChange={e => select('drivers/' + e.target.value)}>
        {teams.map(t => <optgroup key={t.constructor_id} label={t.constructor_name}>
          {t.drivers.map(d => <option key={d.driver_id} value={d.driver_id}>{d.given_name} {d.family_name}</option>)}
        </optgroup>)}
      </select>
    </div>
    <article>
      <div className="dp-photo">
        <span aria-hidden="true">{driver.driver_number}</span>
        {profile?.image && !failed ? <img src={profile.image} alt="" onError={() => setFailed(true)}/> : <b>{code}</b>}
      </div>
      <div className="dp-copy">
        <GridLink id={team.constructor_id} select={select}>{team.constructor_name} <ArrowUpRight size={16}/></GridLink>
        <h1>{driver.given_name} <strong>{driver.family_name}</strong></h1>
        <div className="dp-id"><b>#{driver.driver_number} · {code}</b><CountryFlag value={driver.nationality}/></div>
        <p>{driverStories[code] || season?.summary || profile?.biography}</p>
        <dl>
          {birthday && <div><dt>Born</dt><dd>{birthday}</dd></div>}
          {profile?.birthPlace && <div><dt>Birthplace</dt><dd>{profile.birthPlace}</dd></div>}
          {season?.debuted && <div><dt>F1 debut</dt><dd>{season.debuted}</dd></div>}
          {mate && <div><dt>2027 teammate</dt><dd><GridLink id={'drivers/' + mate.driver_id} select={select}>
            {mate.given_name} {mate.family_name} <ArrowUpRight size={15}/></GridLink></dd></div>}
        </dl>
      </div>
    </article>
    {career && <>
      <section className="dp-history">
        <h2>Grand Prix career</h2>
        <dl>{[['Starts',career.starts],['Wins',career.wins],['Podiums',career.podiums],['Poles',career.poles],
          ['Fastest laps',career.fastest],['World titles',career.titles]].map(([label,value]) =>
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      </section>
      <div className="dp-events">
        {Object.entries(career.milestones).map(([label,event]) =>
          <div key={label}><span>{label}</span><h3>{event.year} {event.race}</h3>
            <div>{event.team} · {Number(event.result) ? 'P' + event.result : event.result}</div>
          </div>)}
      </div>
      <div className="dp-journey"><b>Constructors raced for</b>
        <p>{career.teams.join(' · ')}</p>
      </div>
      <section>
      <div className="dp-season"><h2>2026 season</h2>
        <p>{season?.summary}</p>
      </div>
      <dl>{[['Standing','P' + career.position],['Points',career.points],['Wins',career.seasonWins]].map(([k,v]) =>
        <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      {result && other && <button onClick={() => onNavigate('compare',{d1:result.driver_id,d2:other.driver_id,season:2026})}>
        Compare with {mate.family_name} <ArrowUpRight size={17}/></button>}
      </section>
      {career.recovery && <div className="dp-journey"><b>Biggest climb in 2026</b>
        <p>At the {career.recovery.race}, {driver.family_name} started P{career.recovery.grid} and finished P{career.recovery.result} for {career.recovery.team}, gaining {career.recovery.grid - Number(career.recovery.result)} {career.recovery.grid - Number(career.recovery.result) === 1 ? 'place' : 'places'} from the grid.</p>
      </div>}
      <small>Career totals through 2026 · Adapted from <a href="https://github.com/f1db/f1db">F1DB</a> · CC BY 4.0</small>
    </>}
  </div>;
}
