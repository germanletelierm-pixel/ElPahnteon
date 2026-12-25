import {
  aggregatePantheonGodBonuses,
  BrutePantheonCombatProfile,
  PANTHEON_MAX_ARMOR_CAP,
  PANTHEON_PARALYSIS_IMMUNITY_TURNS,
  SkillId,
  StepType,
} from '@labrute/core';
import { GodName } from '@labrute/prisma';
import type { DetailedFight, DetailedFighter } from '../utils/fight/generateFight.js';

const getTempo = (speed: number) => 0.10 + (20 / Math.max(1, 10 + (speed * 1.5))) * 0.90;

const pctMultiplier = (pct: number) => 1 + (pct / 100);

export const serializeFighterDivineMeta = (fighter: DetailedFighter): {
  activeGod?: GodName;
  shiningArmor?: boolean;
  supremeSkill?: string;
} | undefined => {
  const activeGod = fighter.divineProfile?.activeGod ?? undefined;
  const shiningArmor = fighter.shiningArmorActive ? true : undefined;

  const supremeSkill = fighter.shiningArmorActive
    ? (fighter.activeSupremeId ?? undefined)
    : undefined;

  if (!activeGod && !shiningArmor && !supremeSkill) {
    return undefined;
  }

  return {
    ...(activeGod ? { activeGod } : {}),
    ...(shiningArmor ? { shiningArmor } : {}),
    ...(supremeSkill ? { supremeSkill } : {}),
  };
};

