import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { SectionHeader } from '../../components/ui/Primitives';
import { getTyreInfo } from '../../utils/theme';
import { compounds, evaluatePlan, optimise, plans } from './strategy';
import '../live-replay/race-tools.css';

const initial = { laps:58, loss:22, wear:1 };
const fresh = () => [{ plan:0, stops:null }, { plan:3, stops:null }];
const signed = n => (n > 0 ? '+' : '') + n.toFixed(2) + ' s';

function Slider({ label, min, max, step=1, value, unit='', change }) {
  return <label>{label} <output>{value}{unit}</output>
    <input aria-label={label} type="range" min={min} max={max} step={step} value={value} onChange={e => change(+e.target.value)}/>
  </label>;
}

export default function StrategyLabView() {
  const [rules,setRules] = useState(initial);
  const [choices,setChoices] = useState(fresh);
  const results = choices.map(({plan,stops}) => stops ? evaluatePlan(plans[plan],stops,rules) : optimise(plans[plan], rules));
  const delta = results[0].total - results[1].total;
  const tied = Math.abs(delta) < .005;
  const change = (i,choice) => setChoices(choices.map((old,j) => i===j ? choice : old));
  return <div className="rt">
    <SectionHeader title="Strategy lab" badge="Dry race · Simulator" subtitle="Compare one and two stops. Move a stop to see when fresh tyres repay the time lost in the pits."/>
    <div className="rt-between"><h2>Race conditions</h2>
      <button onClick={() => {setRules(initial); setChoices(fresh());}}><RotateCcw size={15}/>Reset</button></div>
    <div className="rt-conditions">
      <Slider label="Race distance" min={10} max={100} value={rules.laps} unit=" laps" change={laps => {
        setRules({...rules,laps}); setChoices(choices.map(c => ({...c,stops:null})));
      }}/>
      <Slider label="Time lost per stop" min={5} max={45} step={.5} value={rules.loss} unit=" s" change={loss => setRules({...rules,loss})}/>
      <Slider label="Tyre wear" min={.5} max={2} step={.05} value={rules.wear} unit="×" change={wear => setRules({...rules,wear})}/>
    </div>
    <div className="rt-verdict" aria-live="polite">
      <small>Estimated finish difference</small>
      <h2>{tied ? 'Even to 0.01 s' : 'Plan ' + (delta < 0 ? 'A' : 'B') + ' faster by ' + Math.abs(delta).toFixed(2) + ' s'}</h2>
    </div>
    <div className="rt-plans">{choices.map(({plan,stops},i) => {
      const tyres = plans[plan], result = results[i], name = i ? 'B' : 'A';
      return <section className="rt-panel" aria-label={'Plan ' + name} key={name}>
        <div className="rt-between"><h2>Plan {name}</h2><button disabled={!stops} onClick={() => change(i,{plan,stops:null})}>
          {stops ? 'Optimise stops' : 'Auto stops'}</button></div>
        <select aria-label={'Plan ' + name + ' tyres'} value={plan} onChange={e => change(i,{plan:+e.target.value,stops:null})}>
          {plans.map((p,j) => <option key={j} value={j}>{p.join(' → ')}</option>)}
        </select>
        <div className="rt-stints" aria-hidden="true">{tyres.map((t,j) =>
          <div key={j} style={{flex:result.lengths[j],background:getTyreInfo(t).hex}} />)}</div>
        <div className="rt-legend">{tyres.map((t,j) => <span key={j}>
          <i style={{background:getTyreInfo(t).hex}}/>{t} · {result.lengths[j]} laps</span>)}</div>
        {result.stops.map((lap,j) => <Slider key={j} label={'Stop ' + (j+1) + ' after lap'} min={(result.stops[j-1] || 0)+1}
          max={(result.stops[j+1] || rules.laps)-1} value={lap} change={n => change(i,{plan,stops:result.stops.map((v,k) => k===j ? n : v)})}/>)}
        <div className="rt-line">Pit loss<b>{signed(result.pitCost)}</b></div>
        <div className="rt-line">Tyre pace and wear<b>{signed(result.tyreCost)}</b></div>
        <div className="rt-line">Total vs baseline<b>{signed(result.total)}</b></div>
      </section>;
    })}</div>
    <details className="rt-panel"><summary>How the estimates work</summary>
      <p>Each stint starts on fresh tyres. Times are relative to running every lap on a fresh medium with no pit stops. Auto stops test every possible stop lap for the selected tyres. Changing race distance resets both plans to auto.</p>
      {Object.entries(compounds).map(([name,c]) => <div className="rt-line" key={name}><b>{name}</b>
        <span>{signed(c.pace)} fresh · +{(c.wear*rules.wear).toFixed(3)} s per lap of age</span></div>)}
      <p>These are illustrative assumptions. The simulation excludes traffic, tyre availability, weather, fuel effects and safety cars.</p>
    </details>
  </div>;
}
