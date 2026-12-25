import assert from 'node:assert/strict';
import {
  createHash, randomBytes, randomUUID,
} from 'node:crypto';
import {
  after, before, test,
} from 'node:test';
import {
  canLevelUp,
  canUnlockGodNode,
  getCalculatedBrute,
  getTotalDivinePointsForLevel,
  getTotalXP,
  getXPNeeded,
  PANTHEON_FALLEN_GOD_INACTIVITY_DAYS,
  PANTHEON_FALLEN_GOD_RITUAL_WINS,
  PANTHEON_GOD_ORDER,
  PANTHEON_GODS_CATALOG,
  PANTHEON_MAX_ARMOR_CAP,
  PANTHEON_MAX_BLOCK_CAP,
  PANTHEON_MAX_BRUTE_LEVEL,
  PANTHEON_MAX_EVASION_CAP,
  PANTHEON_PARALYSIS_IMMUNITY_TURNS,
  PANTHEON_TOTAL_GOD_NODES,
  StepType,
} from '@labrute/core';
import {
  Gender, GodName, PetName, SkillName,
} from '@labrute/prisma';
import i18next from 'i18next';
import { createSecurityDatabase } from './helpers/securityDatabase.mjs';
import { GLOBAL } from '../lib/context.js';
import {
  evaluateGodInactivity,
  getFallenGodVictoryUpdate,
  PantheonGods,
} from '../lib/pantheon/gods.js';
import {
  applyAthenaDivineShield,
  applyDivineOnHitEffects,
  handleDivineTurnStart,
} from '../lib/pantheon/divineCombat.js';
import { getFighters } from '../lib/utils/fight/getFighters.js';
import { getDamage } from '../lib/utils/fight/getDamage.js';
import { ServerState } from '../lib/utils/ServerState.js';
import { Fights } from '../lib/controllers/Fights.js';

const SESSION_COOKIE = '__Host-labrute-session';
const enabled = !!process.env.OBSERVATION_TEST_DATABASE_URL;
let fixture;
let db;

const makeSession = async (userId) => {
  const token = randomBytes(32).toString('base64url');
  const tokenHash = createHash('sha256').update(token).digest();
  const browserId = randomUUID();
  const fingerprint = `fp-${randomUUID()}`;
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

  await db.$executeRaw`
    UPDATE "User"
    SET "sessionTokenHash" = ${tokenHash},
        "sessionBrowserId" = ${browserId}::uuid,
        "sessionExpiresAt" = ${expiresAt},
        "browserIds" = ARRAY[${browserId}]::text[],
        "fingerprints" = ARRAY[${fingerprint}]::text[]
    WHERE id = ${userId}::uuid
  `;

  return {
    token,
    browserId,
    fingerprint,
    cookieHeader: `${SESSION_COOKIE}=${token}`,
  };
};

const makeReq = ({
  params = {}, body = {}, session,
}) => ({
  params,
  body,
  cookies: {
    [SESSION_COOKIE]: session.token,
  },
  headers: {
    cookie: session.cookieHeader,
  },
  security: {
    browserId: session.browserId,
    fingerprint: session.fingerprint,
    validHeaders: true,
    visitorId: '',
  },
  ip: '127.0.0.1',
  socket: {
    remoteAddress: '127.0.0.1',
  },
  get: (name) => (name.toLowerCase() === 'cookie' ? session.cookieHeader : undefined),
});

const makeRes = () => ({
  statusCode: 200,
  body: undefined,
  headersSent: false,
  destroyed: false,
  type() {
    return this;
  },
  status(code) {
    this.statusCode = code;

    return this;
  },
  send(payload) {
    this.body = payload;
    this.headersSent = true;

    return this;
  },
});

const callHandler = async (handler, req) => {
  const res = makeRes();

  await handler(req, res);

  return res;
};

before(async () => {
  await i18next.init({
    lng: 'es',
    resources: {
      es: {
        translation: {
          invalidParameters: 'invalidParameters',
          bruteNotFound: 'bruteNotFound',
          cantFightBeforeLevelingUp: 'cantFightBeforeLevelingUp',
          noFightsLeft: 'noFightsLeft',
        },
      },
    },
  });

  if (!enabled) {
    return;
  }

  fixture = await createSecurityDatabase();
  db = fixture.prisma;
  await ServerState.setModifiers(db, {});
});

after(async () => {
  await fixture?.close();
  await GLOBAL.close();
});

