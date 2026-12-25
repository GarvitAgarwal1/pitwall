import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONSTRUCTORS_LIST } from '../src/data/constructorsCareerFallback.js';
import { getCurrentCarImage } from '../src/utils/drivers.js';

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

test('mechanical details use compact local WebP files', () => {
  for (const file of ['v6-hybrid', 'carbon-brake']) {
    const bytes = readFileSync(new URL('../public/liveries/' + file + '.webp', import.meta.url));
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
    assert.ok(bytes.length < 90000);
  }
});

