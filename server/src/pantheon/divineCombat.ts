import {
  aggregateEquippedGearBonuses,
  aggregatePantheonGodBonuses,
  applyPantheonUniversalDamageReduction,
  BrutePantheonCombatProfile,
  canBruteEquipRarity,
  getPantheonWeaponRarityId,
  getValidatedEquippedAura,
  getWeaponRarityPassiveBonuses,
  PANTHEON_APOLLO_SOLAR_BEAM_DAMAGE_MULT,
  PANTHEON_DIVINE_AURAS,
  PANTHEON_MAX_ARMOR_CAP,
  PANTHEON_MAX_BLOCK_CAP,
  PANTHEON_MAX_EVASION_CAP,
  PANTHEON_PARALYSIS_IMMUNITY_TURNS,
  SkillId,
  StepType,
} from '@labrute/core';
import { GodName } from '@labrute/prisma';
import type { DetailedFight, DetailedFighter } from '../utils/fight/generateFight.js';

const getTempo = (speed: number) => 0.10 + (20 / Math.max(1, 10 + (speed * 1.5))) * 0.90;

const pctMultiplier = (pct: number) => 1 + (pct / 100);

/**
 * Computes direct divine/elemental damage: applies caster Damage Bonus % and
 * target Universal Damage Resistance % (+ Shining Divine Armor), strictly ignoring Armor.
 */
const computeDivineDirectDamage = (
  rawDamage: number,
  caster: DetailedFighter | null,
  target: DetailedFighter,
): number => {
  let result = Math.max(1, Math.round(rawDamage));

  if (caster?.pantheonDamageBonusPct && caster.pantheonDamageBonusPct > 0) {
    result = Math.floor(result * pctMultiplier(caster.pantheonDamageBonusPct));
  }

  return applyPantheonUniversalDamageReduction(result, target);
};

const applyHealingBonus = (amount: number, target: DetailedFighter): number => {
  if (amount <= 0) {
    return 0;
  }

  const healingBonusPct = target.pantheonHealingBonusPct ?? 0;

  if (healingBonusPct <= 0) {
    return amount;
  }

  return Math.max(1, Math.round(amount * pctMultiplier(healingBonusPct)));
};

export const serializeFighterDivineMeta = (fighter: DetailedFighter): {
  activeGod?: GodName;
  equippedAura?: GodName;
  hasAthenaAegis?: boolean;
  shiningArmor?: boolean;
  supremeSkill?: string;
} | undefined => {
  const activeGod = fighter.divineProfile?.activeGod ?? undefined;
  const equippedAura = fighter.equippedAura ?? undefined;
  const hasAthenaAegis = fighter.athenaAegisUnlocked ? true : undefined;
  const shiningArmor = fighter.shiningArmorActive ? true : undefined;

  const supremeSkill = fighter.shiningArmorActive
    ? (fighter.activeSupremeId ?? undefined)
    : undefined;

  if (!activeGod && !equippedAura && !hasAthenaAegis && !shiningArmor && !supremeSkill) {
    return undefined;
  }

  return {
    ...(activeGod ? { activeGod } : {}),
    ...(equippedAura ? { equippedAura } : {}),
    ...(hasAthenaAegis ? { hasAthenaAegis } : {}),
    ...(shiningArmor ? { shiningArmor } : {}),
    ...(supremeSkill ? { supremeSkill } : {}),
  };
};

/**
 * Applies cumulative percentage God bonuses, validated Divine Aura bonuses,
 * and Athena Aegis state to a main brute fighter.
 */
