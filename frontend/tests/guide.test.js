import { carParts } from '../src/features/guide/carParts.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { chapters, points, scenarios, sectors, sessions, weekends } from '../src/features/guide/handbook.js';

test('the two weekend formats keep their own session order and qualifying lengths', () => {
  assert.deepEqual(weekends.standard, [['FP1','FP2'], ['FP3','Q'], ['GP']]);
  assert.deepEqual(weekends.sprint, [['FP1','SQ'], ['S','Q'], ['GP']]);
  for (const session of Object.values(weekends).flat(2)) assert.ok(sessions[session]?.[2]);
  assert.equal(sessions.Q[1], '18 / 15 / 13 min');
  assert.equal(sessions.SQ[1], '12 / 10 / 8 min');
});

test('worked examples agree with the scoring and timing displays', () => {
  assert.equal(points.race.length, 10);
  assert.equal(points.sprint.length, 8);
  const double = scale => scale[0] + scale[1];
  assert.equal(double(points.race), 43);
  assert.equal(double(points.race) + double(points.sprint), 58);
  assert.equal(sectors.reduce((sum, [, , time]) => sum + Math.round(Number(time) * 1000), 0), 88412);
});

test('each guide chapter has a complete scenario with one valid answer', () => {
  for (const [id] of chapters) {
    const { choices, question, answer, why } = scenarios[id];
    assert.ok(question && why && choices[answer], id);
    assert.ok(choices.length >= 2);
    assert.equal(new Set(choices).size, choices.length);
  }
  assert.equal(scenarios.points.choices[scenarios.points.answer], (points.race[1] + points.race[4]) + ' points');
});

test('each car control targets a distinct point inside the side view', () => {
  assert.deepEqual(carParts.map(part => part.id).sort(), ['brakes','floor','front','halo','power','rear']);
  for (const { x, y, path, text, watch } of carParts) {
    assert.ok(x > 0 && x < 1000 && y > 0 && y < 220);
    assert.match(path, /^M.+Z$/);
    assert.ok(text && watch);
  }
  assert.equal(new Set(carParts.map(part => [part.x, part.y].join(','))).size, carParts.length);
});
