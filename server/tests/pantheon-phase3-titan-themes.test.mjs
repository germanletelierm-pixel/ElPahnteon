import assert from 'node:assert/strict';
import {
  createHash, randomBytes, randomUUID,
} from 'node:crypto';
import {
  after, before, test,
} from 'node:test';
import {
  resolvePantheonWeekendEvent,
} from '@labrute/core';
import i18next from 'i18next';
import { createSecurityDatabase } from './helpers/securityDatabase.mjs';
import { GLOBAL } from '../lib/context.js';
import { PantheonThemes } from '../lib/pantheon/themes.js';
import { PantheonTitan } from '../lib/pantheon/titan.js';
import { ServerState } from '../lib/utils/ServerState.js';

const SESSION_COOKIE = '__Host-labrute-session';
const enabled = Boolean(process.env.OBSERVATION_TEST_DATABASE_URL);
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
  params = {}, body = {}, query = {}, session,
}) => ({
  params,
  body,
  query,
  cookies: session ? { [SESSION_COOKIE]: session.token } : {},
  headers: session ? { cookie: session.cookieHeader } : {},
  security: {
    browserId: session?.browserId ?? '',
    fingerprint: session?.fingerprint ?? '',
    validHeaders: true,
    visitorId: '',
  },
  ip: '127.0.0.1',
  socket: { remoteAddress: '127.0.0.1' },
  get: (name) => (name.toLowerCase() === 'cookie' ? session?.cookieHeader : undefined),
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
  await fixture?.close();
  await GLOBAL.close();
});

test('resolvePantheonWeekendEvent rotates automatically and respects force override', () => {
  // Wednesday -> inactive naturally
  const wednesday = new Date('2026-12-23T12:00:00.000Z');
  const inactive = resolvePantheonWeekendEvent(wednesday, '');

  assert.equal(inactive.active, false);

  // Forced override activates exact event
  const forced = resolvePantheonWeekendEvent(wednesday, 'gold_fever');

  assert.equal(forced.active, true);
  assert.equal(forced.event.id, 'gold_fever');
  assert.equal(forced.event.goldMultiplier, 1.5);

  // Saturday -> active naturally
  const saturday = new Date('2026-12-26T12:00:00.000Z');
  const natural = resolvePantheonWeekendEvent(saturday, '');

  assert.equal(natural.active, true);
});

test('cell themes enforce lock checks and idempotent atomic diamond unlocks', {
  skip: !enabled,
}, async () => {
  const userId = randomUUID();

  await db.user.create({
    data: {
      id: userId,
      name: `ThemeUser_${userId.slice(0, 6)}`,
      lang: 'es',
      diamonds: 200,
    },
  });

  const session = await makeSession(userId);

  // Cannot activate locked theme directly
  const lockedAttempt = await invoke(
    PantheonThemes.setActive(db),
    makeReq({
      body: { themeId: 'zeus_sanctuary' },
      session,
    }),
  );

  assert.equal(lockedAttempt.statusCode, 403);

  // Unlock theme deducts 150 diamonds once
  const unlock1 = await invoke(
    PantheonThemes.unlock(db),
    makeReq({
      body: { themeId: 'zeus_sanctuary' },
      session,
    }),
  );

  assert.equal(unlock1.statusCode, 200);
  assert.equal(unlock1.body.activeCellTheme, 'zeus_sanctuary');
  assert.equal(unlock1.body.diamonds, 50);

  // Idempotent re-unlock never double-charges
  const unlock2 = await invoke(
    PantheonThemes.unlock(db),
    makeReq({
      body: { themeId: 'zeus_sanctuary' },
      session,
    }),
  );

  assert.equal(unlock2.statusCode, 200);
  assert.equal(unlock2.body.diamonds, 50);

  const ledger = await db.currencyTransaction.findMany({
    where: {
      userId,
      reason: 'CELL_THEME_UNLOCK',
    },
  });

  assert.equal(ledger.length, 1);
  assert.equal(ledger[0].amount, -150);

  // Panel skin switcher persists classic_wood <-> olympus_marble and rejects invalid IDs
  const skinMarble = await invoke(
    PantheonThemes.setPanelSkin(db),
    makeReq({
      body: { skinId: 'olympus_marble' },
      session,
    }),
  );

  assert.equal(skinMarble.statusCode, 200);
  assert.equal(skinMarble.body.activePanelSkin, 'olympus_marble');

  const storedAfterMarble = await db.user.findUnique({
    where: { id: userId },
    select: { activePanelSkin: true },
  });

  assert.equal(storedAfterMarble.activePanelSkin, 'olympus_marble');

  const skinInvalid = await invoke(
    PantheonThemes.setPanelSkin(db),
    makeReq({
      body: { skinId: 'invalid_skin' },
      session,
    }),
  );

  assert.equal(skinInvalid.statusCode, 400);

  const skinWood = await invoke(
    PantheonThemes.setPanelSkin(db),
    makeReq({
      body: { skinId: 'classic_wood' },
      session,
    }),
  );

  assert.equal(skinWood.statusCode, 200);
  assert.equal(skinWood.body.activePanelSkin, 'classic_wood');
});

