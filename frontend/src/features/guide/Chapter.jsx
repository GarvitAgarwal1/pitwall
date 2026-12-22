import React, { useState } from 'react';
import { ArrowRight, ChevronDown, Headphones, Timer } from 'lucide-react';
import CarExplorer from './CarExplorer';
import {
  points, weekends, sessions, codes, sectors, tyres, corners, phases, flags, radio, notes, scenarios,
} from './handbook';

function FlagSwatch({ type }) {
  switch (type) {
    case 'green':
      return <span className="w-10 h-6 rounded border border-black/15 bg-emerald-500 inline-block shrink-0" />;
    case 'yellow':
      return <span className="w-10 h-6 rounded border border-black/15 bg-amber-400 inline-block shrink-0" />;
    case 'double-yellow':
      return (
        <span className="w-10 h-6 rounded border border-black/15 bg-gradient-to-br from-amber-400 via-yellow-300 to-amber-500 inline-flex items-center justify-center text-[9px] font-black text-slate-900 shrink-0">
          2×
        </span>
      );
    case 'red':
      return <span className="w-10 h-6 rounded border border-black/15 bg-red-600 inline-block shrink-0" />;
    case 'blue':
      return <span className="w-10 h-6 rounded border border-black/15 bg-blue-600 inline-block shrink-0" />;
    case 'white':
      return <span className="w-10 h-6 rounded border border-slate-400 bg-white inline-block shrink-0" />;
    case 'slippery':
      return (
        <span
          className="w-10 h-6 rounded border border-black/15 inline-block shrink-0"
          style={{
            background:
              'repeating-linear-gradient(90deg, #FACC15 0 6px, #DC2626 6px 12px)',
          }}
        />
      );
    case 'bw':
      return (
        <span
          className="w-10 h-6 rounded border border-slate-400 inline-block shrink-0"
          style={{
            background: 'linear-gradient(135deg, #0F172A 50%, #F8FAFC 50%)',
          }}
        />
      );
    case 'meatball':
      return (
        <span className="w-10 h-6 rounded border border-slate-500 bg-slate-950 inline-flex items-center justify-center shrink-0">
          <span className="w-3.5 h-3.5 rounded-full bg-orange-500 inline-block" />
        </span>
      );
    case 'black':
      return <span className="w-10 h-6 rounded border border-slate-600 bg-slate-950 inline-block shrink-0" />;
    case 'checkered':
    default:
      return (
        <span
          className="w-10 h-6 rounded border border-slate-400 inline-block shrink-0"
          style={{
            backgroundColor: '#FFFFFF',
            backgroundImage:
              'linear-gradient(45deg, #0F172A 25%, transparent 25%), linear-gradient(-45deg, #0F172A 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #0F172A 75%), linear-gradient(-45deg, transparent 75%, #0F172A 75%)',
            backgroundSize: '8px 8px',
            backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0',
          }}
        />
      );
  }
}

function Reference({ heading, items }) {
  return <section className="fg-reference">
    <h3>{heading}</h3>
    <div>{items.map(([title, text]) => <details key={title}>
      <summary>{title}<ChevronDown size={18}/></summary>
      <p>{text}</p>
    </details>)}</div>
  </section>;
}

function Weekend({ mode }) {
  const [selected, select] = useState('FP1');
  const [name, , body] = sessions[selected];
  return <>
    <div className="fg-schedule">
      <div className="fg-days">
        {weekends[mode].map((day, i) => <div className="fg-day" key={i}>
          <h3>{['Friday', 'Saturday', 'Sunday'][i]}</h3>
          {day.map(id => <button key={id} aria-pressed={selected === id} onClick={() => select(id)}>
            <b className={'fg-code fg-' + id}>{id}</b>
            <span>{sessions[id][0]}<small>{sessions[id][1]}</small></span>
            <ArrowRight size={15} />
          </button>)}
        </div>)}
      </div>
      <div className="fg-explain" aria-live="polite">
        <strong>{name}</strong><p>{body}</p>
      </div>
    </div>
    <section className="fg-timing">
      <h3>Reading the timing screen</h3>
      <p>Every lap has three sectors. Add their times to get the full lap time.</p>
      <div className="fg-strip">
        <div className="fg-lap"><Timer size={19}/> Example lap <b>1:28.412</b></div>
        {sectors.map(([colour, description, time], i) =>
          <div key={colour} data-sector={colour}><b>S{i+1} · {time}</b><strong>{colour}</strong><p>{description}</p></div>
        )}
      </div>
    </section>
  </>;
}

function Scoring() {
  return <>
    <div role="table" aria-label="Points by finishing position" className="fg-scores">
      {['Position', 'Grand Prix', 'Sprint'].map((name, row) => <div role="row" key={name}>
        <strong role="rowheader">{name}</strong>
        {points.race.map((value, i) => <span role={row === 0 ? 'columnheader' : 'cell'} key={i}>{row === 0 ? 'P' + (i+1) : row === 1 ? value : points.sprint[i] ?? 0}</span>)}
      </div>)}
    </div>
    <section className="fg-codes"><h3>Timing abbreviations</h3>
      <dl>{codes.map(([code, text]) => <div key={code}><dt>{code}</dt><dd>{text}</dd></div>)}</dl>
    </section>
  </>;
}

