import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getBrutePlaquePalette,
  resolveStatBarBlockColor,
} from '../src/pantheon/plaqueAndStatHelpers.ts';
import { sharedPaletteColors } from '../src/theme/gameColors.ts';

test('resolveStatBarBlockColor handles low and boundary stats accurately', () => {
  const { heat } = sharedPaletteColors;

  assert.equal(resolveStatBarBlockColor(heat, 0, 1), null);
  assert.equal(resolveStatBarBlockColor(heat, 5, 3), heat[1]);
  assert.equal(resolveStatBarBlockColor(heat, 5, 6), null);
  assert.equal(resolveStatBarBlockColor(heat, 25, 5), heat[3]);
  assert.equal(resolveStatBarBlockColor(heat, 25, 6), heat[2]);
  assert.equal(resolveStatBarBlockColor(heat, 305, 5), heat[31]);
  assert.equal(resolveStatBarBlockColor(heat, 305, 6), heat[30]);
});

test('resolveStatBarBlockColor clamps high Level 1000 stats to full 10-block bars', () => {
  const { heat } = sharedPaletteColors;
  const maxColor = heat[31];

  for (const highStat of [310, 780, 820, 1480]) {
    for (let block = 1; block <= 10; block++) {
      assert.equal(
        resolveStatBarBlockColor(heat, highStat, block),
        maxColor,
        `expected stat=${highStat} block=${block} to be clamped to ${maxColor}`,
      );
    }
  }
});

test('getBrutePlaquePalette exposes all six authentic El Bruto variants', () => {
  const variants = ['parchment', 'leather', 'forge', 'divine', 'ranked', 'work'];

  for (const variant of variants) {
    const palette = getBrutePlaquePalette(variant);

    assert.ok(palette.base.startsWith('#'));
    assert.ok(palette.bevel.startsWith('#'));
    assert.ok(palette.stroke.startsWith('#'));
    assert.ok(palette.text.startsWith('#'));
  }
});