export const applyDivinePreCombatToBrute = (
  fighter: DetailedFighter,
  profile: BrutePantheonCombatProfile | undefined,
): void => {
  if (!profile) {
    return;
  }

  const aggregated = aggregatePantheonGodBonuses(profile.godLevels, {
    isGodState: profile.isGodState,
    isFallenGod: profile.isFallenGod,
    supremeSkill: profile.supremeSkill,
    godUnlockedNodes: profile.godUnlockedNodes,
  });

  const bonus = aggregated.bruteBonusesPct;
  const auraGod = getValidatedEquippedAura(profile.equippedAura, profile.godLevels);
  const auraBonus = auraGod ? PANTHEON_DIVINE_AURAS[auraGod].bonusesPct : {};

  const lockSubject = {
    level: fighter.level,
    isGodState: profile.isGodState,
    isFallenGod: profile.isFallenGod,
  };

  const gear = aggregateEquippedGearBonuses(profile.equipmentItems, lockSubject);

  // Add passive bonuses from eligible weapons in the brute's active tactical belt.
  if (fighter.weaponBeltOrder && fighter.weaponBeltOrder.length > 0) {
    for (const weaponName of fighter.weaponBeltOrder) {
      const meta = fighter.pantheonWeaponItems?.[weaponName];
      const effectiveRarity = meta?.rarity ?? getPantheonWeaponRarityId(weaponName);

      if (!canBruteEquipRarity(effectiveRarity, lockSubject).allowed) {
        continue;
      }

      const passives = getWeaponRarityPassiveBonuses(weaponName, effectiveRarity);

      gear.hpPct += passives.hpPct ?? 0;
      gear.strengthPct += passives.strengthPct ?? 0;
      gear.agilityPct += passives.agilityPct ?? 0;
      gear.armorPct += passives.armorPct ?? 0;
      gear.healingPct += passives.healingPct ?? 0;
    }
  }

  fighter.divineProfile = profile;
  fighter.unlockedDivineSkillIds = new Set(aggregated.unlockedSkillIds);
  fighter.shiningArmorActive = aggregated.shiningArmorActive;
  fighter.activeSupremeId = aggregated.activeSupreme?.id ?? null;
  fighter.equippedAura = auraGod;

  const totalHpPct = bonus.hpPct + (auraBonus.hpPct ?? 0) + gear.hpPct;
  const totalStrPct = bonus.strengthPct + gear.strengthPct;
  const totalAgilityPct = bonus.agilityPct + (auraBonus.agilityPct ?? 0) + gear.agilityPct;
  const totalSpeedPct = bonus.speedPct + gear.speedPct;
  const totalArmorPct = bonus.armorPct + (auraBonus.armorPct ?? 0) + gear.armorPct;
  const totalEvasionPct = bonus.evasionPct + (auraBonus.evasionPct ?? 0) + gear.evasionPct;

  fighter.maxHp = Math.max(
    1,
    Math.round((fighter.maxHp + gear.hpFlat) * pctMultiplier(totalHpPct)),
  );
  fighter.hp = fighter.maxHp;
  fighter.strength = Math.max(
    1,
    Math.round((fighter.strength + gear.strengthFlat) * pctMultiplier(totalStrPct)),
  );
  fighter.agility = Math.max(
    1,
    Math.round((fighter.agility + gear.agilityFlat) * pctMultiplier(totalAgilityPct)),
  );
  fighter.speed = Math.max(
    1,
    Math.round((fighter.speed + gear.speedFlat) * pctMultiplier(totalSpeedPct)),
  );
  fighter.tempo = getTempo(fighter.speed);

  fighter.armor = Math.min(PANTHEON_MAX_ARMOR_CAP, fighter.armor + (totalArmorPct / 100));
  fighter.criticalChance = Math.min(
    0.95,
    fighter.criticalChance + ((bonus.critChancePct + gear.critChancePct) / 100),
  );
  fighter.criticalDamage += bonus.critDamagePct / 100;
  fighter.evasion = Math.min(PANTHEON_MAX_EVASION_CAP, fighter.evasion + (totalEvasionPct / 100));
  fighter.block = Math.min(PANTHEON_MAX_BLOCK_CAP, fighter.block + (bonus.blockPct / 100));
  fighter.counter += bonus.counterPct / 100;
  fighter.combo += bonus.comboPct / 100;
  fighter.accuracy += bonus.accuracyPct / 100;

  fighter.pantheonDamageBonusPct = (fighter.pantheonDamageBonusPct ?? 0)
    + (auraBonus.damagePct ?? 0)
    + gear.damagePct;
  fighter.pantheonDamageResistPct = (fighter.pantheonDamageResistPct ?? 0)
    + (auraBonus.damageResistPct ?? 0)
    + gear.damageResistPct;
  fighter.pantheonHealingBonusPct = (fighter.pantheonHealingBonusPct ?? 0)
    + bonus.healingPct
    + (auraBonus.healingPct ?? 0)
    + gear.healingPct;
  fighter.pantheonDamageTakenHealPct = (fighter.pantheonDamageTakenHealPct ?? 0)
    + (auraBonus.damageTakenHealPct ?? 0);

  // Athena Aegis is an independent divine shield (never drops or replaces SkillName.shield).
  if (
    fighter.unlockedDivineSkillIds.has('athena_aegis_barrier')
    || fighter.activeSupremeId === 'supreme_athena_invictus'
  ) {
    fighter.athenaAegisUnlocked = true;
    fighter.athenaShieldCharges = 1;
    fighter.athenaShieldCooldown = 0;

    const aegisBlockBonus = (
      fighter.unlockedDivineSkillIds.has('athena_tactical_riposte')
      || fighter.activeSupremeId === 'supreme_athena_invictus'
    )
      ? 0.12
      : 0.08;

    fighter.block = Math.min(PANTHEON_MAX_BLOCK_CAP, fighter.block + aegisBlockBonus);
  }
};

