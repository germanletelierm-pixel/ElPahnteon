import assert from 'node:assert/strict';
import {
  createHash, randomBytes, randomUUID,
} from 'node:crypto';
import {
  after, before, test,
} from 'node:test';
import {
  calculatePantheonRankedElo,
  evaluateUnlockedPantheonTitles,
  getCalculatedBrute,
  getPantheonRankedDivision,
  PANTHEON_TITLES,
} from '@labrute/core';
import i18next from 'i18next';
import { createSecurityDatabase } from './helpers/securityDatabase.mjs';
import { GLOBAL } from '../lib/context.js';
import { PantheonRanked } from '../lib/pantheon/ranked.js';
import { getFighters } from '../lib/utils/fight/getFighters.js';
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

const makeMinimalBrute = (overrides = {}) => ({
  id: randomUUID(),
  name: `Brute${randomUUID().slice(0, 6)}`,
  nameLower: '',
  deletedAt: null,
  createdAt: new Date(0),
  willBeDeletedAt: null,
  deletionReason: null,
  destinyPath: [],
  previousDestinyPath: [],
  level: 20,
  xp: 0,
  hpStat: 100,
  hpModifier: 1,
  hpValue: 180,
  strengthStat: 20,
  strengthModifier: 1,
  strengthValue: 20,
  agilityStat: 20,
  agilityModifier: 1,
  agilityValue: 20,
  speedStat: 20,
  speedModifier: 1,
  speedValue: 20,
  ranking: 10,
  gender: 'male',
  userId: null,
  body: '00000000000',
  colors: '0'.repeat(96),
  weapons: [],
  weaponBelt: [],
  skills: [],
  pets: [],
  ascensions: 0,
  ascendedWeapons: [],
  ascendedSkills: [],
  ascendedPets: [],
  masterId: null,
  pupilsCount: 0,
  clanId: null,
  registeredForTournament: false,
  nextTournamentDate: null,
  currentTournamentDate: null,
  currentTournamentStepWatched: 0,
  globalTournamentWatchedDate: null,
  globalTournamentRoundWatched: null,
  eventTournamentWatchedDate: null,
  eventTournamentRoundWatched: null,
  lastFight: null,
  lastFightAt: null,
  fightsLeft: 6,
  victories: 0,
  losses: 0,
  rankedRating: 1000,
  rankedWins: 0,
  rankedLosses: 0,
  rankedPeakRating: 1000,
  equippedTitle: null,
  unlockedTitles: [],
  opponentsGeneratedAt: null,
  canRankUpSince: null,
  favorite: false,
  wantToJoinClanId: null,
  tournamentWins: 0,
  eventId: null,
  resets: 0,
  clanRoleId: null,
  activeGod: null,
  supremeSkill: null,
  isGodState: false,
  isFallenGod: false,
  fallenGodRitualWins: 0,
  lastActiveAt: new Date(),
  ...overrides,
});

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

test('ranked divisions span Bronze to God and ELO updates properly', () => {
  assert.equal(getPantheonRankedDivision(1000).id, 'bronze');
  assert.equal(getPantheonRankedDivision(1099).id, 'bronze');
  assert.equal(getPantheonRankedDivision(1100).id, 'silver');
  assert.equal(getPantheonRankedDivision(1300).id, 'gold');
  assert.equal(getPantheonRankedDivision(1550).id, 'platinum');
  assert.equal(getPantheonRankedDivision(1800).id, 'diamond');
  assert.equal(getPantheonRankedDivision(2100).id, 'master');
  assert.equal(getPantheonRankedDivision(2400).id, 'god');

  const won = calculatePantheonRankedElo(1000, 1000, true);
  const lost = calculatePantheonRankedElo(1000, 1000, false);

  assert.ok(won > 1000);
  assert.ok(lost < 1000);
  assert.equal(calculatePantheonRankedElo(100, 2000, false), 100);
});

