import assert from 'node:assert/strict';
import {
  createHash, randomBytes, randomUUID,
} from 'node:crypto';
import {
  after, before, test,
} from 'node:test';
import {
  generatePantheonLevelUpOptions,
  getPantheonLevelUpOptionKey,
  getXPNeeded,
  PANTHEON_DIAMOND_REROLL_COST,
  PANTHEON_GOLD_REROLL_COST,
  PANTHEON_LEVEL_UP_CHOICES_COUNT,
  PANTHEON_MAX_DIAMOND_REROLLS,
  PANTHEON_MAX_GOLD_REROLLS,
  weaponList,
} from '@labrute/core';
import i18next from 'i18next';
import { createSecurityDatabase } from './helpers/securityDatabase.mjs';
import { GLOBAL } from '../lib/context.js';
import { PantheonLevelUp } from '../lib/pantheon/levelUp.js';
import { ServerState } from '../lib/utils/ServerState.js';

const SESSION_COOKIE = '__Host-labrute-session';
const enabled = !!process.env.OBSERVATION_TEST_DATABASE_URL;
let fixture;
let db;
let prevWeekendForce;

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

const invoke = async (handler, req) => {
  const res = makeRes();

  await handler(req, res);

  return res;
};

before(async () => {
  prevWeekendForce = process.env.PANTHEON_FORCE_WEEKEND_EVENT;
  process.env.PANTHEON_FORCE_WEEKEND_EVENT = 'none';

  if (enabled) {
    await i18next.init({
      lng: 'es',
      resources: { es: { translation: {} } },
    });
    fixture = await createSecurityDatabase();
    db = fixture.prisma;
    ServerState.getModifiers = async () => ({});
    ServerState.isIpBanned = async () => false;
    ServerState.getCurrentEvent = async () => null;
  }
});

after(async () => {
  if (prevWeekendForce === undefined) {
    delete process.env.PANTHEON_FORCE_WEEKEND_EVENT;
  } else {
    process.env.PANTHEON_FORCE_WEEKEND_EVENT = prevWeekendForce;
  }

  await fixture?.close();
  await GLOBAL.close();
});

test('generatePantheonLevelUpOptions produces 3 unique cards with zero repeated weapons', () => {
  const subsetWeapons = weaponList.slice(0, 12).map((w) => w.name);
  const ownedSet = new Set(subsetWeapons);

  for (let i = 0; i < 100; i++) {
    const options = generatePantheonLevelUpOptions({
      level: 10,
      pets: [],
      skills: [],
      weapons: subsetWeapons,
    }, randomUUID);

    assert.equal(options.length, PANTHEON_LEVEL_UP_CHOICES_COUNT);
    const keys = new Set(options.map(getPantheonLevelUpOptionKey));

    assert.equal(keys.size, 3, 'All 3 options must be strictly unique');

    for (const option of options) {
      if (option.type === 'weapon') {
        assert.ok(option.weapon);
        assert.equal(
          ownedSet.has(option.weapon),
          false,
          `Must never offer owned weapon ${option.weapon}`,
        );
      }
    }
  }

  const allWeapons = weaponList.map((w) => w.name);

  for (let i = 0; i < 50; i++) {
    const options = generatePantheonLevelUpOptions({
      level: 50,
      pets: [],
      skills: [],
      weapons: allWeapons,
    }, randomUUID);

    assert.equal(options.length, 3);
    assert.equal(
      options.some((option) => option.type === 'weapon'),
      false,
      'Must offer zero weapons when all 26 weapons are already owned',
    );
  }
});

