import test from 'node:test';
import assert from 'node:assert/strict';
import { archiveYears, buildReplay, entryName, followDriver, outcomeAt } from '../src/features/live-replay/raceData.js';

function entry(name, laps, status, reason, extras = {}) {
  return { name, number: name, code: name, reason, result:{ laps, status }, ...extras };
}

test('the complete championship archive is selectable', () => {
  assert.equal(archiveYears.length,77);
  assert.equal(archiveYears[0],2026);
  assert.equal(archiveYears.at(-1),1950);
  assert.ok(archiveYears.every((year,i) => year === 2026-i));
});

test('1950-style milestones preserve grid order and never invent a crossing', () => {
  const farina = entry('Farina',70,null,null,{grid:1,best_lap:110.6,best_lap_number:2});
  const fangio = entry('Fangio',62,'DNF','Oil pipe',{grid:3});
  const second = entry('Fagioli',70,null,null,{grid:2});
  const replay = buildReplay({drivers:[farina,fangio,second]});
  assert.deepEqual(replay.steps,[-1,2,62,70]);
  assert.deepEqual(replay.grid,[farina,second,fangio]);
  assert.equal(replay.laps.size,0);
  assert.equal(replay.events.get(2)[0].type,'best');
  assert.equal(replay.events.get(62)[0].driver,fangio);
  const start = followDriver(fangio,replay,-1);
  assert.equal(start.result,null);
  assert.equal(replay.steps[start.outcomeIndex],62);
  assert.equal(followDriver(fangio,replay,62).result.reason,'Oil pipe');
  assert.equal(followDriver(fangio,replay,70).result.code,'DNF');
});

test('retirement follows the last completed lap and rewinding hides the result', () => {
  const leader = entry('A',5,null,null,{laps:[1,2,3,4,5].map(number=>({number,position:1}))});
  const retired = entry('B',3,'DNF','Hydraulics',{laps:[{number:3,position:2,time:91},{number:1,position:2}]});
  const replay = buildReplay({drivers:[leader,retired]});
  assert.equal(replay.laps.get(3).length,2);
  assert.equal(replay.laps.get(4).length,1);
  const missing = followDriver(retired,replay,2);
  assert.equal(missing.result,null);
  assert.equal(missing.current,undefined);
  assert.equal(missing.last.number,1);
  const after = followDriver(retired,replay,4);
  assert.equal(after.result.code,'DNF');
  assert.equal(after.result.reason,'Hydraulics');
  assert.equal(after.last.number,3);
  assert.equal(after.last.time,91);
  assert.equal(replay.steps[after.outcomeIndex],4);
  const before = followDriver(retired,replay,3);
  assert.equal(before.result,null);
  assert.equal(before.current.lap.position,2);
});

test('zero laps, unknown laps, non-starters and exclusions stay distinct', () => {
  const opening = entry('A',0,'DNF','Collision');
  const unknown = entry('B',null,'DNF');
  const replay = buildReplay({drivers:[entry('Winner',12), opening, unknown]});
  assert.deepEqual(replay.steps,[-1,0,12]);
  assert.equal(followDriver(opening,replay,-1).result,null);
  assert.equal(followDriver(opening,replay,0).result.laps,0);
  assert.equal(followDriver(unknown,replay,0).result,null);
  assert.equal(followDriver(unknown,replay,12).result.laps,null);
  assert.equal(outcomeAt(opening,1,12,true).code,'DNF');
  for (const code of ['DNS','DNQ','DNPQ','DNP']) {
    assert.equal(outcomeAt(entry('C',null,code),-1,12,false).code,code);
  }
  for (const code of ['DSQ','EX','NC']) {
    const other = entry('D',5,code,'Reason');
    assert.equal(outcomeAt(other,6,12,true),null);
    assert.equal(outcomeAt(other,12,12,true).code,code);
  }
});

test('classified retirees retain their result and lapped finishers are never DNFs', () => {
  const car = entry('A',55,null,null,{result:{position:9,laps:55}});
  assert.equal(outcomeAt(car,56,58,true),null);
  assert.equal(outcomeAt(car,58,58,true).code,'Finished');
  const stopped = {...car,reason:'Engine'};
  assert.equal(outcomeAt(stopped,56,58,true).retired,true);
  assert.equal(outcomeAt(stopped,56,58,true).classified,'');
  assert.equal(outcomeAt(stopped,58,58,true).classified,'P9');
});

test('historic shared cars keep separate entries and unknown distances', () => {
  const a = entry('Fangio',4,'DNF','Engine',{car:'18'});
  const b = entry('Fangio',null,'DNF',null,{car:'60',number:'entry-9',shared:true});
  assert.notEqual(entryName(a),entryName(b));
  assert.match(entryName(b),/Shared car #60/);
  const replay = buildReplay({drivers:[a,b,entry('Winner',80)]});
  assert.equal(followDriver(b,replay,4).result,null);
  assert.equal(followDriver(a,replay,4).result.reason,'Engine');
});