test('weekly titan fight reduces global BigInt HP, unlocks title, caps 3/day, claims atomically', {
  skip: !enabled,
}, async () => {
  const userId = randomUUID();

  await db.user.create({
    data: {
      id: userId,
      name: `TitanUser_${userId.slice(0, 6)}`,
      lang: 'es',
      gold: 0,
      diamonds: 0,
    },
  });

  const brute = await db.brute.create({
    data: {
      name: `TitanHero${randomUUID().slice(0, 6)}`,
      userId,
      gender: 'male',
      level: 80,
      hpStat: 800,
      hpValue: 800,
      strengthStat: 120,
      strengthValue: 120,
      agilityStat: 60,
      agilityValue: 60,
      speedStat: 70,
      speedValue: 70,
    },
  });

  const session = await makeSession(userId);

  // Public unauthenticated GET works with HTTP 200
  const publicState = await invoke(PantheonTitan.get(db), makeReq({}));

  assert.equal(publicState.statusCode, 200);
  assert.equal(typeof publicState.body.titan.maxHp, 'string');
  assert.equal(typeof publicState.body.titan.currentHp, 'string');

  const beforeHp = BigInt(publicState.body.titan.currentHp);

  const fight1 = await invoke(
    PantheonTitan.fight(db),
    makeReq({
      params: { name: brute.name },
      session,
    }),
  );

  assert.equal(fight1.statusCode, 200);
  assert.ok(fight1.body.damageDealt > 0);
  assert.ok(fight1.body.newlyUnlockedTitles.includes('titan_executioner'));

  const afterHp = BigInt(fight1.body.titanState.titan.currentHp);

  assert.equal(afterHp, beforeHp - BigInt(fight1.body.damageDealt));

  // Verify 3/day cap using two seeded attempts today
  const titanId = fight1.body.titanState.titan.id;

  await db.weeklyTitanAttempt.createMany({
    data: [
      {
        titanId,
        bruteId: brute.id,
        damage: 100,
      },
      {
        titanId,
        bruteId: brute.id,
        damage: 200,
      },
    ],
  });

  await db.brute.update({
    where: { id: brute.id },
    data: { lastFightAt: new Date(Date.now() - 10_000) },
  });

  const capped = await invoke(
    PantheonTitan.fight(db),
    makeReq({
      params: { name: brute.name },
      session,
    }),
  );

  assert.ok(capped.statusCode >= 400);

  // Milestone 1 (>=250 total damage) claims once
  const claim1 = await invoke(
    PantheonTitan.claimMilestone(db),
    makeReq({
      body: { milestone: 1 },
      session,
    }),
  );

  assert.equal(claim1.statusCode, 200);
  assert.equal(claim1.body.rewardGold, 100);

  const claimDup = await invoke(
    PantheonTitan.claimMilestone(db),
    makeReq({
      body: { milestone: 1 },
      session,
    }),
  );

  assert.ok(claimDup.statusCode >= 400);

  const ledger = await db.currencyTransaction.findMany({
    where: {
      userId,
      reason: 'WEEKLY_TITAN_MILESTONE',
    },
  });

  assert.equal(ledger.length, 1);
  assert.equal(ledger[0].amount, 100);
});