test('Level 1000 XP curve fits 32-bit Int and caps progression cleanly', () => {
  assert.equal(getXPNeeded(10), Math.floor(1.2 * 10 + 3));
  assert.equal(getTotalDivinePointsForLevel(49), 0);
  assert.equal(getTotalDivinePointsForLevel(50), 1);
  assert.equal(getTotalDivinePointsForLevel(1000), PANTHEON_TOTAL_GOD_NODES);

  const totalAt1000 = getTotalXP({
    level: PANTHEON_MAX_BRUTE_LEVEL,
    xp: 0,
  });

  assert.ok(Number.isFinite(totalAt1000) && totalAt1000 > 0);
  assert.ok(totalAt1000 < 2_000_000_000, 'Cumulative XP must safely fit PostgreSQL Int');

  assert.equal(canLevelUp({
    level: 1000,
    xp: 999999,
  }), false);
});

test('God % bonuses and packLeader scale brute and active pets in combat setup', () => {
  const baseBrute = {
    id: 'brute-a',
    name: 'BruteA',
    gender: Gender.male,
    body: '1002b500314',
    colors: '0'.repeat(96),
    ranking: 5,
    level: 60,
    pupilsCount: 0,
    hpStat: 400,
    hpModifier: 1,
    hpValue: 400,
    strengthStat: 40,
    strengthModifier: 1,
    strengthValue: 40,
    agilityStat: 30,
    agilityModifier: 1,
    agilityValue: 30,
    speedStat: 30,
    speedModifier: 1,
    speedValue: 30,
    skills: [],
    weapons: [],
    pets: [PetName.dog1],
  };

  const opponentBrute = {
    ...baseBrute,
    id: 'brute-b',
    name: 'BruteB',
    pets: [],
  };

  const baseline = getFighters({
    team1: {
      brutes: [getCalculatedBrute(baseBrute, {})],
      backups: [],
      bosses: [],
    },
    team2: {
      brutes: [getCalculatedBrute(opponentBrute, {})],
      backups: [],
      bosses: [],
    },
    modifiers: {},
    pantheon: { enabled: true },
  });

  const empoweredBrute = {
    ...baseBrute,
    skills: [SkillName.packLeader, SkillName.executioner, SkillName.ironWill],
  };

  const boosted = getFighters({
    team1: {
      brutes: [getCalculatedBrute(empoweredBrute, {})],
      backups: [],
      bosses: [],
    },
    team2: {
      brutes: [getCalculatedBrute(opponentBrute, {})],
      backups: [],
      bosses: [],
    },
    modifiers: {},
    pantheon: {
      enabled: true,
      godsByBruteId: {
        'brute-a': {
          activeGod: GodName.zeus,
          godLevels: {
            [GodName.zeus]: 20,
            [GodName.gaia]: 20,
          },
          supremeSkill: null,
          isGodState: false,
          isFallenGod: false,
        },
      },
    },
  });

  const baseMain = baseline.find((f) => f.id === 'brute-a');
  const boostedMain = boosted.find((f) => f.id === 'brute-a');
  const basePet = baseline.find((f) => f.type === 'pet');
  const boostedPet = boosted.find((f) => f.type === 'pet');

  assert.ok(boostedMain.maxHp > baseMain.maxHp);
  assert.ok(boostedMain.speed > baseMain.speed);
  assert.ok(boostedPet.maxHp > basePet.maxHp);
  assert.ok(boostedPet.baseDamage > basePet.baseDamage);

  // Verify executioner boosts damage against low HP target under pantheon.enabled.
  const previousRandom = Math.random;

  Math.random = () => 0.99;

  try {
    const lowHpTarget = boosted.find((f) => f.id === 'brute-b');

    lowHpTarget.hp = Math.floor(lowHpTarget.maxHp * 0.2);

    const execDmg = getDamage(false, boostedMain, lowHpTarget, undefined, true).damage;
    const normalDmg = getDamage(false, baseMain, lowHpTarget, undefined, true).damage;

    assert.ok(execDmg > normalDmg);
  } finally {
    Math.random = previousRandom;
  }
});

