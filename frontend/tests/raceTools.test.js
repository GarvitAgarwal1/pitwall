import test from 'node:test';
import assert from 'node:assert/strict';
import { availableRaces, indexRace } from '../src/features/live-replay/raceData.js';
import { evaluatePlan, optimise, plans, stintCost } from '../src/features/strategy/strategy.js';
import { CONSTRUCTORS_LIST } from '../src/data/constructorsCareerFallback.js';
import { getDriverProfile, CURRENT_DRIVER_SEASONS } from '../src/utils/drivers.js';
import { teamSwatch, PITWALL_COLOR } from '../src/utils/theme.js';

test('Only race and sprint sessions appear in the recorded replay menu', () => {
  const sessions = ['fp1','sq','s','q','r'].map(code => ({key:'2026/1/' + code}));
  assert.deepEqual(availableRaces([{name:'Test GP',sessions}]), [
    {key:'2026/1/s',name:'Test GP · Sprint'}, {key:'2026/1/r',name:'Test GP'},
  ]);
});

test('Crossings use lap positions, never infer missing results, and stop after a retirement', () => {
  const {laps,count} = indexRace({drivers:[
    {code:'AAA',grid:1,laps:[{number:1,position:2},{number:2,position:null},{number:3,position:1}],
      stints:[{start:1,end:2,compound:'SOFT'},{start:3,end:3,compound:'HARD'}]},
    {code:'BBB',grid:3,laps:[{number:1,position:1}]},
    {code:'CCC',grid:0,laps:[{number:1,position:3}]},
  ]});
  assert.equal(count,3);
  assert.deepEqual(laps.get(1).map(r => r.change),[2,-1,null]);
  assert.equal(laps.get(2).length,1);
  assert.equal(laps.get(2)[0].change,null);
  assert.equal(laps.get(3)[0].change,null);
  assert.equal(laps.get(2)[0].stint.compound,'SOFT');
  assert.equal(laps.get(3)[0].stint.compound,'HARD');
  assert.equal(indexRace({drivers:[]}).count,0);
});

test('Fresh tyres have zero accumulated wear and pit loss applies once per stop', () => {
  assert.equal(stintCost('Medium',1,2),0);
  assert.equal(stintCost('Medium',3,1),.24);
  const rules = {laps:10,wear:1,loss:16};
  const result = evaluatePlan(plans[3],[2,7],rules);
  assert.equal(result.pitCost,32);
  assert.deepEqual(result.lengths,[2,5,3]);
  assert.throws(() => evaluatePlan(plans[3],[4,4],rules), RangeError);
});

test('Automatic stops give the minimum cost across every legal short race plan', () => {
  const rules = {laps:12,wear:1.5,loss:22};
  for (const tyres of plans) {
    const costs = [];
    for (let a=1;a<rules.laps;a++) {
      if (tyres.length===2) costs.push(evaluatePlan(tyres,[a],rules).total);
      else for (let b=a+1;b<rules.laps;b++) costs.push(evaluatePlan(tyres,[a,b],rules).total);
    }
    assert.equal(optimise(tyres,rules).total,Math.min(...costs));
  }
});

test('Every current driver has a unique route, personal details and season description', () => {
  const drivers = CONSTRUCTORS_LIST.flatMap(t => t.drivers);
  assert.equal(drivers.length,22);
  assert.equal(new Set(drivers.map(d => d.driver_id)).size,22);
  for (const driver of drivers) {
    const profile = getDriverProfile(driver.driver_code);
    assert.equal(profile.code,driver.driver_code);
    assert.ok(profile.birthPlace && profile.birthDate && profile.image);
    assert.ok(CURRENT_DRIVER_SEASONS[driver.driver_code].summary);
  }
});

test('Supporter swatches include team trim and preserve the independent Pitwall colour', () => {
  assert.equal(teamSwatch(''),PITWALL_COLOR);
  assert.match(teamSwatch('alpine'),/#FF82C5.*#0153CD/);
  assert.match(teamSwatch('cadillac'),/#F2F2F2.*#101114/);
  const paints = CONSTRUCTORS_LIST.map(t => teamSwatch(t.constructor_id));
  assert.equal(new Set(paints).size,11);
  assert.ok(paints.every(paint => paint.startsWith('linear-gradient')));
});
