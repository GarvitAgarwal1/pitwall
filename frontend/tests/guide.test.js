import { carParts, componentZoom } from '../src/features/guide/carParts.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { chapters, points, notes, sectors, sessions, weekends } from '../src/features/guide/handbook.js';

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

test('guide dropdowns include a definition and a worked example or viewing tip', () => {
  for (const [chapter] of chapters) {
    if (chapter === 'radio') continue;
    assert.ok(notes[chapter]?.length);
    for (const [title, ...paragraphs] of notes[chapter]) {
      assert.ok(title && paragraphs.length >= 2 && paragraphs.every(Boolean), title);
    }
  }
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

test('component framing keeps each detail centred and enlarges it on phones', () => {
  assert.equal(componentZoom(null, 1100, 295), 1);
  for (const part of carParts) {
    const [x,y,w,h] = part.detail.split(' ').map(Number);
    assert.ok(x <= part.x && part.x <= x+w && y <= part.y && part.y <= y+h);
    const desktop = componentZoom(part, 1100, 295);
    const phone = componentZoom(part, 340, 195);
    assert.ok(desktop > 1 && phone > desktop && phone*w <= 1000.01, part.id);
    if (part.internal) {
      const {x:left,y:top,width,height} = part.internal;
      assert.ok(left >= x && top >= y && left+width <= x+w && top+height <= y+h);
    }
  }
});
