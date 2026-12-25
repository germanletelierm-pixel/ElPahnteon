import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  aggregatePantheonGodBonuses,
  calculatePantheonPetStats,
  getPetVisualScale,
  StepType,
} from '@labrute/core';
import { getFighters } from '../lib/utils/fight/getFighters.js';
import {
  checkDeaths,
  orderFighters,
  playFighterTurn,
} from '../lib/utils/fight/fightMethods.js';
import {
  hasLivingTeamUnit,
  selectPetsForMode,
} from '../lib/pantheon/petReform.js';

const fullPets = {
  dog1: 1,
  dog2: 2,
  dog3: 3,
  panther: 2,
  bear: 1,
};

const makeBrute = (id, overrides = {}) => ({
  id,
  name: id,
  gender: 'male',
  body: '1002b500314',
  colors: '',
  ranking: 4,
  level: 25,
  pupilsCount: 0,
  hpValue: 200,
  strengthValue: 15,
  agilityValue: 5,
  speedValue: 10,
  hpModifier: 1,
  hpStat: 200,
  skills: {},
  weapons: {},
  pets: {},
  ...overrides,
});

test('selectPetsForMode enforces 1v1:3, 2v2:2, 4v4:1, 15v15:0 limits', () => {
  assert.equal(selectPetsForMode(fullPets, '1v1').length, 3);
  assert.equal(selectPetsForMode(fullPets, '2v2').length, 2);
  assert.equal(selectPetsForMode(fullPets, '4v4').length, 1);
  assert.equal(selectPetsForMode(fullPets, '15v15').length, 0);
});

test('15v15 mode spawns zero pets and restores hpMalus once without double restoration', () => {
  const baseBrute = makeBrute('left', {
    pets: { bear: 1 },
    hpModifier: 0.6,
    hpValue: 120,
  });

  const fighters = getFighters({
    team1: {
      brutes: [baseBrute],
      backups: [],
      bosses: [],
    },
    team2: {
      brutes: [makeBrute('right')],
      backups: [],
      bosses: [],
    },
    modifiers: {},
    clanFight: true,
    pantheon: {
      enabled: true,
      mode: '15v15',
    },
  });

  const leftFighter = fighters.find((f) => f.id === 'left');

  assert.ok(leftFighter);
  assert.equal(fighters.filter((f) => f.type === 'pet').length, 0);
  // Bear hpMalus is 0.4 -> restored modifier is 1.0 (NOT 1.4).
  assert.ok(Math.abs(baseBrute.hpModifier - 1.0) < 1e-9);
});

test('pet levels 1-50 scale stats and visual milestones at 15, 30, 45', () => {
  const levels = [1, 15, 30, 45, 50];
  const hpByLevel = [];

  for (const level of levels) {
    const fighters = getFighters({
      team1: {
        brutes: [makeBrute('left', { pets: { bear: 1 } })],
        backups: [],
        bosses: [],
      },
      team2: {
        brutes: [makeBrute('right')],
        backups: [],
        bosses: [],
      },
      modifiers: {},
      pantheon: {
        enabled: true,
        mode: '1v1',
        petLevelsByBruteId: {
          left: { bear: level },
        },
      },
    });

    const bear = fighters.find((f) => f.type === 'pet');

    assert.ok(bear);
    assert.equal(bear.level, level);
    assert.equal(bear.size, getPetVisualScale(level));
    hpByLevel.push(bear.maxHp);
  }

  for (let i = 1; i < hpByLevel.length; i += 1) {
    assert.ok(hpByLevel[i] > hpByLevel[i - 1], 'higher pet level must increase max HP');
  }
});

