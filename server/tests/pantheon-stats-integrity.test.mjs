import assert from 'node:assert/strict';
import test from 'node:test';
import {
  aggregatePantheonGodBonuses,
  applyPantheonUniversalDamageReduction,
  computeBruteHpBreakdown,
  computePantheonBruteStats,
  getBruteToSave,
  getCalculatedBrute,
  PANTHEON_APOLLO_SOLAR_BEAM_DAMAGE_MULT,
  PANTHEON_DIVINE_AURAS,
  PANTHEON_GOD_ORDER,
  PANTHEON_GOD_SECTOR_ANGLES_DEG,
  PANTHEON_GODS_CATALOG,
} from '@labrute/core';
import { Gender } from '@labrute/prisma';
import {
  applyDivineDamageModifiers,
  applyDivineOnHitEffects,
  applyDivinePreCombatToBrute,
  tickDivineEndOfTurnEffects,
} from '../lib/pantheon/divineCombat.js';
import { getDamage } from '../lib/utils/fight/getDamage.js';
import { getFighters } from '../lib/utils/fight/getFighters.js';

const makeBaseBrute = (overrides = {}) => ({
  id: 'brute-stats-1',
  name: 'StatsTester',
  gender: Gender.male,
  colors: 'col0',
  body: 'p1',
  ranking: 0,
  level: 1000,
  pupilsCount: 0,
  hpStat: 1000,
  hpModifier: 1,
  hpValue: 1000,
  strengthStat: 500,
  strengthModifier: 1,
  strengthValue: 500,
  agilityStat: 400,
  agilityModifier: 1,
  agilityValue: 400,
  speedStat: 300,
  speedModifier: 1,
  speedValue: 300,
  weapons: [],
  skills: [],
  pets: [],
  godProgress: [
    {
      god: 'gaia',
      level: 20,
      order: 1,
      completedAt: new Date().toISOString(),
    },
    {
      god: 'athena',
      level: 20,
      order: 2,
      completedAt: new Date().toISOString(),
    },
  ],
  equippedAura: null,
  activeGod: 'gaia',
  supremeSkill: null,
  isGodState: false,
  isFallenGod: false,
  equippedTitle: null,
  ...overrides,
});

