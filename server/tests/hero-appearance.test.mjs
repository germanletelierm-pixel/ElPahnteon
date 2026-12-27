import assert from 'node:assert/strict';
import {
  createHash, randomBytes, randomUUID,
} from 'node:crypto';
import {
  after, before, test,
} from 'node:test';
import {
  DEFAULT_FEMALE_HERO_APPEARANCE,
  DEFAULT_MALE_HERO_APPEARANCE,
  deriveDefaultHeroAppearance,
  HERO_BEARD_STYLES,
  HERO_BODY_BUILDS,
  HERO_BODY_TATTOOS,
  HERO_CHEST_STARTERS,
  HERO_EYE_COLORS,
  HERO_EYE_SHAPES,
  HERO_EYEBROW_STYLES,
  HERO_FACE_SHAPES,
  HERO_FACIAL_SCARS,
  HERO_FOOTWEAR_STYLES,
  HERO_GENDERS,
  HERO_HAIR_ACCESSORIES,
  HERO_HAIR_COLORS,
  HERO_HAIR_STYLES,
  HERO_MOUTH_STYLES,
  HERO_NOSE_SHAPES,
  HERO_OUTFIT_COLORS,
  HERO_SKIRT_STARTERS,
  HERO_SKIN_TONES,
  HERO_TATTOO_COLORS,
  HERO_WRIST_WRAP_STYLES,
  randomizeHeroAppearance,
  resolveBruteHeroAppearance,
  validateHeroAppearance,
} from '@labrute/core';
import {
  EquipmentSlot, Gender, ItemRarity,
} from '@labrute/prisma';
import i18next from 'i18next';
import { GLOBAL } from '../lib/context.js';
import { PantheonAppearance } from '../lib/pantheon/appearance.js';
import { toCombatGodProfile } from '../lib/pantheon/gods.js';
import { getOpponents } from '../lib/utils/brute/getOpponents.js';
import { getFighters } from '../lib/utils/fight/getFighters.js';
import { createSecurityDatabase } from './helpers/securityDatabase.mjs';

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

const assertValidAppearance = (a) => {
  assert.ok(HERO_GENDERS.includes(a.gender));
  assert.ok(HERO_BODY_BUILDS.includes(a.bodyBuild));
  assert.ok(HERO_SKIN_TONES.includes(a.skinTone));
  assert.ok(HERO_BODY_TATTOOS.includes(a.bodyTattoo));
  assert.ok(HERO_TATTOO_COLORS.includes(a.tattooColor));
  assert.ok(HERO_FACE_SHAPES.includes(a.faceShape));
  assert.ok(HERO_EYE_SHAPES.includes(a.eyeShape));
  assert.ok(HERO_EYE_COLORS.includes(a.eyeColor));
  assert.ok(HERO_EYEBROW_STYLES.includes(a.eyebrowStyle));
  assert.ok(HERO_NOSE_SHAPES.includes(a.noseShape));
  assert.ok(HERO_MOUTH_STYLES.includes(a.mouthStyle));
  assert.ok(HERO_FACIAL_SCARS.includes(a.facialScar));
  assert.ok(HERO_BEARD_STYLES.includes(a.beardStyle));
  assert.ok(HERO_HAIR_STYLES.includes(a.hairStyle));
  assert.ok(HERO_HAIR_COLORS.includes(a.hairColor));
  assert.ok(HERO_HAIR_ACCESSORIES.includes(a.hairAccessory));
  assert.ok(HERO_CHEST_STARTERS.includes(a.chestStarter));
  assert.ok(HERO_OUTFIT_COLORS.includes(a.chestColor));
  assert.ok(HERO_SKIRT_STARTERS.includes(a.skirtStarter));
  assert.ok(HERO_OUTFIT_COLORS.includes(a.skirtColor));
  assert.ok(HERO_FOOTWEAR_STYLES.includes(a.footwearStyle));
  assert.ok(HERO_WRIST_WRAP_STYLES.includes(a.wristWrapStyle));
  assert.equal(typeof a.showHelmet, 'boolean');
};

before(async () => {
  await i18next.init({
    lng: 'es',
    resources: {
      es: {
        translation: {
          invalidParameters: 'invalidParameters',
          bruteNotFound: 'bruteNotFound',
          unauthorized: 'unauthorized',
        },
      },
    },
  });

  if (!enabled) {
    return;
  }

  fixture = await createSecurityDatabase();
  db = fixture.prisma;
});

after(async () => {
  await fixture?.close();
  await GLOBAL.close();
});

