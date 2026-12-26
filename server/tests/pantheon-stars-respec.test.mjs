import assert from 'node:assert/strict';
import {
  createHash, randomBytes, randomUUID,
} from 'node:crypto';
import {
  after, before, test,
} from 'node:test';
import {
  calculatePantheonPetStats,
  getPetStarAscendGoldCost,
  getPetStarMultipliers,
  getXPNeeded,
  PANTHEON_PET_MAX_STARS,
} from '@labrute/core';
import {
  DestinyChoiceType, Gender, GodName, PetName,
} from '@labrute/prisma';
import i18next from 'i18next';
import { createSecurityDatabase } from './helpers/securityDatabase.mjs';
import { GLOBAL } from '../lib/context.js';
import { PantheonGods } from '../lib/pantheon/gods.js';
import { PantheonLevelUp } from '../lib/pantheon/levelUp.js';
import { PantheonPets } from '../lib/pantheon/pets.js';
import { ServerState } from '../lib/utils/ServerState.js';
import { getFighters } from '../lib/utils/fight/getFighters.js';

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
          bruteCannotLevelUp: 'bruteCannotLevelUp',
          notEnoughXP: 'notEnoughXP',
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

test('F4-3: Bear 20★ scaling strongly outperforms 1★ in preview and getFighters', () => {
  const owner = {
    id: 'owner-star-1',
    name: 'StarOwner',
    gender: Gender.male,
    colors: 'col0',
    body: 'p1',
    ranking: 0,
    level: 500,
    pupilsCount: 0,
    hpValue: 5000,
    strengthValue: 400,
    agilityValue: 300,
    speedValue: 250,
    weapons: {},
    skills: {},
    pets: { [PetName.bear]: 1 },
  };

  const bear1 = calculatePantheonPetStats({
    brute: owner,
    petName: PetName.bear,
    tier: 1,
    petLevel: 50,
    petStars: 1,
  });

  const bear20 = calculatePantheonPetStats({
    brute: owner,
    petName: PetName.bear,
    tier: 1,
    petLevel: 50,
    petStars: 20,
  });

  const mult20 = getPetStarMultipliers(PetName.bear, 20);

  assert.equal(PANTHEON_PET_MAX_STARS, 20);
  assert.ok(mult20.hp >= 2.89, '20★ Bear must grant >= 2.9x HP multiplier');
  assert.ok(bear20.hp > bear1.hp * 2.5);
  assert.ok(bear20.attack > bear1.attack * 2.2);

  const fighters1 = getFighters({
    team1: {
      brutes: [owner],
      backups: [],
      bosses: [],
    },
    team2: {
      brutes: [{
        ...owner,
        id: 'opp',
        pets: {},
      }],
      backups: [],
      bosses: [],
    },
    modifiers: {},
    pantheon: {
      enabled: true,
      mode: '1v1',
      petLevelsByBruteId: { [owner.id]: { [PetName.bear]: 50 } },
      petStarsByBruteId: { [owner.id]: { [PetName.bear]: 1 } },
    },
  });

  const fighters20 = getFighters({
    team1: {
      brutes: [owner],
      backups: [],
      bosses: [],
    },
    team2: {
      brutes: [{
        ...owner,
        id: 'opp',
        pets: {},
      }],
      backups: [],
      bosses: [],
    },
    modifiers: {},
    pantheon: {
      enabled: true,
      mode: '1v1',
      petLevelsByBruteId: { [owner.id]: { [PetName.bear]: 50 } },
      petStarsByBruteId: { [owner.id]: { [PetName.bear]: 20 } },
    },
  });

  const fBear1 = fighters1.find((f) => f.type === 'pet');
  const fBear20 = fighters20.find((f) => f.type === 'pet');

  assert.ok(fBear1 && fBear20);
  assert.ok(fBear20.maxHp > fBear1.maxHp * 2.5);
});

