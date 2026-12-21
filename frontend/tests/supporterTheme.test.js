import test from 'node:test';
import assert from 'node:assert/strict';
import { CONSTRUCTORS_LIST } from '../src/data/constructorsCareerFallback.js';
import { getAccessibleAccentColor, supporterPalette, PITWALL_COLOR } from '../src/utils/theme.js';

function luminance(hex) {
  const linear = hex.slice(1).match(/../g).map(channel => {
    const value = parseInt(channel, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return linear.reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
}

function ratio(a,b) {
  const [light,dark] = [luminance(a),luminance(b)].sort((x,y) => y-x);
  return (light + 0.05) / (dark + 0.05);
}

for (const theme of ['light','dark']) {
  test('Supporter colours preserve livery and readable controls in ' + theme + ' mode', () => {
    const surfaces = theme === 'light' ? ['#ffffff','#f5f6f8','#e3e8ef'] : ['#0b0c0f','#131519','#303542'];
    for (const team of [...CONSTRUCTORS_LIST, {constructor_id: '', color: PITWALL_COLOR}]) {
      const { ink, fill, onFill, livery } = supporterPalette(team.constructor_id, theme);
      assert.equal(livery,team.color);
      assert.ok(ratio(fill,onFill) >= 4.5, team.constructor_id + ' button');
      for (const surface of surfaces) assert.ok(ratio(ink,surface) >= 4.5, team.constructor_id + ' text');
    }
  });
}

test('Historical and unexpected team colours also have a visible label', () => {
  for (const colour of ['#000000','#FFFFFF','#1B4D3E','#CEFF00',null,'']) {
    assert.ok(ratio(getAccessibleAccentColor(colour, true),'#e3e8ef') >= 4.5);
    assert.ok(ratio(getAccessibleAccentColor(colour, false),'#303542') >= 4.5);
  }
});

test('Pitwall has its own paint and controls distinct from Ferrari', () => {
  for (const theme of ['light', 'dark']) {
    const brand = supporterPalette('', theme);
    const ferrari = supporterPalette('ferrari', theme);
    assert.ok(!CONSTRUCTORS_LIST.some(team => team.color === brand.livery));
    for (const key of ['ink', 'fill', 'livery']) {
      const channels = hex => hex.slice(1).match(/../g).map(x => parseInt(x, 16));
      const other = channels(ferrari[key]);
      assert.ok(Math.hypot(...channels(brand[key]).map((c,i) => c - other[i])) > 100);
    }
  }
});