test('validateHeroAppearance preserves all 22 valid attributes and sanitizes junk', () => {
  const full = {
    gender: 'male',
    bodyBuild: 'colossus',
    skinTone: 'mahogany',
    bodyTattoo: 'arm_olympus_runes',
    tattooColor: 'gold',
    faceShape: 'angular',
    eyeShape: 'fierce',
    eyeColor: 'solar_gold',
    eyebrowStyle: 'notched_scar',
    noseShape: 'aquiline',
    mouthStyle: 'battle_grin',
    facialScar: 'war_paint_mask',
    beardStyle: 'spartan_braided',
    hairStyle: 'spiky_mohawk',
    hairColor: 'obsidian',
    hairAccessory: 'bronze_laurel',
    chestStarter: 'gladiator_strap',
    chestColor: 'crimson',
    skirtStarter: 'spartan_kilt',
    skirtColor: 'aegean_blue',
    footwearStyle: 'leather_greaves',
    wristWrapStyle: 'riveted_cuffs',
    showHelmet: false,
  };

  assert.deepEqual(validateHeroAppearance(full), full);

  const sanitized = validateHeroAppearance({
    gender: 'invalid',
    skinTone: 'neon_green',
    hairStyle: 42,
    showHelmet: 'yes',
  }, 'female');

  assert.deepEqual(sanitized, DEFAULT_FEMALE_HERO_APPEARANCE);

  const maleDefault = validateHeroAppearance(null, 'male');

  assert.deepEqual(maleDefault, DEFAULT_MALE_HERO_APPEARANCE);
});

test('randomizeHeroAppearance produces valid outfits and keeps female beardless', () => {
  for (let i = 0; i < 40; i += 1) {
    const male = randomizeHeroAppearance('male');
    const female = randomizeHeroAppearance('female');

    assertValidAppearance(male);
    assertValidAppearance(female);
    assert.equal(male.gender, 'male');
    assert.equal(female.gender, 'female');
    assert.equal(female.beardStyle, 'none');
  }
});

test('deriveDefaultHeroAppearance is deterministic and unique per seed', () => {
  const zeusA = deriveDefaultHeroAppearance('ZeusDios1000', 'male');
  const zeusB = deriveDefaultHeroAppearance('zeusdios1000', 'male');
  const ares = deriveDefaultHeroAppearance('AresFuria1000', 'male');
  const germix = deriveDefaultHeroAppearance('GermixDios1000', 'male');

  assertValidAppearance(zeusA);
  assertValidAppearance(ares);
  assertValidAppearance(germix);
  assert.deepEqual(zeusA, zeusB);
  assert.notDeepEqual(zeusA, ares);
  assert.notDeepEqual(zeusA, germix);

  const resolved = resolveBruteHeroAppearance({
    id: 'legacy-1',
    name: 'ZeusDios1000',
    gender: 'male',
    heroAppearance: null,
  });

  assert.deepEqual(resolved, zeusA);
});

test('getFighters attaches pantheonHero only when pantheon.enabled is true', () => {
  const makeBrute = (id, name) => ({
    id,
    name,
    nameLower: name.toLowerCase(),
    deletedAt: null,
    createdAt: new Date(0),
    willBeDeletedAt: null,
    deletionReason: null,
    destinyPath: [],
    previousDestinyPath: [],
    level: 10,
    xp: 0,
    hpStat: 10,
    hpModifier: 1,
    hpValue: 80,
    strengthStat: 5,
    strengthModifier: 1,
    strengthValue: 5,
    agilityStat: 5,
    agilityModifier: 1,
    agilityValue: 5,
    speedStat: 5,
    speedModifier: 1,
    speedValue: 5,
    ranking: 11,
    gender: Gender.male,
    userId: null,
    body: '00000000000',
    colors: '0'.repeat(96),
    heroAppearance: null,
    weapons: {},
    weaponBelt: [],
    skills: {},
    pets: {},
    equipmentItems: [
      {
        equipped: true,
        slot: EquipmentSlot.helmet,
        templateKey: 'olympian_helm',
        rarity: ItemRarity.legendary,
        forgeLevel: 0,
      },
    ],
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
    equippedAura: null,
    supremeSkill: null,
    isGodState: false,
    isFallenGod: false,
    fallenGodRitualWins: 0,
    lastActiveAt: new Date(0),
  });

  const legacyFighters = getFighters({
    team1: {
      brutes: [makeBrute('b1', 'LegacyOne')],
      backups: [],
      bosses: [],
    },
    team2: {
      brutes: [makeBrute('b2', 'LegacyTwo')],
      backups: [],
      bosses: [],
    },
    modifiers: {},
  });

  assert.equal(legacyFighters[0].pantheonHero, undefined);
  assert.equal(legacyFighters[1].pantheonHero, undefined);

  const pantheonFighters = getFighters({
    team1: {
      brutes: [makeBrute('b1', 'PantheonOne')],
      backups: [],
      bosses: [],
    },
    team2: {
      brutes: [makeBrute('b2', 'PantheonTwo')],
      backups: [],
      bosses: [],
    },
    modifiers: {},
    pantheon: { enabled: true },
  });

  assert.ok(pantheonFighters[0].pantheonHero?.appearance);
  assert.equal(
    pantheonFighters[0].pantheonHero?.equippedVisuals?.helmet?.templateKey,
    'olympian_helm',
  );
});