test('F4-1: equipping Gaia/Athena/all 7 Auras updates calculated stats consistently with getFighters', () => {
  const baseNoAura = getCalculatedBrute(makeBaseBrute({ equippedAura: null }), {});
  const withGaia = getCalculatedBrute(makeBaseBrute({ equippedAura: 'gaia' }), {});
  const withAthena = getCalculatedBrute(makeBaseBrute({ equippedAura: 'athena' }), {});

  assert.ok(baseNoAura.pantheonBaseStats, 'pantheonBaseStats must be preserved');
  assert.equal(baseNoAura.pantheonBaseStats.hpValue, 1000);

  // Gaia Aura adds +10% HP, +10% Damage, +5% Healing on top of Gaia+Athena tree bonuses.
  const gaiaExpected = computePantheonBruteStats(
    baseNoAura.pantheonBaseStats,
    {
      godProgress: makeBaseBrute().godProgress,
      equippedAura: 'gaia',
    },
  );

  const noAuraExpected = computePantheonBruteStats(
    baseNoAura.pantheonBaseStats,
    {
      godProgress: makeBaseBrute().godProgress,
      equippedAura: null,
    },
  );

  assert.equal(withGaia.hpValue, gaiaExpected.hpValue);
  assert.ok(withGaia.hpValue > baseNoAura.hpValue, 'Gaia Aura +10% HP must raise Cell HP immediately');
  assert.equal(
    withGaia.hpValue - baseNoAura.hpValue,
    gaiaExpected.hpValue - noAuraExpected.hpValue,
  );
  assert.equal(gaiaExpected.damageBonusPct, 10);
  // Gaia tree grants 4 nodes × +1% Healing (+4%) + Gaia Aura (+5%) = +9%.
  assert.equal(gaiaExpected.healingBonusPct, 9);

  // Athena Aura adds +10% HP and +10% Armor.
  assert.ok(withAthena.hpValue > baseNoAura.hpValue, 'Athena Aura +10% HP must raise Cell HP');

  // getBruteToSave MUST restore raw base stats so Aura % is never permanently baked into DB.
  const saved = getBruteToSave(withGaia);

  assert.equal(saved.hpValue, 1000);
  assert.equal(saved.strengthValue, 500);
  assert.equal('pantheonBaseStats' in saved, false);

  // getFighters MUST read pantheonBaseStats and produce the exact same HP as Cell (no double-apply).
  const fighters = getFighters({
    team1: {
      brutes: [withGaia],
      backups: [],
      bosses: [],
    },
    team2: {
      brutes: [getCalculatedBrute(makeBaseBrute({
        id: 'brute-2',
        godProgress: [],
        equippedAura: null,
      }), {})],
      backups: [],
      bosses: [],
    },
    modifiers: {},
    pantheon: {
      enabled: true,
      mode: '1v1',
      godsByBruteId: {
        [withGaia.id]: {
          activeGod: 'gaia',
          equippedAura: 'gaia',
          godLevels: {
            gaia: 20,
            athena: 20,
          },
          isGodState: false,
          isFallenGod: false,
          supremeSkill: null,
        },
      },
    },
  });

  const gaiaFighter = fighters.find((f) => f.id === withGaia.id);

  assert.ok(gaiaFighter);
  assert.equal(gaiaFighter.maxHp, withGaia.hpValue, 'Combat maxHp must equal Cell hpValue without double-applying');
  assert.equal(gaiaFighter.pantheonDamageBonusPct, 10);
  assert.equal(gaiaFighter.pantheonHealingBonusPct, 9);

  // Validate all 7 divine auras math through computePantheonBruteStats.
  for (const god of PANTHEON_GOD_ORDER) {
    const aura = PANTHEON_DIVINE_AURAS[god];

    const result = computePantheonBruteStats(
      {
        hpValue: 1000,
        strengthValue: 100,
        agilityValue: 100,
        speedValue: 100,
      },
      {
        godProgress: [{
          god,
          level: 20,
          order: 1,
          completedAt: new Date().toISOString(),
        }],
        equippedAura: god,
      },
    );

    const noAura = computePantheonBruteStats(
      {
        hpValue: 1000,
        strengthValue: 100,
        agilityValue: 100,
        speedValue: 100,
      },
      {
        godProgress: [{
          god,
          level: 20,
          order: 1,
          completedAt: new Date().toISOString(),
        }],
        equippedAura: null,
      },
    );

    const expectedNodeHealingPct = god === 'gaia' ? 4 : 0;

    assert.equal(result.damageBonusPct, aura.bonusesPct.damagePct ?? 0, `${god} damagePct`);
    assert.equal(result.damageResistPct, aura.bonusesPct.damageResistPct ?? 0, `${god} damageResistPct`);
    assert.equal(
      result.healingBonusPct,
      expectedNodeHealingPct + (aura.bonusesPct.healingPct ?? 0),
      `${god} healingPct`,
    );

    if (aura.bonusesPct.hpPct) {
      assert.ok(result.hpValue > noAura.hpValue, `${god} hpPct must raise HP`);
    }

    if (aura.bonusesPct.agilityPct) {
      assert.ok(result.agilityValue > noAura.agilityValue, `${god} agilityPct must raise Agility`);
    }

    if (aura.bonusesPct.armorPct) {
      assert.ok(result.armorPct > noAura.armorPct, `${god} armorPct must raise Armor`);
    }

    if (aura.bonusesPct.evasionPct) {
      assert.ok(result.evasionPct > noAura.evasionPct, `${god} evasionPct must raise Evasion`);
    }
  }
});