test('post-mortem victory: dead brute wins when its level-50 pet defeats the opponent', () => {
  const left = makeBrute('left', {
    hpValue: 1,
    hpStat: 1,
    speedValue: 1,
    pets: { bear: 3 },
  });

  const right = makeBrute('right', {
    hpValue: 60,
    hpStat: 60,
    strengthValue: 20,
    speedValue: 10,
  });

  const pantheon = {
    enabled: true,
    mode: '1v1',
    petLevelsByBruteId: {
      left: { bear: 50 },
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

  const leftFighter = fighters.find((f) => f.id === 'left');
  const rightFighter = fighters.find((f) => f.id === 'right');

  assert.ok(leftFighter && rightFighter);

  // Force left brute to die first so only its pet remains alive.
  leftFighter.hp = 0;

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

  checkDeaths(fightData, stats);
  assert.equal(fightData.loser, null, 'fight must continue while left pet is alive');
  assert.equal(hasLivingTeamUnit(fightData, 'L'), true);

  for (let turn = 0; turn < 50 && !fightData.loser; turn += 1) {
    orderFighters(fightData);
    fightData.initiative = fightData.fighters[0].initiative;
    playFighterTurn(fightData, stats, achievements);
    checkDeaths(fightData, stats);
  }

  assert.equal(fightData.loser, 'right', 'right brute must lose to the surviving bear');
  assert.equal(hasLivingTeamUnit(fightData, 'L'), true);
});

test('level 1000 fight: active pets take turns and execute real attacks', () => {
  const left = makeBrute('left1000', {
    level: 1000,
    hpValue: 14000,
    hpStat: 11800,
    strengthValue: 750,
    agilityValue: 700,
    speedValue: 750,
    pets: {
      dog1: 1,
      panther: 1,
      bear: 1,
    },
  });

  const right = makeBrute('right1000', {
    level: 1000,
    hpValue: 14000,
    hpStat: 11800,
    strengthValue: 750,
    agilityValue: 700,
    speedValue: 750,
    pets: {},
  });

  const pantheon = {
    enabled: true,
    mode: '1v1',
    petLevelsByBruteId: {
      left1000: {
        dog1: 50,
        panther: 50,
        bear: 50,
      },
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

  const leftFighter = fighters.find((f) => f.id === 'left1000');
  const pets = fighters.filter((f) => f.type === 'pet');

  assert.ok(leftFighter);
  assert.equal(pets.length, 3);

  for (const pet of pets) {
    assert.ok(
      pet.initiative < 0,
      'pet starting initiative must be anchored near level 1000 master',
    );
    assert.ok(
      pet.tempo <= Math.max(0.14, leftFighter.tempo * 1.45) + 0.001,
      'pet tempo must scale with owner so it gets turns at level 1000',
    );
  }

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

  const stats = {
    left1000: { userId: null },
    right1000: { userId: null },
  };

  const achievements = {
    left1000: {
      userId: null,
      achievements: {},
    },
    right1000: {
      userId: null,
      achievements: {},
    },
  };

  for (let turn = 0; turn < 60 && !fightData.loser; turn += 1) {
    orderFighters(fightData);
    fightData.initiative = fightData.fighters[0].initiative;
    playFighterTurn(fightData, stats, achievements);
    checkDeaths(fightData, stats);
  }

  const petAttacks = fightData.steps.filter(
    (step) => (step.a === StepType.AttemptHit || step.a === StepType.Hit)
      && typeof step.f === 'number'
      && step.f < 0,
  );

  assert.ok(
    petAttacks.length > 0,
    'active pets must execute real attacks during a level 1000 fight',
  );
});

test('calculatePantheonPetStats scales with level 1->50, packLeader, and divine synergy', () => {
  const baseBrute = makeBrute('tamer', {
    hpValue: 500,
    strengthValue: 60,
    agilityValue: 40,
    speedValue: 50,
    skills: {},
    equippedTitle: null,
  });

  const lv1 = calculatePantheonPetStats({
    brute: baseBrute,
    petName: 'dog1',
    tier: 1,
    petLevel: 1,
  });

  const lv50 = calculatePantheonPetStats({
    brute: baseBrute,
    petName: 'dog1',
    tier: 1,
    petLevel: 50,
  });

  assert.ok(lv50.hp > lv1.hp);
  assert.ok(lv50.attack > lv1.attack);
  assert.ok(lv50.agility > lv1.agility);
  assert.ok(lv50.speed > lv1.speed);
  assert.ok(lv50.initiative >= lv1.initiative);

  const boostedBrute = {
    ...baseBrute,
    skills: { packLeader: 1 },
    equippedTitle: 'alpha_tamer',
  };

  const boosted = calculatePantheonPetStats({
    brute: boostedBrute,
    petName: 'dog1',
    tier: 1,
    petLevel: 50,
    bonuses: aggregatePantheonGodBonuses({
      zeus: 20,
      gaia: 20,
    }),
  });

  assert.ok(boosted.hp > lv50.hp);
  assert.ok(boosted.attack > lv50.attack);
  assert.ok(boosted.agility > lv50.agility);
  assert.ok(boosted.speed > lv50.speed);
});
