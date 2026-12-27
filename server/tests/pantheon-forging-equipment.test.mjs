import assert from 'node:assert/strict';
import {
  createHash, randomBytes, randomUUID,
} from 'node:crypto';
import {
  after, before, test,
} from 'node:test';
import {
  canBruteEquipRarity,
  getCalculatedBrute,
  getScaledWeaponBaseDamage,
  getWeaponRarityPassiveBonuses,
  PANTHEON_ITEM_RARITIES,
  scalePantheonWeaponStatModifier,
  weapons,
} from '@labrute/core';
import {
  EquipmentSlot, Gender, ItemRarity, WeaponName,
} from '@labrute/prisma';
import i18next from 'i18next';
import { createSecurityDatabase } from './helpers/securityDatabase.mjs';
import { GLOBAL } from '../lib/context.js';
import { PantheonEquipment } from '../lib/pantheon/equipment.js';
import { PantheonForging } from '../lib/pantheon/forging.js';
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
          missingParameters: 'missingParameters',
          bruteNotFound: 'bruteNotFound',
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

test('F4-6: 5 official rarities & +1..+10 forging scale weapon damage strictly under pantheonEnabled', () => {
  assert.equal(PANTHEON_ITEM_RARITIES.normal.color, '#22C55E');
  assert.equal(PANTHEON_ITEM_RARITIES.rare.color, '#3B82F6');
  assert.equal(PANTHEON_ITEM_RARITIES.epic.color, '#A855F7');
  assert.equal(PANTHEON_ITEM_RARITIES.legendary.color, '#EAB308');
  assert.equal(PANTHEON_ITEM_RARITIES.mythic.color, '#EF4444');

  assert.equal(getScaledWeaponBaseDamage(100, 'normal', 0), 100);
  assert.equal(getScaledWeaponBaseDamage(100, 'rare', 0), 108);
  assert.equal(getScaledWeaponBaseDamage(100, 'epic', 0), 116);
  assert.equal(getScaledWeaponBaseDamage(100, 'legendary', 0), 126);
  assert.equal(getScaledWeaponBaseDamage(100, 'mythic', 0), 138);
  assert.equal(getScaledWeaponBaseDamage(100, 'mythic', 10), Math.round(100 * 1.38 * 1.30));

  const origRandom = Math.random;

  Math.random = () => 0.5;

  try {
    const baseFighter = (items) => ({
      id: 'f1',
      index: 1,
      team: 'L',
      name: 'F1',
      rank: 0,
      level: 50,
      type: 'brute',
      maxHp: 500,
      hp: 500,
      strength: 50,
      agility: 30,
      speed: 30,
      criticalChance: 0,
      criticalDamage: 2,
      regeneration: 0,
      initiative: 0,
      hitSpeed: 0,
      tempo: 0.2,
      baseDamage: 10,
      counter: 0,
      combo: 0,
      deflect: 0,
      reversal: 0,
      block: 0,
      accuracy: 0,
      armor: 0,
      disarm: 0,
      weaponGrip: 0,
      sabotage: 0,
      evasion: 0,
      reach: 0,
      determination: 0,
      resistant: 0,
      ironHead: 0,
      size: 1,
      bodybuilder: false,
      survival: false,
      balletShoes: false,
      retryAttack: false,
      fastMetabolism: null,
      skills: {},
      weapons: {},
      reloadableSkills: {},
      reloadableWeapons: {},
      shield: false,
      activeSkills: [],
      activeWeapon: {
        ...weapons.sword,
        tier: 1,
      },
      keepWeaponChance: 0,
      poisonedBy: null,
      trapped: false,
      hitBy: {},
      pantheonWeaponItems: items,
    });

    const opp = baseFighter(undefined);

    const attackerNormal = baseFighter({
      sword: {
        rarity: 'normal',
        forgeLevel: 0,
      },
    });

    const attackerMythic10 = baseFighter({
      sword: {
        rarity: 'mythic',
        forgeLevel: 10,
      },
    });

    // Legacy mode (pantheonEnabled = false) MUST ignore rarity/forge completely.
    const legacyNormal = getDamage(false, attackerNormal, opp, undefined, false).damage;
    const legacyMythic = getDamage(false, attackerMythic10, opp, undefined, false).damage;

    assert.equal(legacyMythic, legacyNormal);

    // Pantheon mode MUST boost damage.
    const panNormal = getDamage(false, attackerNormal, opp, undefined, true).damage;
    const panMythic = getDamage(false, attackerMythic10, opp, undefined, true).damage;

    assert.ok(panMythic > panNormal * 1.5);
  } finally {
    Math.random = origRandom;
  }
});