test('F4-1: Armor reduces physical hits only; Damage Resistance reduces ALL damage types', () => {
  const makeFighter = (overrides = {}) => ({
    id: 'f',
    index: 1,
    team: 'L',
    name: 'F',
    rank: 0,
    level: 50,
    type: 'brute',
    maxHp: 1000,
    hp: 1000,
    strength: 100,
    agility: 100,
    speed: 100,
    criticalChance: 0,
    criticalDamage: 2,
    regeneration: 0,
    initiative: 0,
    hitSpeed: 0,
    tempo: 0.2,
    baseDamage: 20,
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
    activeWeapon: null,
    keepWeaponChance: 0,
    poisonedBy: null,
    trapped: false,
    hitBy: {},
    ...overrides,
  });

  const origRandom = Math.random;

  Math.random = () => 0;

  try {
    const attacker = makeFighter({
      index: 1,
      team: 'L',
    });

    const unarmored = makeFighter({
      index: 2,
      team: 'R',
      armor: 0,
      pantheonDamageResistPct: 0,
    });

    const armored = makeFighter({
      index: 2,
      team: 'R',
      armor: 0.5,
      pantheonDamageResistPct: 0,
    });

    const resistant = makeFighter({
      index: 2,
      team: 'R',
      armor: 0,
      pantheonDamageResistPct: 20,
    });

    const physUnarmored = getDamage(false, attacker, unarmored, undefined, true).damage;
    const physArmored = getDamage(false, attacker, armored, undefined, true).damage;
    const physResistant = getDamage(false, attacker, resistant, undefined, true).damage;

    const pierceArmored = getDamage(
      false,
      attacker,
      armored,
      undefined,
      true,
      { ignoreArmor: true },
    ).damage;

    assert.ok(physArmored < physUnarmored, 'Armor must reduce physical melee damage');
    assert.equal(pierceArmored, physUnarmored, 'Armor must be ignored when ignoreArmor is true');
    assert.ok(physResistant < physUnarmored, 'Damage Resistance must reduce physical damage');

    // Universal helper ignores armor and applies Damage Resistance %.
    assert.equal(applyPantheonUniversalDamageReduction(100, armored), 100);
    assert.equal(applyPantheonUniversalDamageReduction(100, resistant), 80);

    // Divine direct damage (Zeus lightning): armored target takes full bolt, resistant takes reduced bolt.
    const zeusCaster = makeFighter({
      index: 1,
      team: 'L',
      unlockedDivineSkillIds: new Set(['zeus_storm_spark']),
    });

    const armoredClone = makeFighter({
      index: 2,
      team: 'R',
      armor: 0.6,
      pantheonDamageResistPct: 0,
    });

    const unarmoredClone = makeFighter({
      index: 2,
      team: 'R',
      armor: 0,
      pantheonDamageResistPct: 0,
    });

    const resistClone = makeFighter({
      index: 2,
      team: 'R',
      armor: 0,
      pantheonDamageResistPct: 25,
    });

    const runLightning = (target) => {
      const fightData = {
        pantheon: { enabled: true },
        loser: null,
        fighters: [zeusCaster, target],
        steps: [],
      };

      applyDivineOnHitEffects({
        fightData,
        fighter: zeusCaster,
        opponent: target,
        dealt: 20,
        healFighter: () => undefined,
      });

      const bolt = fightData.steps.find((s) => s.dv === 'zeus_lightning_strike');

      assert.ok(bolt, 'Zeus lightning should trigger when Math.random() === 0');

      return bolt.d;
    };

    const boltUnarmored = runLightning(unarmoredClone);
    const boltArmored = runLightning(armoredClone);
    const boltResist = runLightning(resistClone);

    assert.equal(boltArmored, boltUnarmored, 'Armor must NOT reduce divine lightning damage');
    assert.ok(boltResist < boltUnarmored, 'Damage Resistance MUST reduce divine lightning damage');

    // Ares bleed tick: ignores Armor, respects Damage Resistance %.
    const runBleed = (target) => {
      const fightData = {
        pantheon: { enabled: true },
        loser: null,
        fighters: [attacker, target],
        steps: [],
      };

      target.aresBleedStacks = 4;
      target.aresBleedSource = attacker.index;

      tickDivineEndOfTurnEffects({
        fightData,
        fighter: target,
      });

      return fightData.steps.find((s) => s.dv === 'aresBleed').d;
    };

    const bleedUnarmored = runBleed(makeFighter({
      index: 2,
      team: 'R',
      armor: 0,
      pantheonDamageResistPct: 0,
    }));

    const bleedArmored = runBleed(makeFighter({
      index: 2,
      team: 'R',
      armor: 0.65,
      pantheonDamageResistPct: 0,
    }));

    const bleedResist = runBleed(makeFighter({
      index: 2,
      team: 'R',
      armor: 0,
      pantheonDamageResistPct: 25,
    }));

    assert.equal(bleedArmored, bleedUnarmored, 'Armor must NOT reduce Ares bleed');
    assert.ok(bleedResist < bleedUnarmored, 'Damage Resistance MUST reduce Ares bleed');

    // Shining armor universal reduction applies in applyDivineDamageModifiers.
    const shiningTarget = makeFighter({
      index: 2,
      team: 'R',
      shiningArmorActive: true,
    });

    assert.equal(applyDivineDamageModifiers({
      damage: 100,
      fighter: attacker,
      opponent: shiningTarget,
    }), 90);

    // applyDivinePreCombatToBrute does not apply Aura twice if called once with base fighter.
    const preFighter = makeFighter({
      index: 1,
      team: 'L',
      maxHp: 1000,
      hp: 1000,
    });

    applyDivinePreCombatToBrute(preFighter, {
      activeGod: 'gaia',
      equippedAura: 'gaia',
      godLevels: { gaia: 20 },
      isGodState: false,
      isFallenGod: false,
      supremeSkill: null,
    });
    assert.equal(preFighter.pantheonHealingBonusPct, 9);
    assert.equal(preFighter.pantheonDamageBonusPct, 10);
  } finally {
    Math.random = origRandom;
  }
});

