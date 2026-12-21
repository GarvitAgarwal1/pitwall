import assert from 'node:assert/strict';
import test from 'node:test';
import { longRuns, places, rankedTimes, sessionHighlights, sessionType, traceData, views } from '../src/features/analytics/sessionMetrics.js';

test('sprint qualifying and the sprint have distinct metrics, including 2023 shootouts', () => {
  assert.equal(sessionType('Sprint Shootout'), 'sq');
  assert.equal(sessionType('Sprint Qualifying'), 'sq');
  assert.equal(sessionType('Sprint'), 'sprint');
  assert.equal(sessionType('Practice 3'), 'practice');
  assert.ok(views.sprint.includes('start'));
  assert.ok(!views.sq.includes('start') && !views.practice.includes('positions'));
});

test('single-time qualifying uses published times, even when no phases were recorded', () => {
  const first = { result: { position: 1, duration: 110.8, phases: [] } };
  const second = { result: { position: 2, duration: 111.2, phases: [] } };
  const stats = sessionHighlights([first, second], 'quali');
  assert.equal(stats.phase, null);
  assert.equal(stats.margin, 0.4);
  assert.equal(stats.top[0].driver, first);
  assert.equal(places({ ...first, grid: 7, shared: true }), null);
});

test('fastest recorded lap and recovery are independent of finishing order', () => {
  const first = { number: 4, best_lap: 90, grid: 1, result: { position: 1 } };
  const second = { number: 1, best_lap: 89, grid: 6, result: { position: 2, gap: 0.78 } };
  const retired = { grid: 21, result: { position: 12, status: 'DNF' }, laps: [{ number: 1, position: 16 }] };
  const stats = sessionHighlights([first, second, retired, { best_lap: 83, result: { status: 'DSQ' } }], 'race');
  assert.equal(stats.fastest, second);
  assert.equal(stats.mover, second);
  assert.equal(stats.winner, first);
  assert.equal(places(retired), null);
  assert.equal(places(retired, true), 5);
  assert.equal(places({ result: { position: 2 }, grid: null }), null);
});

test('phase rankings use published times, excluding eliminations and disqualifications', () => {
  const drivers = [
    { result: { phases: [86, 84, 83.8] } }, { result: { phases: [84, null, null] } },
    { result: { phases: [83, 83, 82], status: 'DSQ' } }, { best_lap: 80 },
  ];
  assert.deepEqual(rankedTimes(drivers, 2).map(r => r.time), [83.8]);
  assert.deepEqual(rankedTimes(drivers, 0).map(r => r.time), [84, 86]);
});

test('practice long runs use the median of valid interior laps on one compound', () => {
  const driver = { stints: [{ start: 1, end: 8, compound: 'HARD' }],
    laps: [120, 90, 91, 103, 89, 155, null, 125].map((time, i) => ({ time, number: i + 1, out_lap: i === 5 })) };
  const [run] = longRuns([driver], 'HARD');
  assert.equal(run.time, 90.5);
  assert.equal(run.count, 4);
  assert.deepEqual(longRuns([driver], 'SOFT'), []);
  driver.laps[2].time = null;
  assert.deepEqual(longRuns([driver]), []);
});

test('pace comparisons require matching laps and never fill missing samples', () => {
  const drivers = [
    { number: 4, laps: [{ number: 1, time: 90, finish_time: 1000.1 }, { number: 2, time: 92, out_lap: true }] },
    { number: 7, laps: [{ number: 1, time: 89.7, finish_time: 1000.5 }, { number: 2, time: 91 }, { number: 3, time: 90 }] },
  ];
  assert.deepEqual(traceData(drivers, 'delta', 4, true, 3).map(r => r[7]), [-0.3, null, null]);
  assert.deepEqual(traceData(drivers, 'delta', 4, false, 3).map(r => r[7]), [-0.3, -1, null]);
  assert.deepEqual(traceData(drivers, 'gap', 4, true, 3).map(r => r[7]), [0.4, null, null]);
});
