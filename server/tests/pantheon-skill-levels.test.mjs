import assert from 'node:assert/strict';
import {
  createHash, randomBytes, randomUUID,
} from 'node:crypto';
import {
  after, before, test,
} from 'node:test';
import {
  generatePantheonLevelUpOptions,
  getCalculatedBrute,
  getPantheonPositiveSkillModifiers,
  getSkillUpgradeGoldCost,
  PANTHEON_SKILL_MAX_LEVEL,
} from '@labrute/core';
import { Gender, SkillName } from '@labrute/prisma';
import i18next from 'i18next';
import { createSecurityDatabase } from './helpers/securityDatabase.mjs';
import { GLOBAL } from '../lib/context.js';
import { PantheonSkills } from '../lib/pantheon/skills.js';
import { getDamage } from '../lib/utils/fight/getDamage.js';
import { getFighters } from '../lib/utils/fight/getFighters.js';
import { ServerState } from '../lib/utils/ServerState.js';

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

const callHandler = async (handler, req) => {
  const res = {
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
  };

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
          userNotFound: 'userNotFound',
          maxTierReached: 'maxTierReached',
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

test('F4.1-6: skill level scaling affects Pantheon combat stats & excludes Lv 3 skills from level-up', () => {
  const makeBrute = (skillLevel) => ({
    id: `skill-lvl-${skillLevel}`,
    name: `SkillLvl${skillLevel}`,
    gender: Gender.male,
    colors: 'col0',
    body: 'p1',
    ranking: 0,
    level: 50,
    pupilsCount: 0,
    hpStat: 500,
    hpModifier: 1,
    hpValue: 500,
    strengthStat: 100,
    strengthModifier: 1,
    strengthValue: 100,
    agilityStat: 100,
    agilityModifier: 1,
    agilityValue: 100,
    speedStat: 100,
    speedModifier: 1,
    speedValue: 100,
    weapons: [],
    pets: [],
    skills: [SkillName.shield],
    skillProgress: [
      {
        skill: SkillName.shield,
        level: skillLevel,
      },
    ],
  });

  const calc1 = getCalculatedBrute(makeBrute(1), {});
  const calc2 = getCalculatedBrute(makeBrute(2), {});
  const calc3 = getCalculatedBrute(makeBrute(3), {});

  assert.equal(calc1.skills[SkillName.shield], 1);
  assert.equal(calc2.skills[SkillName.shield], 2);
  assert.equal(calc3.skills[SkillName.shield], 3);

  const getBlock = (calc) => {
    const fighters = getFighters({
      team1: {
        brutes: [calc],
        backups: [],
        bosses: [],
      },
      team2: {
        brutes: [{
          ...calc,
          id: 'opp',
          skills: {},
        }],
        backups: [],
        bosses: [],
      },
      modifiers: {},
      pantheon: {
        enabled: true,
        mode: '1v1',
      },
    });

    return fighters.find((f) => f.id === calc.id).block;
  };

  assert.ok(getBlock(calc2) > getBlock(calc1), 'Lv 2 Shield must grant more Block than Lv 1');
  assert.ok(getBlock(calc3) > getBlock(calc2), 'Lv 3 Shield must grant more Block than Lv 2');

  // Level-up generator never offers a skill that is already Lv 3/3.
  const maxedBrute = {
    level: 50,
    pets: [],
    weapons: [],
    skills: [SkillName.armor, SkillName.armor, SkillName.armor],
  };

  for (let i = 0; i < 40; i++) {
    const options = generatePantheonLevelUpOptions(maxedBrute, randomUUID);

    for (const option of options) {
      if (option.type === 'skill') {
        assert.notEqual(option.skill, SkillName.armor);
      }
    }
  }
});

test('F4.1-6 DB: Cell skill upgrade 1->2->3 debits Gold, writes ledger, and caps at Lv 3', {
  skip: !enabled,
}, async () => {
  const userId = randomUUID();
  const bruteId = randomUUID();
  const bruteName = `SkillUpg${randomUUID().slice(0, 6)}`;
  const initialGold = 5000;

  await db.user.create({
    data: {
      id: userId,
      name: `U${userId.slice(0, 6)}`,
      gold: initialGold,
      diamonds: 50,
      termsAccepted: true,
    },
  });

  await db.brute.create({
    data: {
      id: bruteId,
      name: bruteName,
      userId,
      gender: Gender.male,
      body: 'p1',
      colors: 'col0',
      level: 20,
      hpStat: 200,
      hpModifier: 1,
      hpValue: 200,
      strengthStat: 40,
      strengthModifier: 1,
      strengthValue: 40,
      agilityStat: 30,
      agilityModifier: 1,
      agilityValue: 30,
      speedStat: 25,
      speedModifier: 1,
      speedValue: 25,
      skills: [SkillName.shield],
    },
  });

  const session = await makeSession(userId);
  const cost1to2 = getSkillUpgradeGoldCost(SkillName.shield, 1);
  const cost2to3 = getSkillUpgradeGoldCost(SkillName.shield, 2);

  // 1 -> 2
  const up2 = await callHandler(
    PantheonSkills.upgrade(db),
    makeReq({
      params: {
        name: bruteName,
        skill: SkillName.shield,
      },
      session,
    }),
  );

  assert.equal(up2.statusCode, 200);
  assert.equal(up2.body.level, 2);
  assert.equal(up2.body.goldCost, cost1to2);
  assert.equal(up2.body.userGold, initialGold - cost1to2);

  // 2 -> 3
  const up3 = await callHandler(
    PantheonSkills.upgrade(db),
    makeReq({
      params: {
        name: bruteName,
        skill: SkillName.shield,
      },
      session,
    }),
  );

  assert.equal(up3.statusCode, 200);
  assert.equal(up3.body.level, PANTHEON_SKILL_MAX_LEVEL);
  assert.equal(up3.body.goldCost, cost2to3);
  assert.equal(up3.body.userGold, initialGold - cost1to2 - cost2to3);

  const progressRow = await db.bruteSkillProgress.findUnique({
    where: {
      bruteId_skill: {
        bruteId,
        skill: SkillName.shield,
      },
    },
  });

  assert.equal(progressRow.level, 3);

  const ledgerEntries = await db.currencyTransaction.findMany({
    where: {
      userId,
      reason: 'SKILL_LEVEL_UPGRADE',
    },
    orderBy: { createdAt: 'asc' },
  });

  assert.equal(ledgerEntries.length, 2);
  assert.equal(ledgerEntries[0].amount, -cost1to2);
  assert.equal(ledgerEntries[1].amount, -cost2to3);

  // 3 -> 4 must fail with cap error.
  const over = await callHandler(
    PantheonSkills.upgrade(db),
    makeReq({
      params: {
        name: bruteName,
        skill: SkillName.shield,
      },
      session,
    }),
  );

  assert.equal(over.statusCode, 409);
});

test('F4.2-4 DB: reset skills (single & global) restores Lv 1, round-trips stats, and skips charge when already Lv 1', {
  skip: !enabled,
}, async () => {
  const userId = randomUUID();
  const bruteId = randomUUID();
  const bruteName = `SkillRst${randomUUID().slice(0, 6)}`;
  const initialGold = 10000;

  await db.user.create({
    data: {
      id: userId,
      name: `U${userId.slice(0, 6)}`,
      gold: initialGold,
      diamonds: 50,
      termsAccepted: true,
    },
  });

  await db.brute.create({
    data: {
      id: bruteId,
      name: bruteName,
      userId,
      gender: Gender.male,
      body: 'p1',
      colors: 'col0',
      level: 30,
      hpStat: 300,
      hpModifier: 1,
      hpValue: 300,
      strengthStat: 50,
      strengthModifier: 1,
      strengthValue: 50,
      agilityStat: 40,
      agilityModifier: 1,
      agilityValue: 40,
      speedStat: 30,
      speedModifier: 1,
      speedValue: 30,
      skills: [
        SkillName.herculeanStrength,
        SkillName.lightningBolt,
        SkillName.shield,
      ],
    },
  });

  const session = await makeSession(userId);

  // Upgrade herculeanStrength 1 -> 2 and lightningBolt 1 -> 3.
  const hercUp = await callHandler(
    PantheonSkills.upgrade(db),
    makeReq({
      params: {
        name: bruteName,
        skill: SkillName.herculeanStrength,
      },
      session,
    }),
  );

  assert.equal(hercUp.statusCode, 200);
  const strengthLv2 = hercUp.body.brute.strengthValue;

  assert.ok(strengthLv2 > 50, 'herculeanStrength Lv 2 must raise strengthValue');

  await callHandler(
    PantheonSkills.upgrade(db),
    makeReq({
      params: {
        name: bruteName,
        skill: SkillName.lightningBolt,
      },
      session,
    }),
  );
  await callHandler(
    PantheonSkills.upgrade(db),
    makeReq({
      params: {
        name: bruteName,
        skill: SkillName.lightningBolt,
      },
      session,
    }),
  );

  const prevOverride = process.env.PANTHEON_SKILLS_RESPEC_GOLD_COST;

  delete process.env.PANTHEON_SKILLS_RESPEC_GOLD_COST;

  try {
    // 1. Free single-skill reset (default dev mode).
    const goldBeforeSingle = (await db.user.findUnique({
      where: { id: userId },
      select: { gold: true },
    })).gold;

    const singleReset = await callHandler(
      PantheonSkills.reset(db),
      makeReq({
        params: { name: bruteName },
        body: { skill: SkillName.herculeanStrength },
        session,
      }),
    );

    assert.equal(singleReset.statusCode, 200);
    assert.equal(singleReset.body.resetCount, 1);
    assert.equal(singleReset.body.goldCost, 0);
    assert.equal(singleReset.body.userGold, goldBeforeSingle);
    assert.equal(singleReset.body.brute.strengthValue, 50, 'Resetting strength must revert delta');

    const boltRow = await db.bruteSkillProgress.findUnique({
      where: {
        bruteId_skill: {
          bruteId,
          skill: SkillName.lightningBolt,
        },
      },
    });

    assert.equal(boltRow.level, 3, 'Unrelated skill must remain at Lv 3');

    // 2. Paid global reset logs CurrencyTransaction.
    process.env.PANTHEON_SKILLS_RESPEC_GOLD_COST = '1000';

    const globalReset = await callHandler(
      PantheonSkills.reset(db),
      makeReq({
        params: { name: bruteName },
        body: {},
        session,
      }),
    );

    assert.equal(globalReset.statusCode, 200);
    assert.equal(globalReset.body.resetCount, 1);
    assert.equal(globalReset.body.goldCost, 1000);
    assert.equal(globalReset.body.userGold, goldBeforeSingle - 1000);

    const ledger = await db.currencyTransaction.findMany({
      where: {
        userId,
        reason: 'PANTHEON_SKILLS_RESET',
      },
    });

    assert.equal(ledger.length, 1);
    assert.equal(ledger[0].amount, -1000);

    // 3. Re-running reset when all skills are already Lv 1 MUST NOT charge gold or log ledger.
    const noopReset = await callHandler(
      PantheonSkills.reset(db),
      makeReq({
        params: { name: bruteName },
        body: {},
        session,
      }),
    );

    assert.equal(noopReset.statusCode, 200);
    assert.equal(noopReset.body.resetCount, 0);
    assert.equal(noopReset.body.goldCost, 0);
    assert.equal(noopReset.body.userGold, goldBeforeSingle - 1000);

    const ledgerAfterNoop = await db.currencyTransaction.findMany({
      where: {
        userId,
        reason: 'PANTHEON_SKILLS_RESET',
      },
    });

    assert.equal(ledgerAfterNoop.length, 1);
  } finally {
    if (prevOverride === undefined) {
      delete process.env.PANTHEON_SKILLS_RESPEC_GOLD_COST;
    } else {
      process.env.PANTHEON_SKILLS_RESPEC_GOLD_COST = prevOverride;
    }
  }
});

test('VF-7.3: Pantheon strips all negative self-penalties from skills while preserving positive bonuses', () => {
  const checkedSkills = [
    SkillName.immortality,
    SkillName.armor,
    SkillName.shield,
    SkillName.deity,
    SkillName.monk,
    SkillName.fastMetabolism,
    SkillName.leadSkeleton,
    SkillName.reconnaissance,
  ];

  for (const skillName of checkedSkills) {
    const posMods = getPantheonPositiveSkillModifiers(skillName);

    for (const [stat, mod] of Object.entries(posMods)) {
      if (mod.opponent) {
        continue;
      }

      if (mod.flat) {
        assert.ok(mod.flat.every((v) => v >= 0), `${skillName}.${stat}.flat must be >= 0`);
      }

      if (mod.percent) {
        assert.ok(mod.percent.every((v) => v >= 0), `${skillName}.${stat}.percent must be >= 0`);
      }
    }
  }

  // Inherited DB negative modifiers (e.g. Immortality -25%, Armor -15%) are neutralized in profile.
  const inherited = getCalculatedBrute({
    id: 'vf73-inherited',
    name: 'Vf73Hero',
    gender: Gender.male,
    colors: 'col0',
    body: 'p1',
    ranking: 0,
    level: 50,
    pupilsCount: 0,
    hpStat: 500,
    hpModifier: 3.5,
    hpValue: 1850,
    strengthStat: 100,
    strengthModifier: 0.75,
    strengthValue: 75,
    agilityStat: 100,
    agilityModifier: 0.75,
    agilityValue: 75,
    speedStat: 100,
    speedModifier: 0.6,
    speedValue: 60,
    weapons: [],
    pets: [],
    skills: [
      SkillName.immortality,
      SkillName.armor,
      SkillName.shield,
      SkillName.monk,
      SkillName.fastMetabolism,
      SkillName.leadSkeleton,
      SkillName.reconnaissance,
    ],
  }, {});

  assert.equal(inherited.strengthModifier, 1);
  assert.equal(inherited.strengthValue, 100);
  assert.equal(inherited.agilityModifier, 1);
  assert.equal(inherited.agilityValue, 100);
  assert.ok(inherited.speedModifier >= 2.5);
  assert.ok(inherited.speedValue >= 250);

  const opp = getCalculatedBrute({
    id: 'vf73-opp',
    name: 'Vf73Opp',
    gender: Gender.male,
    colors: 'col0',
    body: 'p1',
    ranking: 0,
    level: 50,
    pupilsCount: 0,
    hpStat: 500,
    hpModifier: 1,
    hpValue: 500,
    strengthStat: 100,
    strengthModifier: 1,
    strengthValue: 100,
    agilityStat: 100,
    agilityModifier: 1,
    agilityValue: 100,
    speedStat: 100,
    speedModifier: 1,
    speedValue: 100,
    weapons: [],
    pets: [],
    skills: [],
  }, {});

  const pantheonFighters = getFighters({
    team1: {
      brutes: [inherited],
      backups: [],
      bosses: [],
    },
    team2: {
      brutes: [opp],
      backups: [],
      bosses: [],
    },
    modifiers: {},
    pantheon: {
      enabled: true,
      mode: '1v1',
    },
  });

  const heroFighter = pantheonFighters.find((f) => f.id === inherited.id);
  const oppFighter = pantheonFighters.find((f) => f.id === opp.id);

  assert.ok(heroFighter.hitSpeed >= 0, 'monk/fastMetabolism must not subtract hitSpeed');
  assert.ok(heroFighter.criticalChance >= 0, 'fastMetabolism must not subtract criticalChance');
  assert.ok(heroFighter.evasion >= 0, 'leadSkeleton must not subtract evasion');

  // Verify shield does NOT apply -25% damage penalty under Pantheon combat.
  const noShieldFighters = getFighters({
    team1: {
      brutes: [{
        ...inherited,
        id: 'vf73-noshield',
        skills: {},
      }],
      backups: [],
      bosses: [],
    },
    team2: {
      brutes: [{
        ...opp,
        id: 'vf73-opp2',
      }],
      backups: [],
      bosses: [],
    },
    modifiers: {},
    pantheon: {
      enabled: true,
      mode: '1v1',
    },
  });

  const noShieldFighter = noShieldFighters.find((f) => f.id === 'vf73-noshield');
  const oppFighter2 = noShieldFighters.find((f) => f.id === 'vf73-opp2');

  const prevRand = Math.random;

  Math.random = () => 0.99;

  try {
    const dmgWithShield = getDamage(false, heroFighter, oppFighter, undefined, true).damage;
    const dmgNoShield = getDamage(false, noShieldFighter, oppFighter2, undefined, true).damage;

    assert.equal(dmgWithShield, dmgNoShield, 'Shield must not reduce hero damage in Pantheon');
  } finally {
    Math.random = prevRand;
  }
});