/**
 * Applies cumulative percentage God pet-synergy and owner Aura healing bonus to an active pet.
 */
export const applyDivinePreCombatToPet = (
  pet: DetailedFighter,
  owner: DetailedFighter,
  profile: BrutePantheonCombatProfile | undefined,
): void => {
  if (!profile) {
    return;
  }

  const aggregated = aggregatePantheonGodBonuses(profile.godLevels, {
    isGodState: profile.isGodState,
    isFallenGod: profile.isFallenGod,
    supremeSkill: profile.supremeSkill,
    godUnlockedNodes: profile.godUnlockedNodes,
  });

  const bonus = aggregated.petBonusesPct;
  const auraGod = getValidatedEquippedAura(profile.equippedAura, profile.godLevels);
  const auraBonus = auraGod ? PANTHEON_DIVINE_AURAS[auraGod].bonusesPct : {};

  pet.unlockedDivineSkillIds = new Set(aggregated.unlockedSkillIds);
  pet.shiningArmorActive = false;
  pet.activeSupremeId = owner.activeSupremeId ?? null;
  pet.pantheonHealingBonusPct = (pet.pantheonHealingBonusPct ?? 0)
    + aggregated.bruteBonusesPct.healingPct
    + (auraBonus.healingPct ?? 0);

  pet.maxHp = Math.max(1, Math.round(pet.maxHp * pctMultiplier(bonus.hpPct)));
  pet.hp = pet.maxHp;
  pet.strength = Math.max(1, Math.round(pet.strength * pctMultiplier(bonus.damagePct)));
  pet.baseDamage = Math.max(1, Math.round(pet.baseDamage * pctMultiplier(bonus.damagePct)));
  pet.agility = Math.max(1, Math.round(pet.agility * pctMultiplier(bonus.agilityPct)));
  pet.speed = Math.max(1, Math.round(pet.speed * pctMultiplier(bonus.speedPct)));
  pet.tempo = getTempo(pet.speed);
};

/**
 * Handles Apollo solar regen, Athena shield recharge, and Zeus 1-turn paralysis skip
 * at the start of a fighter's turn. Returns true if the turn is skipped (paralyzed).
 */
export const handleDivineTurnStart = ({
  fightData,
  fighter,
  healFighter,
  advanceInitiative,
}: {
  fightData: DetailedFight;
  fighter: DetailedFighter;
  healFighter: (target: DetailedFighter, amount: number) => void;
  advanceInitiative: () => void;
}): boolean => {
  if (!fightData.pantheon?.enabled || fighter.hp <= 0) {
    return false;
  }

  // Zeus paralysis: skips exactly 1 turn and grants 2-turn immunity afterward.
  if (fighter.paralyzedTurns && fighter.paralyzedTurns > 0) {
    fighter.paralyzedTurns = 0;
    fighter.paralysisImmunityTurns = PANTHEON_PARALYSIS_IMMUNITY_TURNS;

    fightData.steps.push({
      a: StepType.SkillExpire,
      f: fighter.index,
      s: SkillId.lightningBolt,
      dv: 'paralysisEnd',
    });

    advanceInitiative();

    return true;
  }

  if (fighter.paralysisImmunityTurns && fighter.paralysisImmunityTurns > 0) {
    fighter.paralysisImmunityTurns -= 1;
  }

  const skills = fighter.unlockedDivineSkillIds;

  if (!skills || skills.size === 0) {
    return false;
  }

  // Athena Aegis shield recharge timer.
  if (
    fighter.athenaShieldCooldown
    && fighter.athenaShieldCooldown > 0
    && (
      skills.has('athena_tactical_riposte')
      || fighter.activeSupremeId === 'supreme_athena_invictus'
    )
  ) {
    fighter.athenaShieldCooldown -= 1;

    if (fighter.athenaShieldCooldown <= 0) {
      fighter.athenaShieldCharges = 1;
    }
  }

  // Apollo Solar Grace regen at start of turn (brutes only; emergency <50% heal removed).
  if (
    fighter.type === 'brute'
    && fighter.hp < fighter.maxHp
    && (
      skills.has('apollo_sun_grace')
      || fighter.activeSupremeId === 'supreme_apollo_supernova'
    )
  ) {
    const pct = fighter.activeSupremeId === 'supreme_apollo_supernova' ? 0.04 : 0.025;
    const rawHeal = applyHealingBonus(Math.max(1, Math.ceil(fighter.maxHp * pct)), fighter);
    const heal = Math.min(rawHeal, fighter.maxHp - fighter.hp);

    if (heal > 0) {
      healFighter(fighter, heal);
      fightData.steps.push({
        a: StepType.Regeneration,
        f: fighter.index,
        h: heal,
        dv: 'apolloSun',
      });
    }
  }

  return false;
};

