import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  StepType, WeaponById, weapons,
} from '@labrute/core';
import { getFighters } from '../lib/utils/fight/getFighters.js';
import {
  fighterArrives,
  orderFighters,
  playFighterTurn,
} from '../lib/utils/fight/fightMethods.js';
import {
  normalizeWeaponBelt,
  pickNextBeltWeapon,
} from '../lib/pantheon/weaponBelt.js';

const allWeaponNames = Object.keys(weapons);

const makeBrute = (id, weaponNames) => ({
  id,
  name: id,
  gender: 'male',
  body: '1002b500314',
  colors: '',
  ranking: 4,
  level: 25,
  pupilsCount: 0,
  hpValue: 500,
  strengthValue: 10,
  agilityValue: 5,
  speedValue: 10,
  hpModifier: 1,
  hpStat: 500,
  skills: {},
  weapons: Object.fromEntries(weaponNames.map((name) => [name, 1])),
  pets: {},
});

test('normalizeWeaponBelt enforces max 12, deduplicates and rejects unowned weapons', () => {
  const owned = allWeaponNames.slice(0, 18);
  const defaultBelt = normalizeWeaponBelt(owned);

  assert.equal(defaultBelt.length, 12);
  assert.deepEqual(defaultBelt, owned.slice(0, 12));

  const requested = [
    owned[5],
    'nonexistent_weapon',
    owned[2],
    owned[5],
    owned[17],
    ...owned.slice(0, 15),
  ];

  const customBelt = normalizeWeaponBelt(owned, requested);

  assert.equal(customBelt.length, 12);
  assert.equal(customBelt[0], owned[5]);
  assert.equal(customBelt[1], owned[2]);
  assert.equal(customBelt[2], owned[17]);
  assert.equal(new Set(customBelt).size, 12);
});

test('pickNextBeltWeapon respects strict order and returns null when exhausted', () => {
  const fighter = {
    weaponBeltOrder: ['knife', 'sword', 'baton'],
    weapons: {
      baton: { name: 'baton' },
      sword: { name: 'sword' },
    },
  };

  assert.equal(pickNextBeltWeapon(fighter)?.name, 'sword');
  delete fighter.weapons.sword;
  assert.equal(pickNextBeltWeapon(fighter)?.name, 'baton');
  delete fighter.weapons.baton;
  assert.equal(pickNextBeltWeapon(fighter), null);
});

test('simulated Pantheon fight equips weapons in exact requested belt order', () => {
  const beltOrder = ['knife', 'baton', 'sword', 'whip'];
  const left = makeBrute('left', ['whip', 'sword', 'baton', 'knife', 'fan', 'axe']);
  const right = makeBrute('right', []);

  // VP-3: Legendary/Epic weapons require level >= 500 to equip in combat.
  left.level = 500;

  const pantheon = {
    enabled: true,
    beltByBruteId: {
      left: beltOrder,
    },
  };

  const fighters = getFighters({
    team1: {
      brutes: [left],
      backups: [],
      bosses: [],
    },
    team2: {
      brutes: [right],
      backups: [],
      bosses: [],
    },
    modifiers: {},
    pantheon,
  });

  const leftFighter = fighters.find((fighter) => fighter.id === 'left');

  assert.ok(leftFighter);
  assert.deepEqual(Object.keys(leftFighter.weapons), beltOrder);
  assert.deepEqual(Object.keys(leftFighter.reloadableWeapons), beltOrder);

  const fightData = {
    modifiers: {},
    fighters,
    initialFighters: structuredClone(fighters),
    steps: [],
    initiative: 0,
    winner: null,
    loser: null,
    overtime: false,
    pantheon,
  };

  for (const fighter of fighters) {
    fighterArrives(fightData, fighter);
  }

  const stats = {
    left: { userId: null },
    right: { userId: null },
  };

  const achievements = {
    left: {
      userId: null,
      achievements: {},
    },
    right: {
      userId: null,
      achievements: {},
    },
  };

  for (let turn = 0; turn < 15 && !fightData.loser; turn += 1) {
    orderFighters(fightData);
    fightData.initiative = fightData.fighters[0].initiative;
    playFighterTurn(fightData, stats, achievements);
  }

  const equippedWeapons = fightData.steps
    .filter((step) => step.a === StepType.Equip && step.b === leftFighter.index)
    .map((step) => WeaponById[step.w]);

  assert.ok(equippedWeapons.length > 0, 'left brute should equip at least one weapon');
  assert.deepEqual(equippedWeapons, beltOrder.slice(0, equippedWeapons.length));
});
