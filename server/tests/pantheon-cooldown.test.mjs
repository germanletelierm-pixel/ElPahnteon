import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LimitError } from '@labrute/core';
import {
  isPantheonUnlimitedFightsEnabled,
  PantheonFightCooldownGuard,
} from '../lib/pantheon/fightCooldown.js';

const testUser = {
  id: '00000000-0000-4000-8000-000000000001',
  lang: 'en',
};

test('first fight is allowed immediately and second within 5s is rejected', () => {
  const guard = new PantheonFightCooldownGuard(5000);

  guard.assertAndTouch('brute-a', testUser, 10000);
  assert.equal(guard.getRemainingCooldownMs('brute-a', 10000), 5000);
  assert.equal(guard.getRemainingCooldownMs('brute-a', 14999), 1);

  assert.throws(
    () => guard.assertAndTouch('brute-a', testUser, 14999),
    (error) => error instanceof LimitError,
  );

  // At exactly 5000 ms elapsed, the fight is allowed again.
  guard.assertAndTouch('brute-a', testUser, 15000);
  assert.equal(guard.getRemainingCooldownMs('brute-a', 20000), 0);
});

test('cooldown is isolated per brute', () => {
  const guard = new PantheonFightCooldownGuard(5000);

  guard.assertAndTouch('brute-a', testUser, 1000);
  guard.assertAndTouch('brute-b', testUser, 1500);

  assert.equal(guard.getRemainingCooldownMs('brute-a', 2000), 4000);
  assert.equal(guard.getRemainingCooldownMs('brute-b', 2000), 4500);
});

test('reset and pruneExpired clean up entries properly', () => {
  const guard = new PantheonFightCooldownGuard(5000);

  for (let i = 0; i < 1005; i += 1) {
    guard.assertAndTouch(`old-${i}`, testUser, 1000);
  }

  // Advancing past cooldown triggers pruning on next write without blocking.
  guard.assertAndTouch('fresh', testUser, 10000);
  assert.equal(guard.getRemainingCooldownMs('old-0', 10000), 0);
  assert.equal(guard.getRemainingCooldownMs('fresh', 10000), 5000);

  guard.reset('fresh');
  assert.equal(guard.getRemainingCooldownMs('fresh', 10000), 0);
});

test('unlimited fights flag defaults to enabled and respects env override', () => {
  const previous = process.env.PANTHEON_UNLIMITED_FIGHTS;

  delete process.env.PANTHEON_UNLIMITED_FIGHTS;
  assert.equal(isPantheonUnlimitedFightsEnabled(), true);

  process.env.PANTHEON_UNLIMITED_FIGHTS = 'false';
  assert.equal(isPantheonUnlimitedFightsEnabled(), false);

  if (previous === undefined) {
    delete process.env.PANTHEON_UNLIMITED_FIGHTS;
  } else {
    process.env.PANTHEON_UNLIMITED_FIGHTS = previous;
  }
});
