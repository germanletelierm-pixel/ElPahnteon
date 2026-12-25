import assert from 'node:assert/strict';
import {
  createHash, randomBytes, randomUUID,
} from 'node:crypto';
import {
  after, before, test,
} from 'node:test';
import {
  getPantheonUtcDateKey,
  pickDailyMissionsForDate,
} from '@labrute/core';
import i18next from 'i18next';
import { createSecurityDatabase } from './helpers/securityDatabase.mjs';
import { GLOBAL } from '../lib/context.js';
import {
  incrementUserDailyMissionProgress,
  PantheonMissions,
} from '../lib/pantheon/missions.js';
import { PantheonWork } from '../lib/pantheon/work.js';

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
  params = {}, body = {}, session,
}) => ({
  params,
  body,
  cookies: { [SESSION_COOKIE]: session.token },
  headers: { cookie: session.cookieHeader },
  security: {
    browserId: session.browserId,
    fingerprint: session.fingerprint,
    validHeaders: true,
    visitorId: '',
  },
  ip: '127.0.0.1',
  socket: { remoteAddress: '127.0.0.1' },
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
  if (enabled) {
    await i18next.init({
      lng: 'es',
      resources: { es: { translation: {} } },
    });
    fixture = await createSecurityDatabase();
    db = fixture.prisma;
  }
});

after(async () => {
  await fixture?.close();
  await GLOBAL.close();
});

test('pickDailyMissionsForDate returns 3 deterministic distinct missions', () => {
  const first = pickDailyMissionsForDate('2026-12-25');
  const second = pickDailyMissionsForDate('2026-12-25');

  assert.equal(first.length, 3);
  assert.deepEqual(first.map((m) => m.key), second.map((m) => m.key));
  assert.equal(new Set(first.map((m) => m.key)).size, 3);
});

test('daily missions and 7-day login streak enforce atomic single claims', {
  skip: !enabled,
}, async () => {
  const userId = randomUUID();

  await db.user.create({
    data: {
      id: userId,
      name: `MissionUser_${userId.slice(0, 6)}`,
      lang: 'es',
      gold: 0,
      diamonds: 0,
    },
  });

  const session = await makeSession(userId);
  const initial = await invoke(PantheonMissions.get(db), makeReq({ session }));

  assert.equal(initial.statusCode, 200);
  assert.equal(initial.body.missions.length, 3);

  const targetMission = initial.body.missions[0];

  // Premature claim must fail
  const earlyClaim = await invoke(
    PantheonMissions.claimMission(db),
    makeReq({
      params: { id: targetMission.id },
      session,
    }),
  );

  assert.ok(earlyClaim.statusCode >= 400);

  // Advance mission to completion via real server helper
  await incrementUserDailyMissionProgress(
    db,
    userId,
    [targetMission.missionKey],
    targetMission.target,
  );

  const claimOk = await invoke(
    PantheonMissions.claimMission(db),
    makeReq({
      params: { id: targetMission.id },
      session,
    }),
  );

  assert.equal(claimOk.statusCode, 200);
  assert.equal(claimOk.body.userGold, targetMission.rewardGold);

  // Double-claim must fail
  const doubleClaim = await invoke(
    PantheonMissions.claimMission(db),
    makeReq({
      params: { id: targetMission.id },
      session,
    }),
  );

  assert.ok(doubleClaim.statusCode >= 400);

  // Day 1 streak claim + double-claim block
  const streakOk = await invoke(PantheonMissions.claimStreak(db), makeReq({ session }));

  assert.equal(streakOk.statusCode, 200);
  assert.equal(streakOk.body.loginStreak, 1);

  const streakDup = await invoke(PantheonMissions.claimStreak(db), makeReq({ session }));

  assert.ok(streakDup.statusCode >= 400);

  // Simulate Day 6 claimed yesterday -> Day 7 grants Gold + Diamonds
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);

  await db.user.update({
    where: { id: userId },
    data: {
      loginStreak: 6,
      lastStreakClaimDate: getPantheonUtcDateKey(yesterday),
    },
  });

  const day7 = await invoke(PantheonMissions.claimStreak(db), makeReq({ session }));

  assert.equal(day7.statusCode, 200);
  assert.equal(day7.body.loginStreak, 7);
  assert.equal(day7.body.rewardDiamonds, 15);

  const ledgerRows = await db.currencyTransaction.findMany({ where: { userId } });

  assert.ok(ledgerRows.some((r) => r.reason === 'DAILY_MISSION_CLAIM'));
  assert.ok(ledgerRows.some((r) => r.reason === 'DAILY_STREAK_CLAIM' && r.currency === 'DIAMONDS'));
});

test('AFK work enforces single active shift, premature claim lock, claim ledger, and cancel', {
  skip: !enabled,
}, async () => {
  const userId = randomUUID();

  await db.user.create({
    data: {
      id: userId,
      name: `WorkUser_${userId.slice(0, 6)}`,
      lang: 'es',
      gold: 0,
    },
  });

  const brute = await db.brute.create({
    data: {
      name: `Worker${randomUUID().slice(0, 6)}`,
      userId,
      gender: 'male',
      level: 20,
      hpStat: 100,
      hpValue: 100,
      strengthStat: 10,
      strengthValue: 10,
      agilityStat: 10,
      agilityValue: 10,
      speedStat: 10,
      speedValue: 10,
    },
  });

  const session = await makeSession(userId);

  const started = await invoke(
    PantheonWork.start(db),
    makeReq({
      params: { name: brute.name },
      body: { jobKey: 'arena_guard' },
      session,
    }),
  );

  assert.equal(started.statusCode, 200);

  // Second concurrent job must fail
  const second = await invoke(
    PantheonWork.start(db),
    makeReq({
      params: { name: brute.name },
      body: { jobKey: 'forge_smith' },
      session,
    }),
  );

  assert.ok(second.statusCode >= 400);

  // Premature claim must fail
  const earlyClaim = await invoke(
    PantheonWork.claim(db),
    makeReq({
      params: { name: brute.name },
      session,
    }),
  );

  assert.ok(earlyClaim.statusCode >= 400);

  // Cancel gives 0 gold
  const cancelRes = await invoke(
    PantheonWork.cancel(db),
    makeReq({
      params: { name: brute.name },
      session,
    }),
  );

  assert.equal(cancelRes.statusCode, 200);

  // Start again and fast-forward endsAt to past
  const restarted = await invoke(
    PantheonWork.start(db),
    makeReq({
      params: { name: brute.name },
      body: { jobKey: 'colosseum_mercenary' },
      session,
    }),
  );

  assert.equal(restarted.statusCode, 200);

  await db.bruteWorkSession.update({
    where: { id: restarted.body.id },
    data: { endsAt: new Date(Date.now() - 5000) },
  });

  const claimed = await invoke(
    PantheonWork.claim(db),
    makeReq({
      params: { name: brute.name },
      session,
    }),
  );

  assert.equal(claimed.statusCode, 200);
  assert.equal(claimed.body.userGold, restarted.body.rewardGold);

  // Double-claim must fail
  const claimedAgain = await invoke(
    PantheonWork.claim(db),
    makeReq({
      params: { name: brute.name },
      session,
    }),
  );

  assert.ok(claimedAgain.statusCode >= 400);

  const ledger = await db.currencyTransaction.findMany({
    where: {
      userId,
      reason: 'AFK_WORK_CLAIM',
    },
  });

  assert.equal(ledger.length, 1);
  assert.equal(ledger[0].amount, restarted.body.rewardGold);
});
