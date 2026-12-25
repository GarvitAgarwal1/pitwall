import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, ChevronDown, Menu, Moon, Settings, Star, Sun, X } from 'lucide-react';
import { PitwallMark } from '../common/PitwallLogo';
import { usePreferences } from '../../store/preferences';
import { CONSTRUCTORS_LIST } from '../../data/constructorsCareerFallback';
import { teamSwatch } from '../../utils/theme';

const names = {
  home: 'Home', calendar: 'Calendar', standings: 'Standings', teams: 'Teams & drivers',
  news: 'News', guide: 'F1 guide', circuits: 'Circuits', analytics: 'Analytics suite',
  compare: '1v1 compare', live: 'Live timing', strategy: 'Strategy lab', replay: 'Replay studio',
  settings: 'Settings',
};
const groups = {
  Racing: { ids: ['calendar', 'standings', 'circuits', 'live'], photo: 'flyaway', feature: 'calendar', title: '2027 race calendar' },
  Analytics: { ids: ['analytics', 'compare', 'replay', 'strategy'], photo: 'visors', feature: 'compare', title: 'Driver head-to-head' },
};
const mainLinks = ['home', 'Racing', 'Analytics', 'teams', 'news', 'guide'];

export function PageLink({ id, onNavigate, current, children, ...props }) {
  return <a href={id === 'home' ? '/' : '/' + id} aria-current={current === id ? 'page' : undefined}
    onClick={event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      onNavigate(id);
    }} {...props}>{children || names[id]}</a>;
}

export function Brand({ onNavigate }) {
  return <PageLink className="pw-brand" id="home" aria-label="Pitwall home" onNavigate={onNavigate}>
    <PitwallMark className="pw-mark" />PITWALL
  </PageLink>;
}

function TeamPicker({ choose, favoriteTeam }) {
  return <div className="pw-team-menu" id="supporter-menu">
    <h2>Who do you support?</h2>
    <p>Your team colours follow you across Pitwall.</p>
    <div>
      {[{constructor_id: '', constructor_name: 'Pitwall'}, ...CONSTRUCTORS_LIST].map(team =>
        <button key={team.constructor_id} aria-pressed={favoriteTeam === team.constructor_id}
          onClick={() => choose(team.constructor_id)}>
          <i style={{background: teamSwatch(team.constructor_id), boxShadow: "0 0 0 1px #8886"}} />{team.constructor_name}
          {favoriteTeam === team.constructor_id && <Check size={15} />}
        </button>)}
    </div>
  </div>;
}

export default function TopHeader({ activeTab, theme, onToggleTheme, onNavigate }) {
  const [open, setOpen] = useState(null);
  const header = useRef(null);
  const trigger = useRef(null);
  const { favoriteTeam, setFavoriteTeam } = usePreferences();
  const team = CONSTRUCTORS_LIST.find(t => t.constructor_id === favoriteTeam);
  const group = groups[open];
  const navigate = id => { setOpen(null); onNavigate(id); };
  const toggle = (id, event) => {
    trigger.current = event.currentTarget;
    setOpen(prev => prev === id ? null : id);
  };
  useEffect(() => { setOpen(null); }, [activeTab]);
  useEffect(() => {
    if (!open) return;
    const outside = e => { if (!header.current?.contains(e.target)) setOpen(null); };
    const escape = e => {
      if (e.key === 'Escape') { setOpen(null); trigger.current?.focus(); }
    };
    const breakpoint = matchMedia('(max-width: 1023px)');
    const close = () => setOpen(null);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', escape);
    breakpoint.addEventListener('change', close);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', escape);
      breakpoint.removeEventListener('change', close);
    };
  }, [open]);

  const link = id => <PageLink id={id} key={id} current={activeTab} onNavigate={navigate} />;
  return <header ref={header} className="pw-header">
    <div className="pw-wrap pw-nav">
      <Brand onNavigate={navigate} />
      <nav className="pw-desktop" aria-label="Main">
        {mainLinks.map(id => groups[id] ? <div key={id}>
          <button aria-expanded={open === id} aria-controls={open === id ? 'nav-links' : undefined}
            className={groups[id].ids.includes(activeTab) ? 'is-active' : ''}
            onClick={e => toggle(id,e)}>{id}<ChevronDown size={14}/></button>
          {open === id && <div id="nav-links" className="pw-flyout">
            <div>{group.ids.map(key => <PageLink key={key} id={key} current={activeTab} onNavigate={navigate}>
              {names[key]} <ArrowUpRight size={16}/>
            </PageLink>)}</div>
            <PageLink id={group.feature} className="pw-feature" onNavigate={navigate}>
              <img alt="" src={'/' + group.photo + '.webp'} />
              <span>{group.title}<ArrowUpRight size={18}/></span>
            </PageLink>
          </div>}
        </div> : link(id))}
      </nav>
      <div className="pw-actions">
        <div className="pw-team-picker">
          <button className="pw-support" aria-controls={open === 'team' ? 'supporter-menu' : undefined} aria-expanded={open === 'team'} aria-label={'Support a team' + (team ? ', ' + team.constructor_name : '')}
            onClick={e => toggle('team',e)}>
            {team ? <i style={{background: teamSwatch(team.constructor_id)}} /> : <Star size={15}/>}<span>{team?.constructor_name || 'My team'}</span><ChevronDown size={13} />
          </button>
          {open === 'team' && <TeamPicker favoriteTeam={favoriteTeam} choose={id => {
            setFavoriteTeam(id); setOpen(null); trigger.current?.focus();
          }} />}
        </div>
        <button className="pw-icon" aria-label={'Switch to ' + (theme === 'dark' ? 'light' : 'dark') + ' theme'}
          onClick={() => { setOpen(null); onToggleTheme(); }}>{theme === 'dark' ? <Sun/> : <Moon/>}</button>
        <PageLink className="pw-icon pw-settings" id="settings" current={activeTab} aria-label="Settings" onNavigate={navigate}><Settings/></PageLink>
        <button className="pw-icon pw-burger" aria-label="Navigation menu" aria-expanded={open === 'mobile'} onClick={e => toggle('mobile',e)}>
          {open === 'mobile' ? <X/> : <Menu/>}
        </button>
      </div>
    </div>
    {open === 'mobile' && <nav className="pw-mobile" aria-label="Main">
      <div className="pw-wrap">
        {Object.entries(groups).map(([title, data]) => <div key={title}><strong>{title}</strong>{data.ids.map(link)}</div>)}
        <div><strong>Paddock</strong>{['home','teams','news','guide','settings'].map(link)}</div>
      </div>
    </nav>}
  </header>;
}