/**
 * Adjusts outgoing/incoming damage for Aura Damage/Resist %, Hades weakening,
 * Ares Fury, Hades Underworld Lord vs poisoned targets, and Shining Divine Armor.
 */
export const applyDivineDamageModifiers = ({
  damage,
  fighter,
  opponent,
}: {
  damage: number;
  fighter: DetailedFighter;
  opponent: DetailedFighter;
}): number => {
  let result = damage;

  const attackerSkills = fighter.unlockedDivineSkillIds;

  // Aura additional damage %.
  if (fighter.pantheonDamageBonusPct && fighter.pantheonDamageBonusPct > 0) {
    result = Math.floor(result * pctMultiplier(fighter.pantheonDamageBonusPct));
  }

  // Hades Hellfire weakening: -12% outgoing damage.
  if (fighter.hadesWeakenedTurns && fighter.hadesWeakenedTurns > 0) {
    result = Math.floor(result * 0.88);
  }

  // Ares Spartan Fury: increases damage proportionally to missing HP (brute & pets).
  if (
    attackerSkills?.has('ares_berserker_rage')
    || fighter.activeSupremeId === 'supreme_ares_carnage'
  ) {
    const missingRatio = Math.max(0, 1 - (fighter.hp / Math.max(1, fighter.maxHp)));
    const maxFury = fighter.activeSupremeId === 'supreme_ares_carnage' ? 0.5 : 0.35;

    result = Math.floor(result * (1 + (missingRatio * maxFury)));
  }

  // Hades Underworld Lord: +20% damage vs poisoned targets.
  if (
    attackerSkills?.has('hades_underworld_lord')
    && ((opponent.pantheonPoisonTurns ?? 0) > 0 || opponent.poisonedBy !== null)
  ) {
    result = Math.floor(result * 1.2);
  }

  // Universal damage resistance (Aura + Shining Divine Armor).
  return applyPantheonUniversalDamageReduction(result, opponent);
};

/**
 * Adjusts incoming hit for Athena's independent Aegis shield before HP reduction.
 * Absorbs exactly 60% of damage at node 20 (`athena_divine_bastion`).
 */
export const applyAthenaDivineShield = ({
  fightData,
  opponent,
  damage,
  source,
}: {
  fightData: DetailedFight;
  opponent: DetailedFighter;
  damage: number;
  source?: string;
}): number => {
  if (
    !fightData.pantheon?.enabled
    || source === 'poison'
    || source === 'divine'
    || damage < Math.ceil(opponent.maxHp * 0.08)
    || !opponent.athenaAegisUnlocked
    || !opponent.athenaShieldCharges
    || opponent.athenaShieldCharges <= 0
  ) {
    return damage;
  }

  opponent.athenaShieldCharges -= 1;

  const skills = opponent.unlockedDivineSkillIds;

  if (opponent.activeSupremeId === 'supreme_athena_invictus') {
    opponent.athenaShieldCooldown = 2;
  } else if (skills?.has('athena_tactical_riposte')) {
    opponent.athenaShieldCooldown = 3;
  } else {
    opponent.athenaShieldCooldown = 0;
  }

  let absorbRatio = 0.45;

  if (opponent.activeSupremeId === 'supreme_athena_invictus') {
    absorbRatio = 0.75;
  } else if (skills?.has('athena_divine_bastion')) {
    absorbRatio = 0.6;
  }

  fightData.steps.push({
    a: StepType.Block,
    f: opponent.index,
    dv: 'athena_aegis_block',
  });

  return Math.max(1, Math.round(damage * (1 - absorbRatio)));
};