test('F4.1-2: Ares Aura/nodes, Gaia healing nodes, and Apollo Solar Beam +2% exact math', () => {
  // Ares Aura exact bonuses.
  assert.deepEqual(PANTHEON_DIVINE_AURAS.ares.bonusesPct, {
    damagePct: 10,
    agilityPct: 7,
    evasionPct: 2,
    damageTakenHealPct: 3,
  });

  // Ares 20/20 tree nodes grant exact +5% Agility and +5% Evasion.
  const aresAgg = aggregatePantheonGodBonuses({ ares: 20 });

  assert.equal(aresAgg.bruteBonusesPct.agilityPct, 5);
  assert.equal(aresAgg.bruteBonusesPct.evasionPct, 5);

  // Gaia has at least 3 distinct +1% Healing nodes (4 total = +4%).
  const gaiaHealNodes = PANTHEON_GODS_CATALOG.gaia.nodes.filter(
    (node) => node.bruteBonusesPct.healingPct === 1,
  );

  assert.ok(gaiaHealNodes.length >= 3, 'Gaia must have at least 3 +1% Healing nodes');
  const gaiaAgg = aggregatePantheonGodBonuses({ gaia: 20 });

  assert.equal(gaiaAgg.bruteBonusesPct.healingPct, 4);

  // Apollo Solar Beam damage multiplier is +2%.
  assert.equal(PANTHEON_APOLLO_SOLAR_BEAM_DAMAGE_MULT, 1.02);

  // Ares Aura heals 3% of incoming damage, and stacks with Gaia (10% + 3% = 13%) in combat.
  const makeCombatFighter = (overrides = {}) => ({
    id: 'f',
    index: 1,
    team: 'L',
    name: 'F',
    rank: 0,
    level: 1000,
    type: 'brute',
    maxHp: 10000,
    hp: 5000,
    strength: 500,
    agility: 400,
    speed: 400,
    criticalChance: 0,
    criticalDamage: 2,
    regeneration: 0,
    initiative: 0,
    hitSpeed: 0,
    tempo: 0.2,
    baseDamage: 20,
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
    activeWeapon: null,
    keepWeaponChance: 0,
    poisonedBy: null,
    trapped: false,
    hitBy: {},
    ...overrides,
  });

  const origRandom = Math.random;

  Math.random = () => 0;

  try {
    const attacker = makeCombatFighter({
      index: 1,
      team: 'L',
    });

    const aresDefender = makeCombatFighter({
      index: 2,
      team: 'R',
    });

    applyDivinePreCombatToBrute(aresDefender, {
      activeGod: 'ares',
      equippedAura: 'ares',
      godLevels: { ares: 20 },
      isGodState: false,
      isFallenGod: false,
      supremeSkill: null,
    });
    aresDefender.hp = 5000;
    assert.equal(aresDefender.pantheonDamageTakenHealPct, 3);

    const aresHealed = [];

    applyDivineOnHitEffects({
      fightData: {
        pantheon: { enabled: true },
        loser: null,
        fighters: [attacker, aresDefender],
        steps: [],
      },
      fighter: attacker,
      opponent: aresDefender,
      dealt: 1000,
      healFighter: (_target, amount) => aresHealed.push(amount),
    });
    assert.equal(aresHealed[0], 30, 'Ares Aura must heal 3% of 1000 damage taken = 30 HP');

    // Apollo Solar Beam deals exact floor/round((500*0.36 + 400*0.34) * 1.02) = 322 damage.
    const apolloCaster = makeCombatFighter({
      index: 1,
      team: 'L',
      unlockedDivineSkillIds: new Set(['apollo_phoenix_radiance']),
    });

    const dummy = makeCombatFighter({
      index: 2,
      team: 'R',
    });

    const apolloFightData = {
      pantheon: { enabled: true },
      loser: null,
      fighters: [apolloCaster, dummy],
      steps: [],
    };

    applyDivineOnHitEffects({
      fightData: apolloFightData,
      fighter: apolloCaster,
      opponent: dummy,
      dealt: 100,
      healFighter: () => undefined,
    });

    const beamStep = apolloFightData.steps.find(
      (s) => s.dv === 'apollo_solar_beam' && typeof s.d === 'number',
    );

    assert.ok(beamStep, 'Apollo Solar Beam must fire when Math.random() === 0');
    assert.equal(beamStep.d, Math.round(((500 * 0.36) + (400 * 0.34)) * 1.02));
  } finally {
    Math.random = origRandom;
  }
});