function Selectable({ entries, visual, label }) {
  const [active, choose] = useState(0);
  const [name, text] = entries[active];
  return <div className="fg-lab">
    <div className="fg-options" role="group" aria-label={label}>
      {entries.map(([title, , code, color], i) => <button key={title} aria-pressed={active === i} onClick={() => choose(i)}>
        {visual === 'tyres' && <span className="fg-tyre" style={{ '--rubber': color }}>{code}</span>}
        {visual === 'radio' && active === i && <Headphones size={17}/>}
        {title}
      </button>)}
    </div>
    <div className="fg-focus" aria-live="polite">
      {visual === 'radio' && <div className="fg-transmission"><Headphones size={17}/>Pit wall <ArrowRight size={15}/> Driver</div>}
      <strong>{name}</strong><p>{text}</p>
    </div>
  </div>;
}

function Track() {
  const [step, setStep] = useState(0);
  return <>
    <div className="fg-corner">
      <svg viewBox="0 0 410 230" role="img" aria-label="A right-hand corner. The car brakes on the outside, turns in, clips the inside and runs wide on exit.">
        <path d="M84 245V158Q84 66 184 66H425" stroke="var(--road)" fill="none" strokeWidth="104" />
        <path d="M142 157Q142 124 184 124H248" stroke="#e84d53" fill="none" strokeWidth="12" />
        <path d="M142 157Q142 124 184 124H248" stroke="white" fill="none" strokeWidth="12" strokeDasharray="10 10" />
        <path d="M48 230Q48 54 185 101Q260 109 389 30" stroke="var(--support)" fill="none" strokeWidth="3.5"/>
        <path d="M371 29L390 29L382 46" stroke="var(--support)" fill="none" strokeWidth="4"/>
        {[[49,196],[78,100],[185,101],[325,65]].map(([x,y],i) =>
          <g key={x} transform={'translate(' + x + ' ' + y + ')'}>
            <circle r="15" fill={i === step ? 'var(--action)' : 'var(--ink)'} />
            <text y="5" fontSize="14" fontWeight="800" textAnchor="middle" fill={i === step ? 'var(--on-action)' : 'var(--surface)'}>{i+1}</text>
          </g>)}
      </svg>
      <div>{phases.map(([title,text],i) => <button key={title} aria-pressed={step === i} onClick={()=>setStep(i)}>
        <b>{i+1}</b><span><strong>{title}</strong>{step === i && <span>{text}</span>}</span>
      </button>)}</div>
    </div>
    <div className="fg-tracks">{corners.map(([title,text,track,path]) => <section key={track}>
      <svg viewBox="0 0 300 120" role="img" aria-label={title + ' schematic'}>
        <path d={path} fill="none" stroke="var(--road)" strokeWidth="32"/>
        <path d={path} fill="none" stroke="var(--support)" strokeWidth="3" strokeDasharray="8 5"/>
      </svg>
      <h3>{title} · {track}</h3><p>{text}</p>
    </section>)}</div>
  </>;
}

function RaceScenario({ scenario }) {
  const [choice, setChoice] = useState(null);
  const { question, choices, answer, why } = scenario;
  return <section className="fg-scenario">
    <div className="pw-kicker">You make the call</div>
    <h3 id="fg-question">{question}</h3>
    <div role="group" aria-labelledby="fg-question">
      {choices.map((option, i) =>
        <button key={option} aria-pressed={choice === i} onClick={() => setChoice(i)}>{option}</button>
      )}
    </div>
    <div role="status">
      {choice !== null && <p><strong>{choice === answer ? 'Correct.' : 'Answer — ' + choices[answer] + '.'}</strong> {why}</p>}
    </div>
  </section>;
}

const more = {
  weekend: 'Race day essentials', points: 'How scoring works', tyres: 'Pit wall decisions',
  circuits: 'Trackside terms', cars: 'Power and aerodynamics', flags: 'Race control and penalties',
};

export default function Chapter({ id, title }) {
  const [mode, setMode] = useState('standard');
  const intros = {
    weekend: mode === 'standard' ? 'Three practice sessions, qualifying and the Grand Prix. Select a session to see what happens.' : 'One practice session leaves room for a second race. Select a session to learn more.',
    points: 'Points for each finishing position in a full-distance Grand Prix and Sprint.',
    tyres: 'Select a sidewall colour to see when a team might use that tyre.',
    circuits: 'Follow a car through a right-hander. Select a phase to trace its path.',
    cars: 'Select a part or tap a dot on the car. Dashed outlines mark the approximate location of hidden parts.',
    flags: 'What each signal means and what the driver must do next.',
    radio: 'Choose a call from the pit wall to see what the engineer means.',
  };
  return <>
    <div className="fg-chapter-title">
      <div><h2>{title}</h2><p>{intros[id]}</p></div>
      {id === 'weekend' && <div className="fg-toggle" role="group" aria-label="Weekend format">
        {['standard','sprint'].map(option => <button key={option} aria-pressed={mode === option} onClick={() => setMode(option)}>
          {option === 'standard' ? 'Standard' : 'Sprint'}
        </button>)}
      </div>}
    </div>
    {id === 'weekend' && <Weekend key={mode} mode={mode}/>}
    {id === 'points' && <Scoring/>}
    {id === 'tyres' && <Selectable entries={tyres} visual="tyres" label="Tyre compounds"/>}
    {id === 'circuits' && <Track/>}
    {id === 'cars' && <CarExplorer/>}
    {id === 'flags' && <div className="fg-flag-list">{flags.map(([title,text,type]) =>
      <section key={type}><FlagSwatch type={type}/><div><h3>{title}</h3><p>{text}</p></div></section>)}</div>}
    {id === 'radio' && <Selectable entries={radio} visual="radio" label="Radio calls"/>}
    <RaceScenario scenario={scenarios[id]}/>
    {notes[id] && <Reference heading={more[id]} items={notes[id]}/>}
  </>;
}