test('level-up offer persists on F5, enforces gold/diamond reroll caps, logs CurrencyTransaction, and validates choice', { skip: !enabled }, async () => {
  const userId = randomUUID();
  const initialGold = 500;
  const initialDiamonds = 300;

  await db.user.create({
    data: {
      id: userId,
      name: 'LevelUpTester',
      lang: 'es',
      gold: initialGold,
      diamonds: initialDiamonds,
      termsAccepted: true,
    },
  });

  const session = await makeSession(userId);
  const bruteName = `Lvl${randomUUID().slice(0, 8)}`;
  const xpForTwoLevels = getXPNeeded(2) + getXPNeeded(3);
  const starterWeapons = ['knife', 'axe', 'sword', 'fan', 'broadsword'];

  const brute = await db.brute.create({
    data: {
      name: bruteName,
      gender: 'male',
      userId,
      level: 1,
      xp: xpForTwoLevels,
      hpStat: 100,
      hpValue: 100,
      strengthStat: 10,
      strengthValue: 10,
      agilityStat: 10,
      agilityValue: 10,
      speedStat: 10,
      speedValue: 10,
      weapons: starterWeapons,
    },
  });

  // 1) Initial GET returns 3 distinct options and persists them against F5 reload.
  const firstGet = await invoke(PantheonLevelUp.getOffer(db), makeReq({
    params: { name: bruteName },
    session,
  }));

  assert.equal(firstGet.statusCode, 200);
  assert.equal(firstGet.body.options.length, 3);
  assert.equal(firstGet.body.goldRerollsUsed, 0);
  assert.equal(firstGet.body.diamondRerollsUsed, 0);

  const secondGet = await invoke(PantheonLevelUp.getOffer(db), makeReq({
    params: { name: bruteName },
    session,
  }));

  assert.equal(secondGet.statusCode, 200);
  assert.deepEqual(
    secondGet.body.options,
    firstGet.body.options,
    'Reloading (F5) must return exact same persisted offer',
  );

  const oldOptionId = firstGet.body.options[0].id;

  // 2) Gold rerolls: allow #1 and #2, strictly block #3.
  for (let i = 1; i <= PANTHEON_MAX_GOLD_REROLLS; i++) {
    const res = await invoke(PantheonLevelUp.reroll(db), makeReq({
      params: { name: bruteName },
      body: { currency: 'GOLD' },
      session,
    }));

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.goldRerollsUsed, i);
    assert.equal(res.body.userGold, initialGold - i * PANTHEON_GOLD_REROLL_COST);

    for (const option of res.body.options) {
      if (option.type === 'weapon') {
        assert.equal(starterWeapons.includes(option.weapon), false);
      }
    }
  }

  const blockedGold = await invoke(PantheonLevelUp.reroll(db), makeReq({
    params: { name: bruteName },
    body: { currency: 'GOLD' },
    session,
  }));

  assert.equal(blockedGold.statusCode, 409);

  // 3) Diamond rerolls: allow #1..#10, strictly block #11.
  let activeOffer;

  for (let i = 1; i <= PANTHEON_MAX_DIAMOND_REROLLS; i++) {
    const res = await invoke(PantheonLevelUp.reroll(db), makeReq({
      params: { name: bruteName },
      body: { currency: 'DIAMONDS' },
      session,
    }));

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.diamondRerollsUsed, i);
    assert.equal(res.body.userDiamonds, initialDiamonds - i * PANTHEON_DIAMOND_REROLL_COST);
    activeOffer = res.body;
  }

  const blockedDiamond = await invoke(PantheonLevelUp.reroll(db), makeReq({
    params: { name: bruteName },
    body: { currency: 'DIAMONDS' },
    session,
  }));

  assert.equal(blockedDiamond.statusCode, 409);

  // 4) Verify immutable CurrencyTransaction ledger rows match exact balances.
  const goldLedger = await db.currencyTransaction.findMany({
    where: {
      userId,
      currency: 'GOLD',
    },
    orderBy: { createdAt: 'asc' },
  });

  const diamondLedger = await db.currencyTransaction.findMany({
    where: {
      userId,
      currency: 'DIAMONDS',
    },
    orderBy: { createdAt: 'asc' },
  });

  assert.equal(goldLedger.length, PANTHEON_MAX_GOLD_REROLLS);
  assert.equal(goldLedger[0].amount, -PANTHEON_GOLD_REROLL_COST);
  assert.equal(goldLedger[1].balanceAfter, initialGold - 2 * PANTHEON_GOLD_REROLL_COST);

  assert.equal(diamondLedger.length, PANTHEON_MAX_DIAMOND_REROLLS);
  assert.equal(diamondLedger[0].amount, -PANTHEON_DIAMOND_REROLL_COST);
  assert.equal(
    diamondLedger[PANTHEON_MAX_DIAMOND_REROLLS - 1].balanceAfter,
    initialDiamonds - PANTHEON_MAX_DIAMOND_REROLLS * PANTHEON_DIAMOND_REROLL_COST,
  );

  // 5) Reject stale/discarded optionId and fabricated optionId.
  const staleChoice = await invoke(PantheonLevelUp.choose(db), makeReq({
    params: { name: bruteName },
    body: { optionId: oldOptionId },
    session,
  }));

  assert.notEqual(staleChoice.statusCode, 200);

  const fakeChoice = await invoke(PantheonLevelUp.choose(db), makeReq({
    params: { name: bruteName },
    body: { optionId: randomUUID() },
    session,
  }));

  assert.notEqual(fakeChoice.statusCode, 200);

  // 6) Accept valid option from active offer, consume offer, and next level resets reroll caps.
  const validOption = activeOffer.options[0];

  const chosenRes = await invoke(PantheonLevelUp.choose(db), makeReq({
    params: { name: bruteName },
    body: { optionId: validOption.id },
    session,
  }));

  assert.equal(chosenRes.statusCode, 200);
  assert.equal(chosenRes.body.brute.level, 2);

  const consumedOffer = await db.levelUpOffer.findUnique({
    where: {
      bruteId_targetLevel_resets: {
        bruteId: brute.id,
        targetLevel: 2,
        resets: 0,
      },
    },
  });

  assert.ok(consumedOffer?.consumedAt);

  const nextLevelOffer = await invoke(PantheonLevelUp.getOffer(db), makeReq({
    params: { name: bruteName },
    session,
  }));

  assert.equal(nextLevelOffer.statusCode, 200);
  assert.equal(nextLevelOffer.body.targetLevel, 3);
  assert.equal(nextLevelOffer.body.goldRerollsUsed, 0);
  assert.equal(nextLevelOffer.body.diamondRerollsUsed, 0);
});