test('VF-7.2: all 7 radial god branches enforce clear node spacing (>= 1.65x avg diameter)', () => {
  const TREE_INNER_RADIUS = 148;
  const TREE_SPAN = 450;
  const degToRad = (deg) => (deg * Math.PI) / 180;

  const points = [];

  for (const god of PANTHEON_GOD_ORDER) {
    const baseAngle = PANTHEON_GOD_SECTOR_ANGLES_DEG[god];

    for (const node of PANTHEON_GODS_CATALOG[god].nodes) {
      const norm = Math.max(0, Math.min(1, (node.radiusNorm - 0.3) / 0.66));
      const radius = TREE_INNER_RADIUS + (norm * TREE_SPAN);
      const rad = degToRad(baseAngle + node.angleOffsetDeg);
      let diameter = 44;

      if (node.kind === 'minor') {
        diameter = 22;
      } else if (node.kind === 'notable') {
        diameter = 28;
      }

      points.push({
        id: node.id,
        x: Math.cos(rad) * radius,
        y: Math.sin(rad) * radius,
        diameter,
      });
    }
  }

  for (let i = 0; i < points.length; i += 1) {
    for (let j = i + 1; j < points.length; j += 1) {
      const a = points[i];
      const b = points[j];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const avgDiameter = (a.diameter + b.diameter) / 2;
      const minAllowed = avgDiameter * 1.65;

      assert.ok(
        dist >= minAllowed,
        `Nodes ${a.id} and ${b.id} too close: ${dist.toFixed(1)}px < ${minAllowed.toFixed(1)}px`,
      );
    }
  }
});

test('VF-7.5: computeBruteHpBreakdown sums cleanly to hpValue with non-negative buckets', () => {
  const simple = getCalculatedBrute(makeBaseBrute({
    level: 1,
    hpStat: 100,
    hpModifier: 1,
    hpValue: 152,
    godProgress: [],
    equippedAura: null,
    isGodState: false,
    isFallenGod: false,
    equippedTitle: null,
  }), {});

  const simpleBreakdown = computeBruteHpBreakdown({
    level: simple.level,
    hpStat: simple.hpStat,
    hpModifier: simple.hpModifier,
    hpValue: simple.hpValue,
    skills: simple.skills,
    pantheonBaseStats: simple.pantheonBaseStats,
  });

  const simpleSum = (
    simpleBreakdown.baseAndLevel
    + simpleBreakdown.skills
    + simpleBreakdown.weaponsAndGear
    + simpleBreakdown.pantheonAndAura
    + simpleBreakdown.godBlessing
    + simpleBreakdown.title
  );

  assert.equal(simpleSum, simple.hpValue);
  assert.equal(simpleBreakdown.skills, 0);
  assert.equal(simpleBreakdown.pantheonAndAura, 0);

  const godBrute = getCalculatedBrute(makeBaseBrute({
    hpStat: 1000,
    hpModifier: 4.5,
    hpValue: 6550,
    skills: ['immortality'],
    equippedAura: 'gaia',
    isGodState: true,
    isFallenGod: false,
    supremeSkill: 'supreme_gaia_worldtree',
    equippedTitle: 'gladiator_champion',
  }), {});

  const godBreakdown = computeBruteHpBreakdown({
    level: godBrute.level,
    hpStat: godBrute.hpStat,
    hpModifier: godBrute.hpModifier,
    hpValue: godBrute.hpValue,
    skills: godBrute.skills,
    pantheonBaseStats: godBrute.pantheonBaseStats,
    godProgress: godBrute.godProgress,
    activeGod: godBrute.activeGod,
    equippedAura: godBrute.equippedAura,
    isGodState: godBrute.isGodState,
    isFallenGod: godBrute.isFallenGod,
    supremeSkill: godBrute.supremeSkill,
    equippedTitle: godBrute.equippedTitle,
  });

  const godSum = (
    godBreakdown.baseAndLevel
    + godBreakdown.skills
    + godBreakdown.weaponsAndGear
    + godBreakdown.pantheonAndAura
    + godBreakdown.godBlessing
    + godBreakdown.title
  );

  assert.equal(godSum, godBrute.hpValue);
  assert.ok(godBreakdown.baseAndLevel > 0);
  assert.ok(godBreakdown.skills > 0);
  assert.ok(godBreakdown.pantheonAndAura > 0);
  assert.ok(godBreakdown.godBlessing > 0);
});