test('toCombatGodProfile + getFighters preserves all 4 equipped gear visuals', () => {
  const makeBrute = (id, name, equipmentItems) => ({
    id,
    name,
    nameLower: name.toLowerCase(),
    deletedAt: null,
    createdAt: new Date(0),
    willBeDeletedAt: null,
    deletionReason: null,
    destinyPath: [],
    previousDestinyPath: [],
    level: 50,
    xp: 0,
    hpStat: 10,
    hpModifier: 1,
    hpValue: 120,
    strengthStat: 5,
    strengthModifier: 1,
    strengthValue: 5,
    agilityStat: 5,
    agilityModifier: 1,
    agilityValue: 5,
    speedStat: 5,
    speedModifier: 1,
    speedValue: 5,
    ranking: 11,
    gender: Gender.male,
    userId: null,
    body: '00000000000',
    colors: '0'.repeat(96),
    heroAppearance: null,
    weapons: {},
    weaponBelt: [],
    skills: {},
    pets: {},
    equipmentItems,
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
    equippedAura: null,
    supremeSkill: null,
    isGodState: false,
    isFallenGod: false,
    fallenGodRitualWins: 0,
    lastActiveAt: new Date(0),
  });

  const gearRows = [
    {
      slot: EquipmentSlot.helmet,
      templateKey: 'olympus_helmet',
      rarity: ItemRarity.legendary,
      forgeLevel: 4,
      equipped: true,
      bonusStats: {},
    },
    {
      slot: EquipmentSlot.armor,
      templateKey: 'olympus_cuirass',
      rarity: ItemRarity.mythic,
      forgeLevel: 2,
      equipped: true,
      bonusStats: {},
    },
    {
      slot: EquipmentSlot.amulet,
      templateKey: 'zeus_pendant',
      rarity: ItemRarity.epic,
      forgeLevel: 1,
      equipped: true,
      bonusStats: {},
    },
    {
      slot: EquipmentSlot.ring,
      templateKey: 'ares_signet',
      rarity: ItemRarity.rare,
      forgeLevel: 0,
      equipped: true,
      bonusStats: {},
    },
  ];

  const brute1 = makeBrute('g1', 'GearHeroOne', []);
  const brute2 = makeBrute('g2', 'GearHeroTwo', []);

  const profile1 = toCombatGodProfile({
    activeGod: null,
    equippedAura: null,
    supremeSkill: null,
    isGodState: false,
    isFallenGod: false,
    godProgress: [],
    equipmentItems: gearRows,
  });

  const fighters = getFighters({
    team1: {
      brutes: [brute1],
      backups: [],
      bosses: [],
    },
    team2: {
      brutes: [brute2],
      backups: [],
      bosses: [],
    },
    modifiers: {},
    pantheon: {
      enabled: true,
      godsByBruteId: {
        g1: profile1,
      },
    },
  });

  const visuals = fighters[0].pantheonHero?.equippedVisuals;

  assert.equal(visuals?.helmet?.templateKey, 'olympus_helmet');
  assert.equal(visuals?.helmet?.rarity, ItemRarity.legendary);
  assert.equal(visuals?.armor?.templateKey, 'olympus_cuirass');
  assert.equal(visuals?.armor?.rarity, ItemRarity.mythic);
  assert.equal(visuals?.amulet?.templateKey, 'zeus_pendant');
  assert.equal(visuals?.amulet?.rarity, ItemRarity.epic);
  assert.equal(visuals?.ring?.templateKey, 'ares_signet');
  assert.equal(visuals?.ring?.rarity, ItemRarity.rare);
});