/**
 * Triggers all active divine combat powers after a real hit lands:
 * - Zeus: per-attack lightning strike + counter-lightning (with 1-turn paralysis)
 * - Ares: stacking bleed
 * - Poseidon: multi-target Abyssal Tsunami (rival Brute + all living pets) + tidal counter
 * - Hades: Styx poison + Hellfire eruption (damage + weakening)
 * - Apollo: per-attack Solar Light Beam + 5% damage heal
 * - Gaia: +15% damage-dealt / +10% damage-taken healing + Primordial Roots (slow/anti-evade)
 */
export const applyDivineOnHitEffects = ({
  fightData,
  fighter,
  opponent,
  dealt,
  source,
  healFighter,
}: {
  fightData: DetailedFight;
  fighter: DetailedFighter;
  opponent: DetailedFighter;
  dealt: number;
  source?: string;
  healFighter: (target: DetailedFighter, amount: number) => void;
}): void => {
  if (
    !fightData.pantheon?.enabled
    || fightData.loser
    || source === 'poison'
    || source === 'divine'
    || dealt <= 0
  ) {
    return;
  }

  const attackerSkills = fighter.unlockedDivineSkillIds;
  const defenderSkills = opponent.unlockedDivineSkillIds;

  // Gaia healing on damage dealt (+15%, shared/boosted with pets & Gaia aura +5% healing).
  if (
    fighter.hp > 0
    && fighter.hp < fighter.maxHp
    && (
      attackerSkills?.has('gaia_bark_ward')
      || attackerSkills?.has('gaia_titan_heart')
      || fighter.activeSupremeId === 'supreme_gaia_worldtree'
    )
  ) {
    const rawHeal = applyHealingBonus(Math.max(1, Math.round(dealt * 0.15)), fighter);
    const heal = Math.min(rawHeal, fighter.maxHp - fighter.hp);

    if (heal > 0) {
      healFighter(fighter, heal);
      fightData.steps.push({
        a: StepType.Regeneration,
        f: fighter.index,
        h: heal,
        dv: 'gaia_heal',
      });
    }
  }

  // Healing on damage taken: Gaia (+10%) stacks with Ares Aura (+3% damage taken heal).
  const hasGaiaTakenHeal = Boolean(
    defenderSkills?.has('gaia_bark_ward')
    || defenderSkills?.has('gaia_titan_heart')
    || opponent.activeSupremeId === 'supreme_gaia_worldtree',
  );

  const takenHealRatio = (hasGaiaTakenHeal ? 0.10 : 0)
    + ((opponent.pantheonDamageTakenHealPct ?? 0) / 100);

  if (opponent.hp > 0 && opponent.hp < opponent.maxHp && takenHealRatio > 0) {
    const rawHeal = applyHealingBonus(Math.max(1, Math.round(dealt * takenHealRatio)), opponent);
    const heal = Math.min(rawHeal, opponent.maxHp - opponent.hp);

    if (heal > 0) {
      healFighter(opponent, heal);
      fightData.steps.push({
        a: StepType.Regeneration,
        f: opponent.index,
        h: heal,
        dv: hasGaiaTakenHeal ? 'gaia_heal' : 'aresFury',
      });
    }
  }

  // Hades Styx Toxin / Supreme Reaper: poison for 2-3 turns.
  if (
    opponent.hp > 0
    && (attackerSkills?.has('hades_styx_toxin') || fighter.activeSupremeId === 'supreme_hades_reaper')
  ) {
    const turns = fighter.activeSupremeId === 'supreme_hades_reaper' ? 3 : 2;
    const pct = attackerSkills?.has('hades_underworld_lord') ? 0.06 : 0.05;

    opponent.pantheonPoisonTurns = Math.max(opponent.pantheonPoisonTurns ?? 0, turns);
    opponent.pantheonPoisonSource = fighter.index;
    opponent.pantheonPoisonPct = Math.max(opponent.pantheonPoisonPct ?? 0, pct);
  }

  // Hades Hellfire eruption on attack: shadow/fire damage + weakening debuff.
  if (
    opponent.hp > 0
    && fighter.type === 'brute'
    && (
      attackerSkills?.has('hades_underworld_lord')
      || fighter.activeSupremeId === 'supreme_hades_reaper'
    )
  ) {
    const hellfireChance = fighter.activeSupremeId === 'supreme_hades_reaper' ? 0.32 : 0.24;

    if (Math.random() < hellfireChance) {
      const scaled = (fighter.strength * 0.38) + (fighter.agility * 0.3);

      const fireDamage = computeDivineDirectDamage(
        Math.max(4, Math.round(scaled)),
        fighter,
        opponent,
      );

      const appliedDamage = Math.min(opponent.hp, fireDamage);

      opponent.hp -= appliedDamage;
      opponent.hadesWeakenedTurns = 2;

      fightData.steps.push({
        a: StepType.Hit,
        f: fighter.index,
        t: opponent.index,
        d: appliedDamage,
        dv: 'hades_hellfire',
      });
    }
  }

  // Ares Blood Edge / Supreme Carnage: stacking bleed up to 4 charges.
  if (
    opponent.hp > 0
    && (attackerSkills?.has('ares_blood_edge') || fighter.activeSupremeId === 'supreme_ares_carnage')
  ) {
    opponent.aresBleedStacks = Math.min(4, (opponent.aresBleedStacks ?? 0) + 1);
    opponent.aresBleedSource = fighter.index;
  }

  // Zeus Lightning strike on every attack (no turn cap) + 1-turn paralysis.
  if (
    opponent.hp > 0
    && fighter.type === 'brute'
    && (attackerSkills?.has('zeus_storm_spark') || fighter.activeSupremeId === 'supreme_zeus_wrath')
  ) {
    let boltChance = 0.22;

    if (fighter.activeSupremeId === 'supreme_zeus_wrath') {
      boltChance = 0.4;
    } else if (attackerSkills?.has('zeus_thunder_judgment')) {
      boltChance = 0.28;
    }

    if (Math.random() < boltChance) {
      const scaled = (fighter.strength * 0.45) + (fighter.speed * 0.35);

      const boltDamage = computeDivineDirectDamage(
        Math.max(4, Math.round(scaled)),
        fighter,
        opponent,
      );

      const appliedDamage = Math.min(opponent.hp, boltDamage);

      opponent.hp -= appliedDamage;

      const canParalyze = (
        opponent.hp > 0
        && !opponent.paralyzedTurns
        && !opponent.paralysisImmunityTurns
        && (
          attackerSkills?.has('zeus_thunder_judgment')
          || fighter.activeSupremeId === 'supreme_zeus_wrath'
        )
      );

      if (canParalyze) {
        opponent.paralyzedTurns = 1;
      }

      fightData.steps.push({
        a: StepType.Hit,
        f: fighter.index,
        t: opponent.index,
        d: appliedDamage,
        dv: 'zeus_lightning_strike',
        ...(canParalyze ? { p: 1 } : {}),
      });
    }
  }

  // Apollo Solar Light Beam on every attack (no turn limit): solar damage + 5% total damage heal.
  if (
    opponent.hp > 0
    && fighter.type === 'brute'
    && (
      attackerSkills?.has('apollo_phoenix_radiance')
      || fighter.activeSupremeId === 'supreme_apollo_supernova'
    )
  ) {
    const beamChance = fighter.activeSupremeId === 'supreme_apollo_supernova' ? 0.34 : 0.26;

    if (Math.random() < beamChance) {
      const scaled = (
        (fighter.strength * 0.36) + (fighter.speed * 0.34)
      ) * PANTHEON_APOLLO_SOLAR_BEAM_DAMAGE_MULT;

      const beamDamage = computeDivineDirectDamage(
        Math.max(4, Math.round(scaled)),
        fighter,
        opponent,
      );

      const appliedDamage = Math.min(opponent.hp, beamDamage);

      opponent.hp -= appliedDamage;

      fightData.steps.push({
        a: StepType.Hit,
        f: fighter.index,
        t: opponent.index,
        d: appliedDamage,
        dv: 'apollo_solar_beam',
      });

      if (fighter.hp > 0 && fighter.hp < fighter.maxHp) {
        const rawHeal = applyHealingBonus(
          Math.max(1, Math.round((dealt + appliedDamage) * 0.05)),
          fighter,
        );

        const heal = Math.min(rawHeal, fighter.maxHp - fighter.hp);

        if (heal > 0) {
          healFighter(fighter, heal);
          fightData.steps.push({
            a: StepType.Regeneration,
            f: fighter.index,
            h: heal,
            dv: 'apollo_solar_beam',
          });
        }
      }
    }
  }

  // Gaia Primordial Roots eruption on attack: nature damage + evasion/speed debuff.
  if (
    opponent.hp > 0
    && fighter.type === 'brute'
    && (
      attackerSkills?.has('gaia_earth_roots')
      || fighter.activeSupremeId === 'supreme_gaia_worldtree'
    )
  ) {
    const rootsChance = fighter.activeSupremeId === 'supreme_gaia_worldtree' ? 0.3 : 0.24;

    if (Math.random() < rootsChance) {
      const scaled = (fighter.strength * 0.3) + (fighter.maxHp * 0.035);

      const rootsDamage = computeDivineDirectDamage(
        Math.max(4, Math.round(scaled)),
        fighter,
        opponent,
      );

      const appliedDamage = Math.min(opponent.hp, rootsDamage);

      opponent.hp -= appliedDamage;
      opponent.gaiaRootedTurns = 2;

      fightData.steps.push({
        a: StepType.Hit,
        f: fighter.index,
        t: opponent.index,
        d: appliedDamage,
        dv: 'gaia_roots',
      });
    }
  }

  // Poseidon Abyssal Tsunami on attack: hits ALL living enemies simultaneously.
  if (
    fighter.hp > 0
    && fighter.type === 'brute'
    && (
      attackerSkills?.has('poseidon_maelstrom_king')
      || fighter.activeSupremeId === 'supreme_poseidon_leviathan'
    )
  ) {
    const waveChance = fighter.activeSupremeId === 'supreme_poseidon_leviathan' ? 0.3 : 0.22;

    if (Math.random() < waveChance) {
      const livingEnemies = fightData.fighters.filter(
        (f) => f.team !== fighter.team && f.hp > 0 && !f.arrivesAtInitiative,
      );

      if (livingEnemies.length > 0) {
        const scaled = (fighter.agility * 0.42) + (fighter.speed * 0.28);
        const baseWave = Math.max(4, Math.round(scaled));

        for (const enemy of livingEnemies) {
          const waveDamage = computeDivineDirectDamage(baseWave, fighter, enemy);
          const appliedDamage = Math.min(enemy.hp, waveDamage);

          if (appliedDamage <= 0) {
            continue;
          }

          enemy.hp -= appliedDamage;

          if (
            attackerSkills?.has('poseidon_crushing_wave')
            || fighter.activeSupremeId === 'supreme_poseidon_leviathan'
          ) {
            enemy.initiative += 0.18;
          }

          fightData.steps.push({
            a: StepType.Hit,
            f: fighter.index,
            t: enemy.index,
            d: appliedDamage,
            dv: 'poseidon_tidal_wave',
          });
        }
      }
    }
  }

  // Zeus Avatar / Supreme counter-lightning when struck.
  if (
    opponent.hp > 0
    && fighter.hp > 0
    && opponent.type === 'brute'
    && (defenderSkills?.has('zeus_olympus_avatar') || opponent.activeSupremeId === 'supreme_zeus_wrath')
  ) {
    const counterChance = opponent.activeSupremeId === 'supreme_zeus_wrath' ? 0.3 : 0.22;

    if (Math.random() < counterChance) {
      const scaled = (opponent.strength * 0.35) + (opponent.speed * 0.3);

      const boltDamage = computeDivineDirectDamage(
        Math.max(4, Math.round(scaled)),
        opponent,
        fighter,
      );

      const appliedDamage = Math.min(fighter.hp, boltDamage);

      fighter.hp -= appliedDamage;

      const canParalyze = (
        fighter.hp > 0
        && !fighter.paralyzedTurns
        && !fighter.paralysisImmunityTurns
      );

      if (canParalyze) {
        fighter.paralyzedTurns = 1;
      }

      fightData.steps.push({
        a: StepType.Hit,
        f: opponent.index,
        t: fighter.index,
        d: appliedDamage,
        dv: 'zeus_lightning_counter',
        ...(canParalyze ? { p: 1 } : {}),
      });
    }
  }

  // Poseidon Riptide tidal counterattack when struck.
  if (
    opponent.hp > 0
    && fighter.hp > 0
    && opponent.type === 'brute'
    && (defenderSkills?.has('poseidon_riptide') || opponent.activeSupremeId === 'supreme_poseidon_leviathan')
  ) {
    const waveChance = opponent.activeSupremeId === 'supreme_poseidon_leviathan' ? 0.35 : 0.22;

    if (Math.random() < waveChance) {
      const livingEnemies = fightData.fighters.filter(
        (f) => f.team !== opponent.team && f.hp > 0 && !f.arrivesAtInitiative,
      );

      const scaled = (opponent.agility * 0.45) + (opponent.speed * 0.25);
      const baseWave = Math.max(3, Math.round(scaled));

      for (const enemy of livingEnemies) {
        const waveDamage = computeDivineDirectDamage(baseWave, opponent, enemy);
        const appliedDamage = Math.min(enemy.hp, waveDamage);

        if (appliedDamage <= 0) {
          continue;
        }

        enemy.hp -= appliedDamage;

        if (
          defenderSkills?.has('poseidon_crushing_wave')
          || opponent.activeSupremeId === 'supreme_poseidon_leviathan'
        ) {
          enemy.initiative += 0.18;
        }

        fightData.steps.push({
          a: StepType.Hit,
          f: opponent.index,
          t: enemy.index,
          d: appliedDamage,
          dv: 'poseidon_tidal_wave',
        });
      }
    }
  }
};

