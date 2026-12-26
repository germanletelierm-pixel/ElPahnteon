import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  getCalculatedBrute,
  PANTHEON_DIVINE_AURAS,
  PANTHEON_GOD_ORDER,
  PANTHEON_MAX_ARMOR_CAP,
  PANTHEON_MAX_BLOCK_CAP,
  PANTHEON_MAX_EVASION_CAP,
  StepType,
} from '@labrute/core';
import {
  Gender, GodName, PetName, SkillName,
} from '@labrute/prisma';
import {
  applyAthenaDivineShield,
  applyDivineOnHitEffects,
} from '../lib/pantheon/divineCombat.js';
import { getDamage } from '../lib/utils/fight/getDamage.js';
import { getFighters } from '../lib/utils/fight/getFighters.js';

const makeBaseBrute = (id, name, extra = {}) => ({
  id,
  name,
  gender: Gender.male,
  body: '1002b500314',
  colors: '0'.repeat(96),
  ranking: 1,
  level: 1000,
  pupilsCount: 0,
  hpStat: 1000,
  hpModifier: 1,
  hpValue: 1000,
  strengthStat: 100,
  strengthModifier: 1,
  strengthValue: 100,
  agilityStat: 100,
  agilityModifier: 1,
  agilityValue: 100,
  speedStat: 100,
  speedModifier: 1,
  speedValue: 100,
  skills: [],
  weapons: [],
  pets: [],
  ...extra,
});

const buildSingleFighter = (auraGod, options = {}) => {
  const brute = makeBaseBrute('hero', 'Hero', {
    pets: options.pets ?? [],
    skills: options.skills ?? [],
  });

  const dummy = makeBaseBrute('foe', 'Foe');

  const godLevels = options.godLevels ?? (auraGod ? { [auraGod]: 20 } : {});

  const fighters = getFighters({
    team1: {
      brutes: [getCalculatedBrute(brute, {})],
      backups: [],
      bosses: [],
    },
    team2: {
      brutes: [getCalculatedBrute(dummy, {})],
      backups: [],
      bosses: [],
    },
    modifiers: {},
    pantheon: {
      enabled: true,
      godsByBruteId: {
        hero: {
          activeGod: auraGod ?? null,
          equippedAura: auraGod ?? null,
          godLevels,
          supremeSkill: options.supremeSkill ?? null,
          isGodState: Boolean(options.isGodState),
          isFallenGod: false,
        },
      },
      titlesByBruteId: options.titleId ? { hero: options.titleId } : undefined,
    },
  });

  return {
    hero: fighters.find((f) => f.id === 'hero'),
    foe: fighters.find((f) => f.id === 'foe'),
    pet: fighters.find((f) => f.type === 'pet'),
  };
};