test('PUT /api/pantheon/brute/:name/appearance enforces ownership and persists data', {
  skip: !enabled,
}, async () => {
  const ownerId = randomUUID();
  const intruderId = randomUUID();
  const heroName = `Hero${randomBytes(3).toString('hex')}`;
  const rivalName = `Rival${randomBytes(3).toString('hex')}`;

  await db.user.createMany({
    data: [
      {
        id: ownerId,
        name: `owner-${ownerId.slice(0, 6)}`,
      },
      {
        id: intruderId,
        name: `intruder-${intruderId.slice(0, 6)}`,
      },
    ],
  });

  const createdHero = await db.brute.create({
    data: {
      name: heroName,
      userId: ownerId,
      gender: Gender.male,
      level: 10,
      hpStat: 10,
      hpModifier: 1,
      hpValue: 80,
      strengthStat: 5,
      strengthModifier: 1,
      strengthValue: 5,
      agilityStat: 5,
      agilityModifier: 1,
      agilityValue: 5,
      speedStat: 5,
      speedModifier: 1,
      speedValue: 5,
      body: '00000000000',
      colors: '0'.repeat(96),
    },
  });

  const rival = await db.brute.create({
    data: {
      name: rivalName,
      userId: intruderId,
      gender: Gender.female,
      level: 10,
      hpStat: 10,
      hpModifier: 1,
      hpValue: 80,
      strengthStat: 5,
      strengthModifier: 1,
      strengthValue: 5,
      agilityStat: 5,
      agilityModifier: 1,
      agilityValue: 5,
      speedStat: 5,
      speedModifier: 1,
      speedValue: 5,
      body: '00000000000',
      colors: '0'.repeat(96),
      heroAppearance: DEFAULT_FEMALE_HERO_APPEARANCE,
    },
  });

  await db.bruteEquipmentItem.create({
    data: {
      bruteId: rival.id,
      slot: EquipmentSlot.armor,
      templateKey: 'olympian_cuirass',
      rarity: ItemRarity.legendary,
      equipped: true,
    },
  });

  const ownerSession = await makeSession(ownerId);
  const intruderSession = await makeSession(intruderId);
  const handler = PantheonAppearance.update(db);

  // Unauthenticated request rejected.
  const unauthRes = await callHandler(handler, makeReq({
    params: { name: heroName },
    body: { showHelmet: false },
  }));

  assert.equal(unauthRes.statusCode, 403);

  // Non-owner request rejected.
  const intruderRes = await callHandler(handler, makeReq({
    params: { name: heroName },
    body: { showHelmet: false },
    session: intruderSession,
  }));

  assert.equal(intruderRes.statusCode, 404);

  // Owner updates full appearance & toggles gender.
  const updatedPayload = {
    ...DEFAULT_FEMALE_HERO_APPEARANCE,
    hairStyle: 'grecian_crown_braid',
    hairColor: 'golden_blonde',
    skinTone: 'warm_bronze',
    showHelmet: false,
  };

  const updateRes = await callHandler(handler, makeReq({
    params: { name: heroName },
    body: { appearance: updatedPayload },
    session: ownerSession,
  }));

  assert.equal(updateRes.statusCode, 200);
  assert.equal(updateRes.body.gender, Gender.female);
  assert.equal(updateRes.body.heroAppearance.hairStyle, 'grecian_crown_braid');
  assert.equal(updateRes.body.heroAppearance.showHelmet, false);

  // Owner toggles showHelmet back to true without erasing other fields.
  const toggleRes = await callHandler(handler, makeReq({
    params: { name: heroName },
    body: { showHelmet: true },
    session: ownerSession,
  }));

  assert.equal(toggleRes.statusCode, 200);
  assert.equal(toggleRes.body.heroAppearance.showHelmet, true);
  assert.equal(toggleRes.body.heroAppearance.hairStyle, 'grecian_crown_braid');

  // Verify persisted on Brute row.
  const reloaded = await db.brute.findUnique({ where: { id: createdHero.id } });

  assert.equal(reloaded?.gender, Gender.female);
  assert.equal(reloaded?.heroAppearance?.hairColor, 'golden_blonde');

  // Verify getOpponents SQL exposes heroAppearance and equipped equipmentItems.
  const opponents = await getOpponents(db, {
    name: heroName,
    level: 10,
  });

  const foundRival = opponents.find((o) => o.id === rival.id);

  assert.ok(foundRival, 'Expected rival in getOpponents');
  assert.equal(foundRival.heroAppearance?.hairStyle, DEFAULT_FEMALE_HERO_APPEARANCE.hairStyle);
  assert.equal(foundRival.equipmentItems?.[0]?.templateKey, 'olympian_cuirass');
});