test('F4-3 & F4-2 DB: pet star ascension avoids duplicate pets/hpMalus & respec supports free/paid ledger', {
  skip: !enabled,
}, async () => {
  const userId = randomUUID();
  const bruteId = randomUUID();
  const bruteName = `StarRespec${randomUUID().slice(0, 6)}`;

  await db.user.create({
    data: {
      id: userId,
      name: `U${userId.slice(0, 6)}`,
      gold: 5000,
      diamonds: 100,
      termsAccepted: true,
    },
  });

  const xpNeeded = getXPNeeded(61);

  await db.brute.create({
    data: {
      id: bruteId,
      name: bruteName,
      userId,
      gender: Gender.male,
      body: 'p1',
      colors: 'col0',
      level: 60,
      xp: xpNeeded,
      hpStat: 500,
      hpModifier: 0.7,
      hpValue: 400,
      strengthStat: 50,
      strengthValue: 50,
      agilityStat: 40,
      agilityValue: 40,
      speedStat: 35,
      speedValue: 35,
      pets: [PetName.bear],
      activeGod: GodName.zeus,
      equippedAura: GodName.zeus,
    },
  });

  await db.brutePet.create({
    data: {
      bruteId,
      pet: PetName.bear,
      level: 50,
      xp: 0,
      stars: 1,
    },
  });

  await db.bruteGodProgress.create({
    data: {
      bruteId,
      god: GodName.zeus,
      level: 20,
      unlockedNodeIds: [],
      order: 1,
      completedAt: new Date(),
    },
  });

  const optionId = randomUUID();

  await db.levelUpOffer.create({
    data: {
      bruteId,
      targetLevel: 61,
      resets: 0,
      options: [
        {
          id: optionId,
          type: DestinyChoiceType.pet,
          pet: PetName.bear,
          petAscension: true,
          nextStars: 2,
          maxStars: 20,
        },
        {
          id: randomUUID(),
          type: DestinyChoiceType.stats,
          stat1: 'hp',
          stat1Value: 12,
        },
        {
          id: randomUUID(),
          type: DestinyChoiceType.stats,
          stat1: 'strength',
          stat1Value: 2,
        },
      ],
    },
  });

  const session = await makeSession(userId);

  const chooseRes = await callHandler(
    PantheonLevelUp.choose(db),
    makeReq({
      params: { name: bruteName },
      body: { optionId },
      session,
    }),
  );

  assert.equal(chooseRes.statusCode, 200);
  assert.deepEqual(chooseRes.body.brute.pets, [PetName.bear], 'Must NOT duplicate brute.pets');
  assert.equal(chooseRes.body.brute.hpModifier, 0.7, 'Must NOT re-apply hpMalus');

  const petRow = await db.brutePet.findUnique({
    where: {
      bruteId_pet: {
        bruteId,
        pet: PetName.bear,
      },
    },
  });

  assert.equal(petRow.stars, 2);

  // F4.1-5: Direct star ascension with Gold debits exact cost and records PET_STAR_ASCEND.
  const ascendCost = getPetStarAscendGoldCost(2);

  const directAscend = await callHandler(
    PantheonPets.ascend(db),
    makeReq({
      params: {
        name: bruteName,
        pet: PetName.bear,
      },
      session,
    }),
  );

  assert.equal(directAscend.statusCode, 200);
  assert.equal(directAscend.body.stars, 3);
  assert.equal(directAscend.body.goldCost, ascendCost);
  assert.equal(directAscend.body.userGold, 5000 - ascendCost);

  const petTx = await db.currencyTransaction.findFirst({
    where: {
      userId,
      reason: 'PET_STAR_ASCEND',
    },
  });

  assert.ok(petTx);
  assert.equal(petTx.amount, -ascendCost);

  // Cap check at 20★.
  await db.brutePet.update({
    where: {
      bruteId_pet: {
        bruteId,
        pet: PetName.bear,
      },
    },
    data: { stars: PANTHEON_PET_MAX_STARS },
  });

  const capRes = await callHandler(
    PantheonPets.ascend(db),
    makeReq({
      params: {
        name: bruteName,
        pet: PetName.bear,
      },
      session,
    }),
  );

  assert.equal(capRes.statusCode, 409);

  // Free respec (default non-prod).
  const prevOverride = process.env.PANTHEON_RESPEC_GOLD_COST;

  delete process.env.PANTHEON_RESPEC_GOLD_COST;

  try {
    const freeRes = await callHandler(
      PantheonGods.reset(db),
      makeReq({
        params: { name: bruteName },
        session,
      }),
    );

    assert.equal(freeRes.statusCode, 200);
    assert.equal(freeRes.body.activeGod, null);
    assert.equal(freeRes.body.equippedAura, null);
    assert.equal(freeRes.body.totalNodesCompleted, 0);

    const remainingProgress = await db.bruteGodProgress.count({ where: { bruteId } });

    assert.equal(remainingProgress, 0);

    // Paid respec writes immutable CurrencyTransaction ledger entry.
    process.env.PANTHEON_RESPEC_GOLD_COST = '2500';
    await db.bruteGodProgress.create({
      data: {
        bruteId,
        god: GodName.ares,
        level: 5,
        unlockedNodeIds: [],
        order: 1,
      },
    });

    const paidRes = await callHandler(
      PantheonGods.reset(db),
      makeReq({
        params: { name: bruteName },
        session,
      }),
    );

    assert.equal(paidRes.statusCode, 200);
    assert.equal(paidRes.body.gold, 5000 - ascendCost - 2500);

    const txEntry = await db.currencyTransaction.findFirst({
      where: {
        userId,
        reason: 'PANTHEON_GODS_RESPEC',
      },
    });

    assert.ok(txEntry);
    assert.equal(txEntry.amount, -2500);
    assert.equal(txEntry.balanceAfter, 5000 - ascendCost - 2500);
  } finally {
    if (prevOverride === undefined) {
      delete process.env.PANTHEON_RESPEC_GOLD_COST;
    } else {
      process.env.PANTHEON_RESPEC_GOLD_COST = prevOverride;
    }
  }
});