test('All 7 official Divine Auras numerically apply exact stats and damage modifiers', () => {
  const basePair = buildSingleFighter(null);

  for (const god of PANTHEON_GOD_ORDER) {
    const withSameGodNoAura = getFighters({
      team1: {
        brutes: [getCalculatedBrute(makeBaseBrute('hero', 'Hero', { pets: [PetName.dog1] }), {})],
        backups: [],
        bosses: [],
      },
      team2: {
        brutes: [getCalculatedBrute(makeBaseBrute('foe', 'Foe'), {})],
        backups: [],
        bosses: [],
      },
      modifiers: {},
      pantheon: {
        enabled: true,
        godsByBruteId: {
          hero: {
            activeGod: god,
            equippedAura: null,
            godLevels: { [god]: 20 },
            supremeSkill: null,
            isGodState: false,
            isFallenGod: false,
          },
        },
      },
    });

    const withoutAuraHero = withSameGodNoAura.find((f) => f.id === 'hero');
    const withoutAuraPet = withSameGodNoAura.find((f) => f.type === 'pet');

    const withAura = buildSingleFighter(god, { pets: [PetName.dog1] });
    const expected = PANTHEON_DIVINE_AURAS[god].bonusesPct;

    const expectedNodeHealingPct = god === 'gaia' ? 4 : 0;

    assert.equal(withAura.hero.equippedAura, god);
    assert.equal(withAura.hero.pantheonDamageBonusPct, expected.damagePct ?? 0);
    assert.equal(withAura.hero.pantheonDamageResistPct, expected.damageResistPct ?? 0);
    assert.equal(
      withAura.hero.pantheonHealingBonusPct,
      expectedNodeHealingPct + (expected.healingPct ?? 0),
    );
    assert.equal(
      withAura.pet.pantheonHealingBonusPct,
      expectedNodeHealingPct + (expected.healingPct ?? 0),
    );

    if (expected.hpPct) {
      assert.ok(withAura.hero.maxHp > withoutAuraHero.maxHp, `${god} aura must boost HP`);
    }

    if (expected.agilityPct) {
      assert.ok(withAura.hero.agility > withoutAuraHero.agility, `${god} aura must boost Agility`);
    }

    if (expected.armorPct) {
      assert.ok(withAura.hero.armor > withoutAuraHero.armor, `${god} aura must boost Armor`);
    }

    if (expected.evasionPct) {
      assert.ok(withAura.hero.evasion > withoutAuraHero.evasion, `${god} aura must boost Evasion`);
    }

    if (expected.healingPct) {
      assert.equal(withoutAuraPet.pantheonHealingBonusPct, expectedNodeHealingPct);
      assert.equal(
        withAura.pet.pantheonHealingBonusPct,
        expectedNodeHealingPct + expected.healingPct,
      );
    }

    // Verify outgoing damage reflects Aura damage bonus under pantheonEnabled.
    const prevRandom = Math.random;

    Math.random = () => 0.99;

    try {
      const dmgNoAura = getDamage(false, withoutAuraHero, basePair.foe, undefined, true).damage;
      const dmgWithAura = getDamage(false, withAura.hero, basePair.foe, undefined, true).damage;

      assert.ok(
        dmgWithAura > dmgNoAura,
        `${god} aura (+${expected.damagePct}% DMG) must increase calculated damage`,
      );
    } finally {
      Math.random = prevRandom;
    }
  }
});

test('2 Gods + Aura + Title + Pet synergy stack cleanly respecting hard caps', () => {
  const withoutTitle = buildSingleFighter(GodName.zeus, {
    godLevels: {
      [GodName.zeus]: 20,
      [GodName.ares]: 20,
    },
    pets: [PetName.dog1],
    skills: [SkillName.packLeader],
  });

  const withTitle = buildSingleFighter(GodName.zeus, {
    godLevels: {
      [GodName.zeus]: 20,
      [GodName.ares]: 20,
    },
    pets: [PetName.dog1],
    skills: [SkillName.packLeader],
    titleId: 'pantheon_demigod',
  });

  assert.ok(withTitle.hero.maxHp >= withoutTitle.hero.maxHp);
  assert.ok(withTitle.hero.strength >= withoutTitle.hero.strength);
  assert.ok(withTitle.hero.armor <= PANTHEON_MAX_ARMOR_CAP);
  assert.ok(withTitle.hero.block <= PANTHEON_MAX_BLOCK_CAP);
  assert.ok(withTitle.hero.evasion <= PANTHEON_MAX_EVASION_CAP);
  assert.ok(withTitle.pet.maxHp >= withoutTitle.pet.maxHp);
});

