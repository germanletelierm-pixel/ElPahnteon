import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  clampPetLevel,
  getNextFightSpeed,
  getPetLevelStatMultiplier,
  getPetVisualScale,
  isValidFightSpeed,
  PANTHEON_FIGHT_COOLDOWN_MS,
  PANTHEON_FIGHT_SPEEDS,
  PANTHEON_MAX_BELT_WEAPONS,
  PANTHEON_PET_LIMITS,
  PANTHEON_PET_MAX_LEVEL,
  PANTHEON_PET_MIN_LEVEL,
} from '@labrute/core';

test('Pantheon combat constants match specification', () => {
  assert.equal(PANTHEON_FIGHT_COOLDOWN_MS, 5000);
  assert.equal(PANTHEON_MAX_BELT_WEAPONS, 12);
  assert.deepEqual(PANTHEON_FIGHT_SPEEDS, [1, 2, 3]);
  assert.deepEqual(PANTHEON_PET_LIMITS, {
    '1v1': 3,
    '2v2': 2,
    '4v4': 1,
    '15v15': 0,
  });
  assert.equal(PANTHEON_PET_MIN_LEVEL, 1);
  assert.equal(PANTHEON_PET_MAX_LEVEL, 50);
});

test('isValidFightSpeed accepts only 1, 2, 3', () => {
  assert.equal(isValidFightSpeed(1), true);
  assert.equal(isValidFightSpeed(2), true);
  assert.equal(isValidFightSpeed(3), true);
  assert.equal(isValidFightSpeed(0), false);
  assert.equal(isValidFightSpeed(4), false);
  assert.equal(isValidFightSpeed(1.5), false);
  assert.equal(isValidFightSpeed('2'), false);
  assert.equal(isValidFightSpeed(null), false);
});

test('getNextFightSpeed cycles 1 -> 2 -> 3 -> 1', () => {
  assert.equal(getNextFightSpeed(1), 2);
  assert.equal(getNextFightSpeed(2), 3);
  assert.equal(getNextFightSpeed(3), 1);
  assert.equal(getNextFightSpeed(99), 1);
});

test('pet level clamping, stat multiplier and visual milestones behave correctly', () => {
  assert.equal(clampPetLevel(-5), 1);
  assert.equal(clampPetLevel(0), 1);
  assert.equal(clampPetLevel(Number.NaN), 1);
  assert.equal(clampPetLevel(15.9), 15);
  assert.equal(clampPetLevel(80), 50);

  assert.equal(getPetLevelStatMultiplier(1), 1);
  assert.ok(Math.abs(getPetLevelStatMultiplier(15) - 1.28) < 1e-9);
  assert.ok(Math.abs(getPetLevelStatMultiplier(50) - 1.98) < 1e-9);

  assert.equal(getPetVisualScale(1), 1);
  assert.equal(getPetVisualScale(14), 1);
  assert.equal(getPetVisualScale(15), 1.15);
  assert.equal(getPetVisualScale(29), 1.15);
  assert.equal(getPetVisualScale(30), 1.3);
  assert.equal(getPetVisualScale(44), 1.3);
  assert.equal(getPetVisualScale(45), 1.45);
  assert.equal(getPetVisualScale(50), 1.45);
});
