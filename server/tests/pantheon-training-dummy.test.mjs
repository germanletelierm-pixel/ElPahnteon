import assert from 'node:assert/strict';
import { test } from 'node:test';
import { StepType } from '@labrute/core';
import {
  createTrainingDummyBrute,
  simulateTrainingDummyFight,
  summarizeTrainingFight,
  TRAINING_DUMMY_ID,
} from '../lib/pantheon/trainingDummy.js';

const makeTestBrute = (level = 20) => ({
  id: '00000000-0000-4000-8000-0000000000aa',
  name: 'Sparrer',
  gender: 'male',
  body: '1002b500314',
  colors: '0'.repeat(96),
  ranking: 4,
  level,
  pupilsCount: 0,
  hpValue: 220,
  strengthValue: 18,
  agilityValue: 10,
  speedValue: 12,
  hpModifier: 1,
  hpStat: 220,
  skills: {
    fistsOfFury: 1,
  },
  weapons: {
    knife: 1,
    sword: 1,
  },
  pets: {
    dog1: 1,
  },
  userId: '00000000-0000-4000-8000-0000000000bb',
  eventId: null,
});

test('createTrainingDummyBrute scales HP with level and enforces minimum 300 HP', () => {
  const lowDummy = createTrainingDummyBrute(1);
  const highDummy = createTrainingDummyBrute(25);

  assert.equal(lowDummy.id, TRAINING_DUMMY_ID);
  assert.equal(lowDummy.hpValue, 300);
  assert.equal(highDummy.hpValue, 1500);
  assert.deepEqual(highDummy.weapons, {});
  assert.deepEqual(highDummy.skills, {});
  assert.deepEqual(highDummy.pets, {});
});

test('summarizeTrainingFight counts only team hits, crits, maxHit and turns', () => {
  const steps = [
    {
      a: StepType.AttemptHit,
      f: 1,
      t: 2,
    },
    {
      a: StepType.Hit,
      f: 1,
      t: 2,
      d: 25,
      c: 0,
    },
    {
      a: StepType.Hit,
      f: 2,
      t: 1,
      d: 99,
      c: 1,
    },
    {
      a: StepType.AttemptHit,
      f: -1,
      t: 2,
    },
    {
      a: StepType.Hammer,
      f: -1,
      t: 2,
      d: 40,
      c: 1,
    },
  ];

  const summary = summarizeTrainingFight(steps, new Set([1, -1]));

  assert.deepEqual(summary, {
    totalDamage: 65,
    hits: 2,
    crits: 1,
    maxHit: 40,
    turns: 2,
  });
});

test('simulateTrainingDummyFight runs full fight with zero DB dependencies and returns metrics', () => {
  const result = simulateTrainingDummyFight({
    brute: makeTestBrute(10),
    modifiers: {},
    pantheon: {
      enabled: true,
      beltByBruteId: {
        '00000000-0000-4000-8000-0000000000aa': ['sword', 'knife'],
      },
      petLevelsByBruteId: {
        '00000000-0000-4000-8000-0000000000aa': { dog1: 15 },
      },
    },
  });

  const fighters = JSON.parse(result.fight.fighters);
  const steps = JSON.parse(result.fight.steps);

  assert.ok(fighters.some((f) => f.id === TRAINING_DUMMY_ID));
  assert.ok(steps.length > 0);
  assert.ok(result.summary.totalDamage > 0);
  assert.ok(result.summary.hits > 0);
  assert.ok(result.summary.turns > 0);
  assert.ok(result.summary.crits >= 0);
  assert.ok(result.summary.maxHit > 0);
});