test('all 12 titles evaluate unlock conditions and boost simulator stats', () => {
  assert.equal(PANTHEON_TITLES.length, 12);

  const unlockedAll = evaluateUnlockedPantheonTitles({
    level: 1000,
    victories: 30,
    rankedPeakRating: 2200,
    petsCount: 2,
    maxPetLevel: 20,
    maxGodLevel: 20,
    hasTitanAttempt: true,
  });

  assert.equal(unlockedAll.length, 12);

  const baseA = getCalculatedBrute(makeMinimalBrute({
    id: '00000000-0000-4000-8000-00000000a001',
    name: 'TitleBase',
    pets: ['dog1'],
  }), {});

  const baseB = getCalculatedBrute(makeMinimalBrute({
    id: '00000000-0000-4000-8000-00000000b001',
    name: 'TitleOpp',
  }), {});

  const withoutTitle = getFighters({
    team1: {
      brutes: [baseA],
      backups: [],
      bosses: [],
    },
    team2: {
      brutes: [baseB],
      backups: [],
      bosses: [],
    },
    modifiers: {},
    pantheon: { enabled: true },
  });

  const withTitle = getFighters({
    team1: {
      brutes: [baseA],
      backups: [],
      bosses: [],
    },
    team2: {
      brutes: [baseB],
      backups: [],
      bosses: [],
    },
    modifiers: {},
    pantheon: {
      enabled: true,
      titlesByBruteId: { [baseA.id]: 'pantheon_demigod' },
    },
  });

  const bruteWithout = withoutTitle.find((f) => f.id === baseA.id);
  const bruteWith = withTitle.find((f) => f.id === baseA.id);
  const petWithout = withoutTitle.find((f) => f.type === 'pet');
  const petWith = withTitle.find((f) => f.type === 'pet');

  assert.ok(bruteWith.maxHp > bruteWithout.maxHp);
  assert.ok(petWith.maxHp > petWithout.maxHp);
});

test('ranked matchmaking, 5s cooldown, ELO persistence, gold ledger, and title lock', {
  skip: !enabled,
}, async () => {
  const userId = randomUUID();
  const oppUserId = randomUUID();

  await db.user.create({
    data: {
      id: userId,
      name: `RankUser_${userId.slice(0, 6)}`,
      lang: 'es',
      gold: 100,
    },
  });
  await db.user.create({
    data: {
      id: oppUserId,
      name: `OppUser_${oppUserId.slice(0, 6)}`,
      lang: 'es',
      gold: 100,
    },
  });

  const attacker = await db.brute.create({
    data: {
      name: `RankA${randomUUID().slice(0, 6)}`,
      userId,
      gender: 'male',
      level: 10,
      hpStat: 400,
      hpValue: 400,
      strengthStat: 40,
      strengthValue: 40,
      agilityStat: 25,
      agilityValue: 25,
      speedStat: 30,
      speedValue: 30,
      victories: 1,
      rankedRating: 1000,
      rankedPeakRating: 1000,
    },
  });

  const defender = await db.brute.create({
    data: {
      name: `RankB${randomUUID().slice(0, 6)}`,
      userId: oppUserId,
      gender: 'male',
      level: 1,
      hpStat: 20,
      hpValue: 20,
      strengthStat: 1,
      strengthValue: 1,
      agilityStat: 1,
      agilityValue: 1,
      speedStat: 1,
      speedValue: 1,
      rankedRating: 1000,
      rankedPeakRating: 1000,
    },
  });

  const session = await makeSession(userId);

  const oppRes = await invoke(
    PantheonRanked.opponents(db),
    makeReq({
      params: { name: attacker.name },
      session,
    }),
  );

  assert.equal(oppRes.statusCode, 200);
  assert.ok(oppRes.body.opponents.some((o) => o.name === defender.name));

  // Reject equipping an unearned title
  const badTitle = await invoke(
    PantheonRanked.setTitle(db),
    makeReq({
      params: { name: attacker.name },
      body: { titleId: 'immortal_1000' },
      session,
    }),
  );

  assert.ok(badTitle.statusCode >= 400);

  // Equip earned title
  const okTitle = await invoke(
    PantheonRanked.setTitle(db),
    makeReq({
      params: { name: attacker.name },
      body: { titleId: 'arena_initiate' },
      session,
    }),
  );

  assert.equal(okTitle.statusCode, 200);
  assert.equal(okTitle.body.equippedTitle, 'arena_initiate');

  // Execute ranked match
  const fightRes = await invoke(
    PantheonRanked.fight(db),
    makeReq({
      params: { name: attacker.name },
      body: { opponentName: defender.name },
      session,
    }),
  );

  assert.equal(fightRes.statusCode, 200);
  assert.equal(fightRes.body.won, true);
  assert.ok(fightRes.body.ratingAfter > 1000);
  assert.ok(fightRes.body.goldReward > 0);

  const ledger = await db.currencyTransaction.findMany({
    where: {
      userId,
      reason: 'RANKED_WIN_REWARD',
    },
  });

  assert.equal(ledger.length, 1);
  assert.equal(ledger[0].amount, fightRes.body.goldReward);

  // Second immediate ranked fight must be blocked by 5s cooldown
  const cooldownRes = await invoke(
    PantheonRanked.fight(db),
    makeReq({
      params: { name: attacker.name },
      body: { opponentName: defender.name },
      session,
    }),
  );

  assert.ok(cooldownRes.statusCode >= 400);
});
