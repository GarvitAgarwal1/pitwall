import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONSTRUCTORS_LIST } from '../src/data/constructorsCareerFallback.js';
import { getCurrentCarImage } from '../src/utils/drivers.js';
import { fitCamera, teamModels } from '../src/features/home/teamModels.js';

test('all eleven constructors have unique, locally served WebP profiles under 150 kB', () => {
  const profiles = new Set();
  assert.equal(CONSTRUCTORS_LIST.length, 11);
  for (const {constructor_id:id} of CONSTRUCTORS_LIST) {
    const src = getCurrentCarImage(id);
    assert.equal(src, '/liveries/' + id + '.webp');
    const bytes = readFileSync(new URL('../public' + src, import.meta.url));
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
    assert.ok(bytes.length < 150000, id);
    const small = readFileSync(new URL('../public/liveries/small/' + id + '.webp', import.meta.url));
    assert.equal(small.toString('ascii', 8, 12), 'WEBP');
    assert.ok(small.length < 45000, id);
    profiles.add(bytes.toString('base64'));
  }
  assert.equal(profiles.size, 11);
  assert.equal(getCurrentCarImage('unknown'), null);
});

test('every constructor has its own hosted 2026 model and a named creator', () => {
  assert.deepEqual(Object.keys(teamModels).sort(), CONSTRUCTORS_LIST.map(t => t.constructor_id).sort());
  const ids = new Set();
  for (const [team, model] of Object.entries(teamModels)) {
    assert.match(model.uid, /^[a-f0-9]{32}$/, team);
    assert.equal(model.url, 'https://sketchfab.com/models/' + model.uid);
    assert.ok(model.title && model.artist.name && model.artist.handle, team);
    assert.ok(!ids.has(model.uid), team + ' reuses a model');
    ids.add(model.uid);
  }
});

test('portrait framing backs away from the same target without changing the starting camera', () => {
  const initial = { position: [4, 12, 5], target: [1, 2, 3] };
  const distance = view => Math.hypot(...view.position.map((p,i) => p - view.target[i]));
  for (const model of Object.values(teamModels)) {
    const wide = fitCamera(model, initial, 3);
    const phone = fitCamera(model, initial, 1.4);
    assert.deepEqual(phone.target, initial.target);
    assert.ok(distance(phone) > distance(wide));
    assert.deepEqual(fitCamera(model, initial, 3), wide);
  }
  assert.deepEqual(initial.position, [4, 12, 5]);
});