test('Zeus lightning paralyzes for 1 turn, Athena shield absorbs, and Hades poisons', () => {
  const zeus = {
    index: 1,
    team: 'L',
    type: 'brute',
    hp: 300,
    maxHp: 300,
    strength: 50,
    speed: 40,
    agility: 30,
    unlockedDivineSkillIds: new Set(['zeus_storm_spark', 'zeus_thunder_judgment', 'hades_styx_toxin']),
    activeSupremeId: 'supreme_zeus_wrath',
  };

  const target = {
    index: 2,
    team: 'R',
    type: 'brute',
    hp: 300,
    maxHp: 300,
    strength: 30,
    speed: 25,
    agility: 25,
    unlockedDivineSkillIds: new Set(['athena_aegis_barrier']),
    athenaAegisUnlocked: true,
    athenaShieldCharges: 1,
    athenaShieldCooldown: 0,
  };

  const fightData = {
    pantheon: { enabled: true },
    steps: [],
    loser: null,
    fighters: [zeus, target],
  };

  const reduced = applyAthenaDivineShield({
    fightData,
    opponent: target,
    damage: 100,
  });

  assert.ok(reduced < 100);
  assert.equal(fightData.steps.at(-1).a, StepType.Block);
  assert.equal(fightData.steps.at(-1).dv, 'athena_aegis_block');

  const previousRandom = Math.random;

  Math.random = () => 0.01;

  try {
    applyDivineOnHitEffects({
      fightData,
      fighter: zeus,
      opponent: target,
      dealt: 50,
      healFighter: () => undefined,
    });
  } finally {
    Math.random = previousRandom;
  }

  const boltStep = fightData.steps.find((s) => s.dv === 'zeus_lightning_strike');

  assert.ok(boltStep);
  assert.equal(boltStep.p, 1);
  assert.equal(target.paralyzedTurns, 1);
  assert.ok(target.pantheonPoisonTurns >= 2);

  let initiativeAdvanced = 0;

  const skipped = handleDivineTurnStart({
    fightData,
    fighter: target,
    healFighter: () => undefined,
    advanceInitiative: () => {
      initiativeAdvanced += 1;
    },
  });

  assert.equal(skipped, true);
  assert.equal(initiativeAdvanced, 1);
  assert.equal(target.paralyzedTurns, 0);
  assert.equal(target.paralysisImmunityTurns, PANTHEON_PARALYSIS_IMMUNITY_TURNS);
  assert.equal(PANTHEON_PARALYSIS_IMMUNITY_TURNS, 2);
  assert.equal(fightData.steps.at(-1).dv, 'paralysisEnd');

  // Verify hard armor cap (65%) under pantheonEnabled vs legacy (90%).
  const prevRng = Math.random;

  Math.random = () => 0.99;

  try {
    const heavyTank = {
      ...target,
      armor: 0.95,
      hp: 500,
      maxHp: 500,
      criticalChance: 0,
      skills: {},
      activeSkills: [],
      activeWeapon: null,
    };

    const striker = {
      ...zeus,
      baseDamage: 100,
      strength: 0,
      criticalChance: 0,
      skills: {},
      activeSkills: [],
      activeWeapon: null,
    };

    const pantheonDmg = getDamage(false, striker, heavyTank, undefined, true).damage;
    const legacyDmg = getDamage(false, striker, heavyTank, undefined, false).damage;

    assert.equal(PANTHEON_MAX_EVASION_CAP, 0.55);
    assert.equal(PANTHEON_MAX_BLOCK_CAP, 0.55);
    assert.equal(PANTHEON_MAX_ARMOR_CAP, 0.65);
    assert.ok(pantheonDmg > legacyDmg, 'Pantheon 65% armor cap must allow more damage than legacy 90%');
  } finally {
    Math.random = prevRng;
  }
});

test('Radial 7-god graph enforces Branch A/B connectivity and milestone gates 7/14/20', () => {
  for (const god of PANTHEON_GOD_ORDER) {
    const def = PANTHEON_GODS_CATALOG[god];

    assert.equal(def.nodes.length, 20, `${god} must have exactly 20 nodes`);
    assert.equal(canUnlockGodNode(god, [], `${god}_a1`).ok, true);
    assert.equal(canUnlockGodNode(god, [], `${god}_b1`).ok, true);
    assert.equal(canUnlockGodNode(god, [], `${god}_a3`).ok, false);
    assert.equal(canUnlockGodNode(god, [], `${god}_m7`).ok, false);

    // Reaching m7 along ONLY Branch A (3 nodes) must stay blocked until 6 nodes are unlocked.
    assert.equal(
      canUnlockGodNode(god, [`${god}_a1`, `${god}_a2`, `${god}_a3`], `${god}_m7`).ok,
      false,
    );

    const seg1 = [`${god}_a1`, `${god}_a2`, `${god}_a3`, `${god}_b1`, `${god}_b2`, `${god}_b3`];

    assert.equal(canUnlockGodNode(god, seg1, `${god}_m7`).ok, true);

    const upTo13 = [
      ...seg1,
      `${god}_m7`,
      `${god}_a4`,
      `${god}_a5`,
      `${god}_a6`,
      `${god}_b4`,
      `${god}_b5`,
      `${god}_b6`,
    ];

    assert.equal(canUnlockGodNode(god, upTo13, `${god}_m14`).ok, true);

    const upTo19 = [
      ...upTo13,
      `${god}_m14`,
      `${god}_a7`,
      `${god}_a8`,
      `${god}_b7`,
      `${god}_b8`,
      `${god}_c19`,
    ];

    assert.equal(canUnlockGodNode(god, upTo19, `${god}_m20`).ok, true);
  }
});