test('All reworked divine powers emit dedicated replay events and exact math', () => {
  const prevRandom = Math.random;

  Math.random = () => 0.01;

  try {
    // 1. Zeus strike + counter-strike.
    const zeusHero = {
      index: 1,
      team: 'L',
      type: 'brute',
      hp: 1000,
      maxHp: 1000,
      strength: 100,
      speed: 100,
      agility: 80,
      unlockedDivineSkillIds: new Set([
        'zeus_storm_spark',
        'zeus_thunder_judgment',
        'zeus_olympus_avatar',
      ]),
      activeSupremeId: null,
    };

    const zeusFoe = {
      index: 2,
      team: 'R',
      type: 'brute',
      hp: 1000,
      maxHp: 1000,
      strength: 90,
      speed: 90,
      agility: 70,
      unlockedDivineSkillIds: new Set(['zeus_olympus_avatar']),
      activeSupremeId: null,
    };

    const zeusFight = {
      pantheon: { enabled: true },
      steps: [],
      loser: null,
      fighters: [zeusHero, zeusFoe],
    };

    applyDivineOnHitEffects({
      fightData: zeusFight,
      fighter: zeusHero,
      opponent: zeusFoe,
      dealt: 100,
      healFighter: () => undefined,
    });

    assert.ok(zeusFight.steps.some((s) => s.dv === 'zeus_lightning_strike'));
    assert.ok(zeusFight.steps.some((s) => s.dv === 'zeus_lightning_counter'));

    // 2. Poseidon Abyssal Tsunami hits rival Brute AND all living rival pets.
    const poseidonHero = {
      index: 1,
      team: 'L',
      type: 'brute',
      hp: 1000,
      maxHp: 1000,
      strength: 100,
      speed: 100,
      agility: 120,
      initiative: 0,
      unlockedDivineSkillIds: new Set(['poseidon_crushing_wave', 'poseidon_maelstrom_king']),
      activeSupremeId: null,
    };

    const enemyBrute = {
      index: 2,
      team: 'R',
      type: 'brute',
      hp: 500,
      maxHp: 500,
      initiative: 0,
    };

    const enemyPet1 = {
      index: -1,
      team: 'R',
      type: 'pet',
      hp: 200,
      maxHp: 200,
      initiative: 0,
    };

    const enemyPet2 = {
      index: -2,
      team: 'R',
      type: 'pet',
      hp: 200,
      maxHp: 200,
      initiative: 0,
    };

    const poseidonFight = {
      pantheon: { enabled: true },
      steps: [],
      loser: null,
      fighters: [poseidonHero, enemyBrute, enemyPet1, enemyPet2],
    };

    applyDivineOnHitEffects({
      fightData: poseidonFight,
      fighter: poseidonHero,
      opponent: enemyBrute,
      dealt: 80,
      healFighter: () => undefined,
    });

    const waveHits = poseidonFight.steps.filter((s) => s.dv === 'poseidon_tidal_wave');

    assert.equal(waveHits.length, 3, 'Tsunami must hit rival Brute + both living pets');
    assert.ok(enemyBrute.initiative > 0);

    // 3. Apollo Solar Light Beam deals solar damage + heals 5% of total damage.
    const apolloHero = {
      index: 1,
      team: 'L',
      type: 'brute',
      hp: 600,
      maxHp: 1000,
      strength: 100,
      speed: 100,
      agility: 80,
      unlockedDivineSkillIds: new Set(['apollo_phoenix_radiance']),
      activeSupremeId: null,
    };

    const apolloTarget = {
      index: 2,
      team: 'R',
      type: 'brute',
      hp: 1000,
      maxHp: 1000,
    };

    const apolloFight = {
      pantheon: { enabled: true },
      steps: [],
      loser: null,
      fighters: [apolloHero, apolloTarget],
    };

    let apolloHealed = 0;

    applyDivineOnHitEffects({
      fightData: apolloFight,
      fighter: apolloHero,
      opponent: apolloTarget,
      dealt: 100,
      healFighter: (target, amount) => {
        target.hp += amount;
        apolloHealed += amount;
      },
    });

    const beamHit = apolloFight.steps.find(
      (s) => s.a === StepType.Hit && s.dv === 'apollo_solar_beam',
    );

    assert.ok(beamHit);
    assert.equal(apolloHealed, Math.round((100 + beamHit.d) * 0.05));

    // 4. Hades Hellfire erupts + weakens enemy (-12% outgoing damage).
    const hadesHero = {
      index: 1,
      team: 'L',
      type: 'brute',
      hp: 1000,
      maxHp: 1000,
      strength: 100,
      speed: 80,
      agility: 100,
      unlockedDivineSkillIds: new Set(['hades_styx_toxin', 'hades_underworld_lord']),
      activeSupremeId: null,
    };

    const hadesTarget = {
      index: 2,
      team: 'R',
      type: 'brute',
      hp: 1000,
      maxHp: 1000,
      baseDamage: 100,
      strength: 0,
      criticalChance: 0,
      skills: {},
      activeSkills: [],
      activeWeapon: null,
    };

    const hadesFight = {
      pantheon: { enabled: true },
      steps: [],
      loser: null,
      fighters: [hadesHero, hadesTarget],
    };

    applyDivineOnHitEffects({
      fightData: hadesFight,
      fighter: hadesHero,
      opponent: hadesTarget,
      dealt: 60,
      healFighter: () => undefined,
    });

    assert.ok(hadesFight.steps.some((s) => s.dv === 'hades_hellfire'));
    assert.equal(hadesTarget.hadesWeakenedTurns, 2);

    // 5. Gaia healing (+15% dealt, +10% taken amplified by +5% Aura) + Primordial Roots.
    const gaiaHero = {
      index: 1,
      team: 'L',
      type: 'brute',
      hp: 500,
      maxHp: 1000,
      strength: 100,
      speed: 80,
      agility: 80,
      pantheonHealingBonusPct: 5,
      unlockedDivineSkillIds: new Set(['gaia_bark_ward', 'gaia_earth_roots']),
      activeSupremeId: null,
    };

    const gaiaTarget = {
      index: 2,
      team: 'R',
      type: 'brute',
      hp: 500,
      maxHp: 1000,
      pantheonHealingBonusPct: 5,
      unlockedDivineSkillIds: new Set(['gaia_bark_ward']),
      activeSupremeId: null,
    };

    const gaiaFight = {
      pantheon: { enabled: true },
      steps: [],
      loser: null,
      fighters: [gaiaHero, gaiaTarget],
    };

    let heroGaiaHeal = 0;
    let targetGaiaHeal = 0;

    applyDivineOnHitEffects({
      fightData: gaiaFight,
      fighter: gaiaHero,
      opponent: gaiaTarget,
      dealt: 100,
      healFighter: (target, amount) => {
        target.hp += amount;

        if (target === gaiaHero) {
          heroGaiaHeal += amount;
        } else {
          targetGaiaHeal += amount;
        }
      },
    });

    assert.equal(heroGaiaHeal, Math.round(15 * 1.05));
    assert.equal(targetGaiaHeal, Math.round(10 * 1.05));
    assert.ok(gaiaFight.steps.some((s) => s.dv === 'gaia_roots'));
    assert.equal(gaiaTarget.gaiaRootedTurns, 2);

    // 6. Athena Aegis absorbs EXACTLY 60% of incoming hit at node 20 (`athena_divine_bastion`).
    const athenaDefender = {
      index: 2,
      team: 'R',
      type: 'brute',
      hp: 1000,
      maxHp: 1000,
      athenaAegisUnlocked: true,
      athenaShieldCharges: 1,
      unlockedDivineSkillIds: new Set(['athena_aegis_barrier', 'athena_divine_bastion']),
      activeSupremeId: null,
    };

    const athenaFight = {
      pantheon: { enabled: true },
      steps: [],
      loser: null,
      fighters: [zeusHero, athenaDefender],
    };

    const mitigated = applyAthenaDivineShield({
      fightData: athenaFight,
      opponent: athenaDefender,
      damage: 200,
    });

    assert.equal(mitigated, 80, 'Athena node 20 Aegis must absorb exactly 60% (200 -> 80)');
    assert.equal(athenaFight.steps.at(-1).dv, 'athena_aegis_block');
  } finally {
    Math.random = prevRandom;
  }
});
