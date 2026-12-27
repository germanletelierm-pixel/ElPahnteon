import assert from 'node:assert/strict';
import {
  createHash, randomBytes, randomUUID,
} from 'node:crypto';
import {
  after, before, test,
} from 'node:test';
import {
  applyPetXpGain,
  getPetFightXpReward,
  getPetXpForNextLevel,
  LimitError,
  PANTHEON_MAX_BELT_WEAPONS,
  PANTHEON_PET_LOSS_XP,
  PANTHEON_PET_MAX_LEVEL,
  PANTHEON_PET_WIN_XP,
} from '@labrute/core';
import i18next from 'i18next';
import { createSecurityDatabase } from './helpers/securityDatabase.mjs';
import { GLOBAL } from '../lib/context.js';
import {
  assertBruteFightCooldownReady,
  claimBruteFightCooldown,
} from '../lib/pantheon/fightCooldown.js';
import { initPantheonRoutes } from '../lib/pantheon/routes.js';
import { Fights } from '../lib/controllers/Fights.js';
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

const makeRes = () => {
  const result = {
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

  return result;
};

before(async () => {
  if (enabled) {
    await i18next.init({
      lng: 'en',
      resources: { en: { translation: {} } },
    });
    fixture = await createSecurityDatabase();
    db = fixture.prisma;
    ServerState.getModifiers = async () => ({});
    ServerState.isIpBanned = async () => false;
    ServerState.getCurrentEvent = async () => null;
  }
});

after(async () => {
  await fixture?.close();
  await GLOBAL.close();
});

test('pet XP curve rewards win/loss XP, carries overflow, and caps at level 50', () => {
  assert.equal(getPetFightXpReward(true), PANTHEON_PET_WIN_XP);
  assert.equal(getPetFightXpReward(false), PANTHEON_PET_LOSS_XP);
  assert.equal(getPetXpForNextLevel(1), 2);
  assert.equal(getPetXpForNextLevel(50), 0);

  assert.deepEqual(applyPetXpGain({
    level: 1,
    xp: 0,
  }, 1), {
    level: 1,
    xp: 1,
  });

  // Level 1 -> 2 costs 2 XP, level 2 -> 3 costs 2 XP.
  assert.deepEqual(applyPetXpGain({
    level: 1,
    xp: 0,
  }, 5), {
    level: 3,
    xp: 1,
  });

  assert.deepEqual(applyPetXpGain({
    level: 49,
    xp: getPetXpForNextLevel(49) - 1,
  }, 10), {
    level: PANTHEON_PET_MAX_LEVEL,
    xp: 0,
  });

  assert.deepEqual(applyPetXpGain({
    level: 50,
    xp: 99,
  }, 50), {
    level: 50,
    xp: 0,
  });
});

test('atomic PostgreSQL 5s cooldown blocks concurrent fights and rolls back on failure', {
  skip: !enabled,
}, async () => {
  const owner = await db.user.create({
    data: {
      id: randomUUID(),
      name: 'Cooldown owner',
    },
  });

  const brute = await db.brute.create({
    data: {
      name: `cd${randomUUID().slice(0, 8)}`,
      gender: 'male',
      userId: owner.id,
      hpStat: 40,
      hpValue: 40,
      strengthStat: 5,
      strengthValue: 5,
      agilityStat: 5,
      agilityValue: 5,
      speedStat: 5,
      speedValue: 5,
    },
  });

  const now = new Date('2026-12-24T12:00:00.000Z');

  // 1) A failing transaction rolls back Brute.lastFightAt without penalizing the player.
  await assert.rejects(
    db.$transaction(async (tx) => {
      await claimBruteFightCooldown(tx, brute.id, now);
      throw new Error('simulated persistence error');
    }),
    /simulated persistence error/,
  );

  const afterRollback = await db.brute.findUniqueOrThrow({ where: { id: brute.id } });

  assert.equal(afterRollback.lastFightAt, null);

  // 2) Two concurrent claims inside the same 5s window: exactly one succeeds.
  const claims = await Promise.allSettled([
    db.$transaction((tx) => claimBruteFightCooldown(tx, brute.id, now)),
    db.$transaction((tx) => claimBruteFightCooldown(tx, brute.id, now)),
  ]);

  const fulfilled = claims.filter((c) => c.status === 'fulfilled');
  const rejected = claims.filter((c) => c.status === 'rejected');

  assert.equal(fulfilled.length, 1);
  assert.equal(rejected.length, 1);
  assert.ok(rejected[0].reason instanceof LimitError);
  assert.equal(
    fulfilled[0].value.nextFightAvailableAt,
    new Date(now.getTime() + 5000).toISOString(),
  );

  assert.throws(
    () => assertBruteFightCooldownReady(now, now.getTime() + 4999),
    (error) => error instanceof LimitError,
  );
  assert.doesNotThrow(() => assertBruteFightCooldownReady(now, now.getTime() + 5000));
});

test('PUT /api/pantheon/brute/:name/weapon-belt enforces ownership, dedupe, order, and cap 12', {
  skip: !enabled,
}, async () => {
  const routes = new Map();

  const fakeApp = {
    get: (path, handler) => routes.set(`GET ${path}`, handler),
    post: (path, handler) => routes.set(`POST ${path}`, handler),
    put: (path, handler) => routes.set(`PUT ${path}`, handler),
  };

  initPantheonRoutes(fakeApp, db);
  const putBelt = routes.get('PUT /api/pantheon/brute/:name/weapon-belt');

  assert.ok(putBelt);

  const owner = await db.user.create({
    data: {
      id: randomUUID(),
      name: 'Belt owner',
    },
  });

  const other = await db.user.create({
    data: {
      id: randomUUID(),
      name: 'Other user',
    },
  });

  const ownedWeapons = [
    'knife', 'broadsword', 'sword', 'scimitar', 'axe', 'hatchet', 'flail',
    'lance', 'trident', 'whip', 'baton', 'halbard', 'shuriken', 'piopio',
  ];

  const brute = await db.brute.create({
    data: {
      name: `bt${randomUUID().slice(0, 8)}`,
      gender: 'male',
      userId: owner.id,
      level: 1000,
      isGodState: true,
      isFallenGod: false,
      weapons: ownedWeapons,
    },
  });

  // VP-3: A level 1 brute cannot equip Legendary/Mythic weapons into the belt.
  const lowBrute = await db.brute.create({
    data: {
      name: `lw${randomUUID().slice(0, 8)}`,
      gender: 'male',
      userId: owner.id,
      level: 1,
      weapons: ['axe', 'piopio'],
    },
  });

  const ownerSession = await makeSession(owner.id);
  const lockedRes = makeRes();

  await putBelt(makeReq({
    params: { name: lowBrute.name },
    body: { weaponBelt: ['piopio'] },
    session: ownerSession,
  }), lockedRes);
  assert.equal(lockedRes.statusCode, 400);

  const otherSession = await makeSession(other.id);
  const unownedRes = makeRes();

  await putBelt(makeReq({
    params: { name: brute.name },
    body: { weaponBelt: ['knife'] },
    session: otherSession,
  }), unownedRes);
  assert.equal(unownedRes.statusCode, 404, `Expected 404, got ${unownedRes.statusCode}: ${JSON.stringify(unownedRes.body)}`);

  const saveRes = makeRes();

  await putBelt(makeReq({
    params: { name: brute.name },
    body: {
      weaponBelt: [
        'fryingPan', // Not owned -> stripped
        'shuriken',
        'knife',
        'shuriken', // Duplicate -> stripped
        'piopio',
        'sword',
        'axe',
        'broadsword',
        'scimitar',
        'hatchet',
        'flail',
        'lance',
        'trident',
        'whip',
        'baton',
        'halbard',
      ],
    },
    session: ownerSession,
  }), saveRes);

  assert.equal(saveRes.statusCode, 200);
  assert.equal(saveRes.body.weaponBelt.length, PANTHEON_MAX_BELT_WEAPONS);
  assert.deepEqual(saveRes.body.weaponBelt, [
    'shuriken',
    'knife',
    'piopio',
    'sword',
    'axe',
    'broadsword',
    'scimitar',
    'hatchet',
    'flail',
    'lance',
    'trident',
    'whip',
  ]);

  const persisted = await db.brute.findUniqueOrThrow({ where: { id: brute.id } });

  assert.deepEqual(persisted.weaponBelt, saveRes.body.weaponBelt);
});

test('arena fight returns nextFightAvailableAt and grants passive XP only to active 1v1 pets', {
  skip: !enabled,
}, async () => {
  const owner = await db.user.create({
    data: {
      id: randomUUID(),
      name: 'Arena owner',
    },
  });

  const rivalOwner = await db.user.create({
    data: {
      id: randomUUID(),
      name: 'Rival owner',
    },
  });

  const rival = await db.brute.create({
    data: {
      name: `rv${randomUUID().slice(0, 8)}`,
      gender: 'male',
      userId: rivalOwner.id,
      level: 10,
      hpStat: 40,
      hpValue: 40,
      strengthStat: 4,
      strengthValue: 4,
      agilityStat: 4,
      agilityValue: 4,
      speedStat: 4,
      speedValue: 4,
    },
  });

  const brute = await db.brute.create({
    data: {
      name: `ar${randomUUID().slice(0, 8)}`,
      gender: 'male',
      userId: owner.id,
      level: 10,
      hpStat: 80,
      hpValue: 80,
      strengthStat: 12,
      strengthValue: 12,
      agilityStat: 10,
      agilityValue: 10,
      speedStat: 10,
      speedValue: 10,
      weapons: ['sword', 'knife'],
      weaponBelt: ['knife', 'sword'],
      // 4 pets owned: only the first 3 participate in 1v1 arena fights.
      pets: ['dog1', 'panther', 'bear', 'dog2'],
      fightsLeft: 0, // Must still work because unlimited fights is enabled.
      opponents: {
        connect: [{ id: rival.id }],
      },
      brutePets: {
        create: [
          {
            pet: 'bear',
            level: 50,
            xp: 0,
          },
          {
            pet: 'dog1',
            level: 1,
            xp: 1,
          },
        ],
      },
    },
  });

  const ownerSession = await makeSession(owner.id);
  const res = makeRes();

  await Fights.create(db)(makeReq({
    body: {
      brute1: brute.name,
      brute2: rival.name,
      // Attempted client spoofing must be ignored.
      weaponBelt: ['fryingPan'],
      petLevels: { dog1: 50 },
    },
    session: ownerSession,
  }), res);

  assert.equal(res.statusCode, 200, `Expected 200, got ${res.statusCode}: ${JSON.stringify(res.body)}`);
  assert.ok(res.body.id);
  assert.ok(res.body.nextFightAvailableAt);

  const petRows = await db.brutePet.findMany({
    where: { bruteId: brute.id },
    orderBy: { pet: 'asc' },
  });

  const byPet = new Map(petRows.map((row) => [row.pet, row]));

  // Active 3 pets received XP; 4th pet (dog2) was excluded from 1v1 and has no row.
  assert.ok(byPet.has('dog1'));
  assert.ok(byPet.has('panther'));
  assert.ok(byPet.has('bear'));
  assert.equal(byPet.has('dog2'), false);
  // Bear stays capped at level 50, xp 0.
  assert.equal(byPet.get('bear').level, 50);
  assert.equal(byPet.get('bear').xp, 0);

  const updatedBrute = await db.brute.findUniqueOrThrow({ where: { id: brute.id } });

  assert.ok(updatedBrute.lastFightAt instanceof Date);
  assert.equal(
    res.body.nextFightAvailableAt,
    new Date(updatedBrute.lastFightAt.getTime() + 5000).toISOString(),
  );
});