test('Gods API enforces Lv 50 unlock, sequential 20/20 lock, Lv 1000 Supreme, and 14-day Fallen God', {
  skip: !enabled,
}, async () => {
  const user = await db.user.create({
    data: {
      id: randomUUID(),
      name: 'GodTester',
      username: `god_${randomUUID().slice(0, 8)}`,
    },
  });

  const session = await makeSession(user.id);

  const lv49 = await db.brute.create({
    data: {
      name: 'Below50',
      gender: Gender.male,
      userId: user.id,
      level: 49,
      hpStat: 100,
      hpValue: 100,
    },
  });

  const lockedRes = await callHandler(PantheonGods.select(db), makeReq({
    params: { name: lv49.name },
    body: { god: GodName.zeus },
    session,
  }));

  assert.equal(lockedRes.statusCode, 409);

  const hero = await db.brute.create({
    data: {
      name: 'PantheonHero',
      gender: Gender.male,
      userId: user.id,
      level: 1000,
      hpStat: 500,
      hpValue: 500,
    },
  });

  const selectZeus = await callHandler(PantheonGods.select(db), makeReq({
    params: { name: hero.name },
    body: { god: GodName.zeus },
    session,
  }));

  assert.equal(selectZeus.statusCode, 200);
  assert.equal(selectZeus.body.activeGod, GodName.zeus);

  const upgradeOne = await callHandler(PantheonGods.upgrade(db), makeReq({
    params: { name: hero.name },
    session,
  }));

  assert.equal(upgradeOne.statusCode, 200);
  assert.equal(upgradeOne.body.progress[0].level, 1);

  // Switching before 20/20 must be rejected with 409.
  const blockedSwitch = await callHandler(PantheonGods.select(db), makeReq({
    params: { name: hero.name },
    body: { god: GodName.ares },
    session,
  }));

  assert.equal(blockedSwitch.statusCode, 409);

  // Complete Zeus 20/20 and verify switching to Ares succeeds.
  for (let i = 2; i <= 20; i++) {
    const res = await callHandler(PantheonGods.upgrade(db), makeReq({
      params: { name: hero.name },
      session,
    }));

    assert.equal(res.statusCode, 200);
  }

  const switchAres = await callHandler(PantheonGods.select(db), makeReq({
    params: { name: hero.name },
    body: { god: GodName.ares },
    session,
  }));

  assert.equal(switchAres.statusCode, 200);
  assert.equal(switchAres.body.activeGod, GodName.ares);

  // Complete Ares 20/20 to reach the strict 2-God cap (Zeus + Ares).
  await db.bruteGodProgress.upsert({
    where: {
      bruteId_god: {
        bruteId: hero.id,
        god: GodName.ares,
      },
    },
    create: {
      bruteId: hero.id,
      god: GodName.ares,
      level: 20,
      completedAt: new Date(),
      order: 2,
    },
    update: {
      level: 20,
      completedAt: new Date(),
    },
  });

  // Attempting to select a 3rd God must be rejected with HTTP 400.
  const thirdGodRes = await callHandler(PantheonGods.select(db), makeReq({
    params: { name: hero.name },
    body: { god: GodName.gaia },
    session,
  }));

  assert.equal(thirdGodRes.statusCode, 400);

  // Attempting to pick a Supreme skill from a non-completed God must return HTTP 400.
  const invalidSupremeRes = await callHandler(PantheonGods.chooseSupreme(db), makeReq({
    params: { name: hero.name },
    body: { supremeSkill: 'supreme_gaia_worldtree' },
    session,
  }));

  assert.equal(invalidSupremeRes.statusCode, 400);

  // Aura endpoint: reject uncompleted God (HTTP 400), accept completed God & unequip (HTTP 200).
  const invalidAuraRes = await callHandler(PantheonGods.setAura(db), makeReq({
    params: { name: hero.name },
    body: { aura: GodName.gaia },
    session,
  }));

  assert.equal(invalidAuraRes.statusCode, 400);

  const equipAresAuraRes = await callHandler(PantheonGods.setAura(db), makeReq({
    params: { name: hero.name },
    body: { aura: GodName.ares },
    session,
  }));

  assert.equal(equipAresAuraRes.statusCode, 200);
  assert.equal(equipAresAuraRes.body.equippedAura, GodName.ares);

  const unequipAuraRes = await callHandler(PantheonGods.setAura(db), makeReq({
    params: { name: hero.name },
    body: { aura: null },
    session,
  }));

  assert.equal(unequipAuraRes.statusCode, 200);
  assert.equal(unequipAuraRes.body.equippedAura, null);

  const equipZeusAuraRes = await callHandler(PantheonGods.setAura(db), makeReq({
    params: { name: hero.name },
    body: { aura: GodName.zeus },
    session,
  }));

  assert.equal(equipZeusAuraRes.statusCode, 200);
  assert.equal(equipZeusAuraRes.body.equippedAura, GodName.zeus);

  const supremeRes = await callHandler(PantheonGods.chooseSupreme(db), makeReq({
    params: { name: hero.name },
    body: { supremeSkill: 'supreme_zeus_wrath' },
    session,
  }));

  assert.equal(supremeRes.statusCode, 200);
  assert.equal(supremeRes.body.isGodState, true);
  assert.equal(supremeRes.body.isFallenGod, false);
  assert.equal(supremeRes.body.bonuses.shiningArmorActive, true);

  // Simulate 15 days inactivity -> Fallen God.
  const oldDate = new Date(Date.now() - ((PANTHEON_FALLEN_GOD_INACTIVITY_DAYS + 1) * 86400000));

  await db.brute.update({
    where: { id: hero.id },
    data: { lastActiveAt: oldDate },
  });

  const inactivity = await evaluateGodInactivity(db, {
    id: hero.id,
    isGodState: true,
    isFallenGod: false,
    fallenGodRitualWins: 0,
    lastActiveAt: oldDate,
  });

  assert.equal(inactivity.transitioned, true);
  assert.equal(inactivity.isFallenGod, true);

  // Verify 5-win recovery ritual restores God State strictly on the 5th win.
  let state = {
    isGodState: true,
    isFallenGod: true,
    fallenGodRitualWins: 0,
  };

  for (let win = 1; win < PANTHEON_FALLEN_GOD_RITUAL_WINS; win++) {
    const patch = getFallenGodVictoryUpdate(state);

    state = {
      ...state,
      ...patch,
    };
    assert.equal(state.isFallenGod, true);
    assert.equal(state.fallenGodRitualWins, win);
  }

  const finalPatch = getFallenGodVictoryUpdate(state);

  state = {
    ...state,
    ...finalPatch,
  };
  assert.equal(state.isFallenGod, false);
  assert.equal(state.fallenGodRitualWins, 0);

  // Full end-to-end Arena recovery test via Fights.create(db) on PostgreSQL.
  const weakOpponent = await db.brute.create({
    data: {
      name: 'RitualTarget',
      gender: Gender.male,
      level: 1,
      hpStat: 1,
      hpValue: 1,
      strengthStat: 1,
      strengthValue: 1,
      agilityStat: 1,
      agilityValue: 1,
      speedStat: 1,
      speedValue: 1,
      body: '1002b500314',
      colors: '0'.repeat(96),
    },
  });

  await db.brute.update({
    where: { id: hero.id },
    data: {
      hpStat: 5000,
      hpValue: 5000,
      strengthStat: 500,
      strengthValue: 500,
      speedStat: 200,
      speedValue: 200,
      isGodState: true,
      isFallenGod: true,
      fallenGodRitualWins: 0,
      lastActiveAt: oldDate,
      opponents: { set: [{ id: weakOpponent.id }] },
    },
  });

  for (let win = 1; win <= PANTHEON_FALLEN_GOD_RITUAL_WINS; win++) {
    await db.brute.update({
      where: { id: hero.id },
      data: {
        lastFightAt: new Date(Date.now() - 10_000),
        opponents: { set: [{ id: weakOpponent.id }] },
      },
    });

    const fightRes = await callHandler(Fights.create(db), makeReq({
      body: {
        brute1: hero.name,
        brute2: weakOpponent.name,
      },
      session,
    }));

    assert.equal(fightRes.statusCode, 200);

    const refreshed = await db.brute.findUnique({
      where: { id: hero.id },
      select: {
        isFallenGod: true,
        fallenGodRitualWins: true,
      },
    });

    if (win < PANTHEON_FALLEN_GOD_RITUAL_WINS) {
      assert.equal(refreshed.isFallenGod, true);
      assert.equal(refreshed.fallenGodRitualWins, win);
    } else {
      assert.equal(refreshed.isFallenGod, false);
      assert.equal(refreshed.fallenGodRitualWins, 0);
    }
  }
});