/**
 * Resolves Ares stacking bleed ticks and decrements timed divine debuffs at end of turn.
 */
export const tickDivineEndOfTurnEffects = ({
  fightData,
  fighter,
}: {
  fightData: DetailedFight;
  fighter: DetailedFighter;
}): void => {
  if (!fightData.pantheon?.enabled || fightData.loser || fighter.hp <= 0) {
    return;
  }

  if (fighter.hadesWeakenedTurns && fighter.hadesWeakenedTurns > 0) {
    fighter.hadesWeakenedTurns -= 1;
  }

  if (fighter.gaiaRootedTurns && fighter.gaiaRootedTurns > 0) {
    fighter.gaiaRootedTurns -= 1;
  }

  if (fighter.aresBleedStacks && fighter.aresBleedStacks > 0) {
    const source = fightData.fighters.find((f) => f.index === fighter.aresBleedSource)
      ?? fightData.fighters.find((f) => f.team !== fighter.team && f.hp > 0);

    if (source) {
      const perStackPct = source.unlockedDivineSkillIds?.has('ares_warlord_frenzy')
        ? 0.025
        : 0.015;

      const rawBleed = Math.max(
        1,
        Math.ceil(fighter.maxHp * perStackPct * fighter.aresBleedStacks),
      );

      // Bleed ignores Armor but is reduced by universal Damage Resistance %.
      const resistedBleed = applyPantheonUniversalDamageReduction(rawBleed, fighter);
      const bleedDamage = Math.min(fighter.hp, resistedBleed);

      fighter.hp -= bleedDamage;
      fightData.steps.push({
        a: StepType.Hit,
        f: source.index,
        t: fighter.index,
        d: bleedDamage,
        dv: 'aresBleed',
      });
    }

    fighter.aresBleedStacks -= 1;

    if (fighter.aresBleedStacks <= 0) {
      fighter.aresBleedStacks = 0;
      fighter.aresBleedSource = undefined;
    }
  }
};

export const applyHadesSoulSiphon = ({
  fightData,
  source,
  poisonDamage,
  healFighter,
}: {
  fightData: DetailedFight;
  source: DetailedFighter;
  poisonDamage: number;
  healFighter: (target: DetailedFighter, amount: number) => void;
}): void => {
  if (
    !fightData.pantheon?.enabled
    || poisonDamage <= 0
    || source.hp <= 0
    || source.hp >= source.maxHp
  ) {
    return;
  }

  if (
    !source.unlockedDivineSkillIds?.has('hades_soul_siphon')
    && source.activeSupremeId !== 'supreme_hades_reaper'
  ) {
    return;
  }

  const ratio = source.activeSupremeId === 'supreme_hades_reaper' ? 0.65 : 0.5;
  const rawHeal = applyHealingBonus(Math.max(1, Math.floor(poisonDamage * ratio)), source);
  const heal = Math.min(rawHeal, source.maxHp - source.hp);

  if (heal > 0) {
    healFighter(source, heal);
    fightData.steps.push({
      a: StepType.Regeneration,
      f: source.index,
      h: heal,
      dv: 'hadesSiphon',
    });
  }
};
