import React, { useState } from 'react';
import { ArrowUpRight, CarFront, Star, Trophy, Users } from 'lucide-react';
import useCurrentTeams from '../../hooks/useCurrentTeams';
import { usePreferences } from '../../store/preferences';
import { getAccessibleAccentColor, getTeamColor } from '../../utils/theme';
import { CURRENT_DRIVER_SEASONS, getCurrentCarImage, getDriverProfile } from '../../utils/drivers';
import CountryFlag from '../../components/common/CountryFlag';
import { SectionHeader } from '../../components/ui/Primitives';
import './teams.css';

function FallbackCarSilhouette({ color }) {
  return (
    <svg viewBox="0 0 420 96" className="w-full max-w-[320px] h-auto select-none" aria-hidden="true">
      <ellipse cx="210" cy="84" rx="180" ry="6" fill="rgba(0,0,0,0.22)" />
      <path d="M22 24 L56 24 L62 56 L30 56 Z" fill={color} />
      <path d="M60 56 L72 34 L145 27 L192 38 L250 48 L362 60 L372 68 L62 68 Z" fill={color} />
      <path d="M174 44 C192 26, 224 27, 238 46" fill="none" stroke="#0F172A" strokeWidth="5" strokeLinecap="round" />
      <path d="M352 60 L402 64 L402 72 L344 72 Z" fill={color} />
      <circle cx="88" cy="64" r="20" fill="#090B10" stroke={color} strokeWidth="2.5" />
      <circle cx="326" cy="64" r="19" fill="#090B10" stroke={color} strokeWidth="2.5" />
    </svg>
  );
}


function Car({ team }) {
  const src = getCurrentCarImage(team.constructor_id);
  const [failed, setFailed] = useState(false);
  return <div className="grid-car">
    {src && !failed
      ? <img src={src} alt={team.constructor_name + ' 2026 livery'} loading="lazy" onError={() => setFailed(true)} />
      : <FallbackCarSilhouette color="var(--team-ink)" />}
  </div>;
}

function Driver({ driver, solo = false }) {
  const src = getDriverProfile(driver.driver_code)?.image;
  const [failed, setFailed] = useState(false);
  const debut = CURRENT_DRIVER_SEASONS[driver.driver_code]?.debuted;
  return <div className="grid-seat">
    <div className="grid-portrait">
      {src && !failed
        ? <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} />
        : <strong>{driver.driver_code}</strong>}
    </div>
    <div className="grid-name">
      <b>#{driver.driver_number}</b>
      <span>{driver.given_name}</span>
      <strong>{driver.family_name}</strong>
      {solo && debut && <small>Debut {debut}</small>}
    </div>
  </div>;
}

export default function TeamsView({ onSelectTeam }) {
  const { theme, favoriteTeam } = usePreferences();
  const teams = useCurrentTeams();
  const [showDrivers, setShowDrivers] = useState(false);
  const seats = teams.reduce((total, team) => total + (team.drivers?.length || 0), 0);

  return <div className="pw-grid">
    <SectionHeader
      badge={showDrivers ? '2027 grid · Driver line-up' : '2027 grid · 2026 liveries'}
      title="Teams & drivers"
      rightContent={<div className="grid-switch" role="group" aria-label="Browse the grid">
        <button aria-pressed={!showDrivers} onClick={() => setShowDrivers(false)}>
          <CarFront size={18} />Teams <span>{teams.length}</span>
        </button>
        <button aria-pressed={showDrivers} onClick={() => setShowDrivers(true)}>
          <Users size={17} />Drivers <span>{seats}</span>
        </button>
      </div>}
    />
    <div className={'grid-roster' + (showDrivers ? ' grid-drivers' : '')}>
      {teams.map(team => {
        const id = team.constructor_id;
        const paint = team.color || getTeamColor(id);
        const supported = favoriteTeam === id;
        const link = {
          href: '/teams/' + encodeURIComponent(id),
          style: { '--team': paint, '--team-ink': getAccessibleAccentColor(paint, theme === 'light') },
          onClick: event => {
            if (!onSelectTeam || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
            event.preventDefault();
            onSelectTeam(id);
          },
        };

        if (showDrivers) return team.drivers?.map(driver =>
          <a {...link} key={driver.driver_id} className="grid-entry grid-individual"
            aria-label={driver.given_name + ' ' + driver.family_name + ' · View ' + team.constructor_name + ' profile'}>
            <Driver driver={driver} solo />
            <div className="grid-driver-team">{team.constructor_name}<ArrowUpRight size={18} /></div>
          </a>
        );

        return <a {...link} key={id} className="grid-entry" aria-label={'View ' + team.constructor_name + ' profile'} aria-describedby={'seats-' + id}>
          <div className="grid-studio">
            <div className="grid-team-heading">
              <h2>{team.constructor_name}</h2>
              {supported && <span className="grid-support"><Star size={14} fill="currentColor" /> My team</span>}
              <ArrowUpRight className="grid-arrow" size={23} />
            </div>
            <div className="grid-origin">
              <CountryFlag value={team.nationality} />
              {team.championships > 0 && <span><Trophy size={14} />{team.championships} titles</span>}
            </div>
            <Car team={team} />
          </div>
          <div className="grid-pair" id={'seats-' + id}>
            {team.drivers?.map(driver => <Driver key={driver.driver_id} driver={driver} />)}
          </div>
        </a>;
      })}
    </div>
  </div>;
}