/**
 * Applies cumulative percentage God bonuses to a main brute fighter and initializes
 * its unlocked divine skill flags, Athena shield charges, and Shining Armor state.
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

  fighter.divineProfile = profile;
  fighter.unlockedDivineSkillIds = new Set(aggregated.unlockedSkillIds);
  fighter.shiningArmorActive = aggregated.shiningArmorActive;
  fighter.activeSupremeId = aggregated.activeSupreme?.id ?? null;

  fighter.maxHp = Math.max(1, Math.round(fighter.maxHp * pctMultiplier(bonus.hpPct)));
  fighter.hp = fighter.maxHp;
  fighter.strength = Math.max(1, Math.round(fighter.strength * pctMultiplier(bonus.strengthPct)));
  fighter.agility = Math.max(1, Math.round(fighter.agility * pctMultiplier(bonus.agilityPct)));
  fighter.speed = Math.max(1, Math.round(fighter.speed * pctMultiplier(bonus.speedPct)));
  fighter.tempo = getTempo(fighter.speed);

  fighter.armor = Math.min(PANTHEON_MAX_ARMOR_CAP, fighter.armor + (bonus.armorPct / 100));
  fighter.criticalChance = Math.min(0.95, fighter.criticalChance + (bonus.critChancePct / 100));
  fighter.criticalDamage += bonus.critDamagePct / 100;
  fighter.evasion += bonus.evasionPct / 100;
  fighter.block += bonus.blockPct / 100;
  fighter.counter += bonus.counterPct / 100;
  fighter.combo += bonus.comboPct / 100;
  fighter.accuracy += bonus.accuracyPct / 100;

  if (
    fighter.unlockedDivineSkillIds.has('athena_aegis_barrier')
    || fighter.activeSupremeId === 'supreme_athena_invictus'
  ) {
    fighter.athenaShieldCharges = 1;
    fighter.athenaShieldCooldown = 0;
  }
};

/**
 * Applies cumulative percentage God pet-synergy bonuses to an active pet.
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

  pet.unlockedDivineSkillIds = new Set(aggregated.unlockedSkillIds);
  pet.shiningArmorActive = false;
  pet.activeSupremeId = owner.activeSupremeId ?? null;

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

  // Athena Divine Shield recharge timer.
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

  // Apollo Solar Regeneration at start of turn (only for brutes).
  if (fighter.type === 'brute' && fighter.hp < fighter.maxHp) {
    if (
      skills.has('apollo_phoenix_radiance')
      && !fighter.apolloPhoenixUsed
      && fighter.hp < fighter.maxHp * 0.5
    ) {
      fighter.apolloPhoenixUsed = true;
      const rawHeal = Math.max(1, Math.ceil(fighter.maxHp * 0.12));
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
    } else if (
      skills.has('apollo_sun_grace')
      || fighter.activeSupremeId === 'supreme_apollo_supernova'
    ) {
      const pct = fighter.activeSupremeId === 'supreme_apollo_supernova' ? 0.04 : 0.025;
      const rawHeal = Math.max(1, Math.ceil(fighter.maxHp * pct));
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
  }

  return false;
};

/**
 * Adjusts outgoing/incoming damage for Ares Fury, Gaia Bark Ward, Hades Underworld Lord,
 * and Shining Divine Armor mitigation.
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
  const defenderSkills = opponent.unlockedDivineSkillIds;

  // Ares Spartan Fury: increases damage proportionally to missing HP (brute & pets).
  if (
    attackerSkills?.has('ares_berserker_rage')
    || fighter.activeSupremeId === 'supreme_ares_carnage'
  ) {
    const missingRatio = Math.max(0, 1 - (fighter.hp / Math.max(1, fighter.maxHp)));
    const maxFury = fighter.activeSupremeId === 'supreme_ares_carnage' ? 0.5 : 0.35;

    result = Math.floor(result * (1 + (missingRatio * maxFury)));
  }

  // Hades Lord of Shadows: +20% damage vs poisoned targets.
  if (
    attackerSkills?.has('hades_underworld_lord')
    && ((opponent.pantheonPoisonTurns ?? 0) > 0 || opponent.poisonedBy !== null)
  ) {
    result = Math.floor(result * 1.2);
  }

  // Gaia Living Bark / Titan Heart: % damage reduction for brute and pets.
  if (defenderSkills?.has('gaia_titan_heart')) {
    result = Math.floor(result * 0.82);
  } else if (defenderSkills?.has('gaia_bark_ward')) {
    result = Math.floor(result * 0.9);
  }

  // Shining Divine Armor (Lv 1000, active only when not Fallen God).
  if (opponent.shiningArmorActive) {
    result = Math.floor(result * 0.9);
  }

  return Math.max(1, result);
};

/**
 * Adjusts incoming hit for Athena's Divine Shield barrier before HP reduction.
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
    dv: 'athenaShield',
  });

  return Math.max(1, Math.floor(damage * (1 - absorbRatio)));
};

/**
 * Triggers Zeus Lightning (+ 1-turn paralysis), Hades Poison, Ares Bleed, Gaia Roots heal,
 * Zeus counter-lightning, and Poseidon tidal counter after a real hit lands.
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

  // Ares Blood Edge / Supreme Carnage: stacking bleed up to 4 charges.
  if (
    opponent.hp > 0
    && (attackerSkills?.has('ares_blood_edge') || fighter.activeSupremeId === 'supreme_ares_carnage')
  ) {
    opponent.aresBleedStacks = Math.min(4, (opponent.aresBleedStacks ?? 0) + 1);
    opponent.aresBleedSource = fighter.index;
  }

  // Zeus Lightning strike (+ 1-turn paralysis from node 14+ / Supreme).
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
      const boltDamage = Math.max(4, Math.round(scaled));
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
        dv: 'zeusLightning',
        ...(canParalyze ? { p: 1 } : {}),
      });
    }
  }

  // Gaia Primordial Roots / Worldtree Aegis: heal on heavy hit taken.
  if (
    opponent.hp > 0
    && opponent.hp < opponent.maxHp
    && dealt >= Math.ceil(opponent.maxHp * 0.08)
    && (defenderSkills?.has('gaia_earth_roots') || opponent.activeSupremeId === 'supreme_gaia_worldtree')
  ) {
    const pct = opponent.activeSupremeId === 'supreme_gaia_worldtree' ? 0.05 : 0.03;
    const rawHeal = Math.max(1, Math.ceil(opponent.maxHp * pct));
    const heal = Math.min(rawHeal, opponent.maxHp - opponent.hp);

    if (heal > 0) {
      healFighter(opponent, heal);
      fightData.steps.push({
        a: StepType.Regeneration,
        f: opponent.index,
        h: heal,
        dv: 'gaiaRoots',
      });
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
      const boltDamage = Math.max(4, Math.round(scaled));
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
        dv: 'zeusLightning',
        ...(canParalyze ? { p: 1 } : {}),
      });
    }
  }

  // Poseidon Riptide / Leviathan tidal counterattack when struck.
  if (
    opponent.hp > 0
    && fighter.hp > 0
    && opponent.type === 'brute'
    && (defenderSkills?.has('poseidon_riptide') || opponent.activeSupremeId === 'supreme_poseidon_leviathan')
  ) {
    const waveChance = opponent.activeSupremeId === 'supreme_poseidon_leviathan' ? 0.35 : 0.22;

    if (Math.random() < waveChance) {
      const scaled = (opponent.agility * 0.45) + (opponent.speed * 0.25);
      const waveDamage = Math.max(3, Math.round(scaled));
      const appliedDamage = Math.min(fighter.hp, waveDamage);

      fighter.hp -= appliedDamage;

      if (
        defenderSkills?.has('poseidon_crushing_wave')
        || opponent.activeSupremeId === 'supreme_poseidon_leviathan'
      ) {
        fighter.initiative += 0.18;
      }

      fightData.steps.push({
        a: StepType.Hit,
        f: opponent.index,
        t: fighter.index,
        d: appliedDamage,
        dv: 'poseidonWave',
      });
    }
  }
};

/**
 * Resolves Ares stacking bleed ticks and Hades Soul Siphon healing at the end of a fighter's turn.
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

      const bleedDamage = Math.min(fighter.hp, rawBleed);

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
  const heal = Math.min(Math.max(1, Math.floor(poisonDamage * ratio)), source.maxHp - source.hp);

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
