import test from 'node:test';
import assert from 'node:assert/strict';
import { buildReplay } from '../src/features/live-replay/raceData.js';
import { lapSteps, runningOrder, simulationFrames, timingClock, estimatedDistance } from '../src/features/live-replay/simulation.js';
import { OFFICIAL_CIRCUITS } from '../src/data/circuitsData.js';
import { readFileSync } from 'node:fs';

const car = (name,grid,laps,position,status) => ({name,grid,number:name,code:name,result:{laps,position,status}});
test('an unrecorded race closes the grid after a retirement and restores the official finish',()=>{
  const a=car('A',1,3,null,'DNF'), b=car('B',2,5,2), c=car('C',3,5,1), d=car('D',4,0,null,'DNS');
  const replay=buildReplay({drivers:[c,b,a,d]});
  assert.deepEqual(lapSteps(replay),[-1,1,2,3,4,5]);
  assert.deepEqual(runningOrder(replay,2).map(r=>r.position),[1,2,3,undefined]);
  assert.deepEqual(runningOrder(replay,3).map(r=>r.position ?? r.result.code),[1,2,'DNF','DNS']);
  assert.equal(runningOrder(replay,5)[0].driver,c);
  const frames=simulationFrames(replay);
  assert.ok(frames[2].has(a));
  assert.ok(!frames[3].has(a));
  assert.ok(frames.every(f=>!f.has(d)));
});

test('timing interpolation follows cumulative crossings, including lapped cars',()=>{
  const a=car('A',1,3,1), b=car('B',2,2,2), c=car('C',3,1,null,'DNF');
  for (const [i,d] of [a,b,c].entries()) {
    d.laps=Array.from({length:d.result.laps},(_,n)=>({number:n+1,time:60+i*40,position:i+1}));
  }
  const race=buildReplay({drivers:[a,b,c]});
  const order=runningOrder(race,2);
  assert.equal(order.length,3);
  assert.equal(order[2].result.code,'DNF');
  assert.equal(estimatedDistance(timingClock(race),order[1],2),1.2);
  assert.equal(order[1].position,2);
  assert.equal(simulationFrames(race)[2].has(c),false);
});

test('duplicate shared drives occupy one marker and a single projected position',()=>{
  const a=car('A',1,2,1), b=car('B',1,2,1), c=car('C',2,2,2);
  for (const d of [a,b]) Object.assign(d,{shared:true,car:'77'});
  const race=buildReplay({drivers:[a,b,c]});
  assert.deepEqual(runningOrder(race,1).map(r=>r.position),[1,1,2]);
  assert.equal(simulationFrames(race)[1].size,2);
});

test('venue records include every GP once and all 22 profiles have career results',()=>{
  assert.equal(OFFICIAL_CIRCUITS.length,78);
  assert.equal(OFFICIAL_CIRCUITS.filter(c=>c.is_current_season).length,24);
  assert.equal(OFFICIAL_CIRCUITS.reduce((sum,c)=>sum+c.races_held_count,0),1172);
  const silverstone=OFFICIAL_CIRCUITS.find(c=>c.circuit_id==='silverstone');
  assert.deepEqual(silverstone.driver_record,{names:['Lewis Hamilton'],wins:9});
  const profiles=JSON.parse(readFileSync(new URL('../src/data/driverRecords.json',import.meta.url)));
  assert.equal(Object.keys(profiles).length,22);
  for (const record of Object.values(profiles)) {
    assert.ok(record.starts>=record.podiums && record.podiums>=record.wins);
    assert.ok(record.teams.length && Object.keys(record.milestones).length);
  }
});