test('F4-6 & F4-7 DB: forge +1..+10 ledger/protection and 3-slot equipment stats', {
  skip: !enabled,
}, async () => {
  const userId = randomUUID();
  const bruteId = randomUUID();
  const bruteName = `ForgeEq${randomUUID().slice(0, 6)}`;

  await db.user.create({
    data: {
      id: userId,
      name: `U${userId.slice(0, 6)}`,
      gold: 5000,
      diamonds: 100,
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
      level: 100,
      hpStat: 1000,
      hpModifier: 1,
      hpValue: 1000,
      strengthStat: 100,
      strengthValue: 100,
      agilityStat: 80,
      agilityValue: 80,
      speedStat: 70,
      speedValue: 70,
      weapons: [WeaponName.sword],
    },
  });

  await db.bruteWeaponItem.create({
    data: {
      bruteId,
      weapon: WeaponName.sword,
      rarity: ItemRarity.epic,
      forgeLevel: 0,
    },
  });

  const session = await makeSession(userId);

  // +0 -> +1 is guaranteed 100% success, costs 50 Gold.
  const f1 = await callHandler(
    PantheonForging.forge(db),
    makeReq({
      params: {
        name: bruteName,
        weapon: WeaponName.sword,
      },
      body: { protectWithDiamonds: false },
      session,
    }),
  );

  assert.equal(f1.statusCode, 200);
  assert.equal(f1.body.succeeded, true);
  assert.equal(f1.body.item.forgeLevel, 1);
  assert.equal(f1.body.gold, 4950);

  // Force failure on +5 -> +6 without protection -> downgrades to +4.
  await db.bruteWeaponItem.update({
    where: {
      bruteId_weapon: {
        bruteId,
        weapon: WeaponName.sword,
      },
    },
    data: { forgeLevel: 5 },
  });

  const origRandom = Math.random;

  Math.random = () => 0.99;

  try {
    const failUnprotected = await callHandler(
      PantheonForging.forge(db),
      makeReq({
        params: {
          name: bruteName,
          weapon: WeaponName.sword,
        },
        body: { protectWithDiamonds: false },
        session,
      }),
    );

    assert.equal(failUnprotected.statusCode, 200);
    assert.equal(failUnprotected.body.succeeded, false);
    assert.equal(failUnprotected.body.downgraded, true);
    assert.equal(failUnprotected.body.item.forgeLevel, 4);

    // Force failure on +5 -> +6 WITH Diamond protection -> stays at +5, deducts 15 Diamonds.
    await db.bruteWeaponItem.update({
      where: {
        bruteId_weapon: {
          bruteId,
          weapon: WeaponName.sword,
        },
      },
      data: { forgeLevel: 5 },
    });

    const failProtected = await callHandler(
      PantheonForging.forge(db),
      makeReq({
        params: {
          name: bruteName,
          weapon: WeaponName.sword,
        },
        body: { protectWithDiamonds: true },
        session,
      }),
    );

    assert.equal(failProtected.statusCode, 200);
    assert.equal(failProtected.body.succeeded, false);
    assert.equal(failProtected.body.downgraded, false);
    assert.equal(failProtected.body.protected, true);
    assert.equal(failProtected.body.item.forgeLevel, 5);
    assert.equal(failProtected.body.diamonds, 85);
  } finally {
    Math.random = origRandom;
  }

  // Equipment: create 2 armors and confirm equipping second unequips first.
  const armorA = await db.bruteEquipmentItem.create({
    data: {
      bruteId,
      slot: EquipmentSlot.armor,
      templateKey: 'iron_cuirass',
      rarity: ItemRarity.rare,
      equipped: true,
    },
  });

  const armorB = await db.bruteEquipmentItem.create({
    data: {
      bruteId,
      slot: EquipmentSlot.armor,
      templateKey: 'olympian_cuirass',
      rarity: ItemRarity.legendary,
      equipped: false,
    },
  });

  // VP-3: Lv. 100 brute can hold Legendary gear in inventory, but cannot equip it yet (HTTP 400).
  const lockedEqRes = await callHandler(
    PantheonEquipment.equipSlot(db),
    makeReq({
      params: {
        name: bruteName,
        slot: EquipmentSlot.armor,
      },
      body: { itemId: armorB.id },
      session,
    }),
  );

  assert.equal(lockedEqRes.statusCode, 400);

  // Advance brute to Lv. 500 so Legendary equipment unlocks cleanly.
  await db.brute.update({
    where: { id: bruteId },
    data: { level: 500 },
  });

  const eqRes = await callHandler(
    PantheonEquipment.equipSlot(db),
    makeReq({
      params: {
        name: bruteName,
        slot: EquipmentSlot.armor,
      },
      body: { itemId: armorB.id },
      session,
    }),
  );

  assert.equal(eqRes.statusCode, 200);

  const dbArmors = await db.bruteEquipmentItem.findMany({
    where: {
      bruteId,
      slot: EquipmentSlot.armor,
    },
  });

  assert.equal(dbArmors.find((a) => a.id === armorA.id).equipped, false);
  assert.equal(dbArmors.find((a) => a.id === armorB.id).equipped, true);

  // VP-4: also equip Helmet (olympian_helm), Amulet (gaia_amulet), and Ring (athena_band)
  // so all 4 slots stack identically in Cell & combat.
  const helm = await db.bruteEquipmentItem.create({
    data: {
      bruteId,
      slot: EquipmentSlot.helmet,
      templateKey: 'olympian_helm',
      rarity: ItemRarity.legendary,
      equipped: false,
    },
  });

  const helmRes = await callHandler(
    PantheonEquipment.equipSlot(db),
    makeReq({
      params: {
        name: bruteName,
        slot: EquipmentSlot.helmet,
      },
      body: { itemId: helm.id },
      session,
    }),
  );

  assert.equal(helmRes.statusCode, 200);

  const amulet = await db.bruteEquipmentItem.create({
    data: {
      bruteId,
      slot: EquipmentSlot.amulet,
      templateKey: 'gaia_amulet',
      rarity: ItemRarity.legendary,
      equipped: false,
    },
  });

  const amuletRes = await callHandler(
    PantheonEquipment.equipSlot(db),
    makeReq({
      params: {
        name: bruteName,
        slot: EquipmentSlot.amulet,
      },
      body: { itemId: amulet.id },
      session,
    }),
  );

  assert.equal(amuletRes.statusCode, 200);

  const ring = await db.bruteEquipmentItem.create({
    data: {
      bruteId,
      slot: EquipmentSlot.ring,
      templateKey: 'athena_band',
      rarity: ItemRarity.rare,
      equipped: false,
    },
  });

  const ringRes = await callHandler(
    PantheonEquipment.equipSlot(db),
    makeReq({
      params: {
        name: bruteName,
        slot: EquipmentSlot.ring,
      },
      body: { itemId: ring.id },
      session,
    }),
  );

  assert.equal(ringRes.statusCode, 200);

  // Equipped 4 slots:
  // HP%: 6 (armor) + 6 (helmet) + 5 (amulet) = +17% -> 1170 HP
  // Dmg Resist%: 3 (armor) + 3 (helmet) + 3 (amulet) = 9%
  const rawBrute = await db.brute.findUnique({
    where: { id: bruteId },
    include: {
      godProgress: true,
      equipmentItems: true,
    },
  });

  const calculated = getCalculatedBrute(rawBrute, {});

  assert.equal(calculated.hpValue, 1170);

  const fighters = getFighters({
    team1: {
      brutes: [calculated],
      backups: [],
      bosses: [],
    },
    team2: {
      brutes: [getCalculatedBrute({
        ...rawBrute,
        id: 'opp',
        equipmentItems: [],
      }, {})],
      backups: [],
      bosses: [],
    },
    modifiers: {},
    pantheon: {
      enabled: true,
      mode: '1v1',
      godsByBruteId: {
        [bruteId]: {
          activeGod: null,
          godLevels: {},
          supremeSkill: null,
          isGodState: false,
          isFallenGod: false,
          equipmentItems: ringRes.body.items,
        },
      },
    },
  });

  const fighter1 = fighters.find((f) => f.id === bruteId);

  assert.ok(fighter1);
  assert.equal(fighter1.maxHp, 1170);
  assert.equal(fighter1.pantheonDamageResistPct, 9);
});

test('VP-3: 5-rarity locks, penalty reduction, and mythic zero-penalty passives', () => {
  assert.equal(canBruteEquipRarity('normal', { level: 1 }).allowed, true);
  assert.equal(canBruteEquipRarity('rare', { level: 49 }).allowed, false);
  assert.equal(canBruteEquipRarity('rare', { level: 50 }).allowed, true);
  assert.equal(canBruteEquipRarity('epic', { level: 249 }).allowed, false);
  assert.equal(canBruteEquipRarity('epic', { level: 250 }).allowed, true);
  assert.equal(canBruteEquipRarity('legendary', { level: 499 }).allowed, false);
  assert.equal(canBruteEquipRarity('legendary', { level: 500 }).allowed, true);
  assert.equal(canBruteEquipRarity('mythic', {
    level: 1000,
    isGodState: false,
  }).allowed, false);
  assert.equal(canBruteEquipRarity('mythic', {
    level: 1000,
    isGodState: true,
    isFallenGod: true,
  }).allowed, false);
  assert.equal(canBruteEquipRarity('mythic', {
    level: 1000,
    isGodState: true,
    isFallenGod: false,
  }).allowed, true);

  assert.equal(scalePantheonWeaponStatModifier(-0.4, 'normal'), -0.4);
  assert.equal(scalePantheonWeaponStatModifier(-0.4, 'rare'), -0.3);
  assert.equal(scalePantheonWeaponStatModifier(-0.4, 'epic'), -0.2);
  assert.equal(scalePantheonWeaponStatModifier(-0.4, 'legendary'), 0);
  assert.equal(scalePantheonWeaponStatModifier(-0.4, 'mythic'), 0);
  assert.equal(scalePantheonWeaponStatModifier(0.25, 'mythic'), 0.25);

  assert.equal(Object.keys(getWeaponRarityPassiveBonuses('axe', 'normal')).length, 0);
  assert.equal(Object.keys(getWeaponRarityPassiveBonuses('axe', 'rare')).length, 0);
  assert.deepEqual(Object.values(getWeaponRarityPassiveBonuses('axe', 'epic')), [1]);
  assert.deepEqual(Object.values(getWeaponRarityPassiveBonuses('axe', 'legendary')), [2]);
  assert.deepEqual(Object.values(getWeaponRarityPassiveBonuses('axe', 'mythic')), [3, 3]);
  assert.equal(PANTHEON_ITEM_RARITIES.mythic.damageBonusPct, 38);
});
