import {
  ExtraTieredSkillData,
  getPantheonExtraSkillBonus,
  getStoneSkinCritReduction,
  getVenomBladePoisonPct,
  PANTHEON_MAX_ARMOR_CAP,
  PANTHEON_MAX_BLOCK_CAP,
  PANTHEON_MAX_EVASION_CAP,
  StepType,
} from '@labrute/core';
import { SkillName } from '@labrute/prisma';
import type { DetailedFight, DetailedFighter } from '../utils/fight/generateFight.js';

const VENOM_BLADE_POISON_PCT = 0.04;

/**
 * Applies Pantheon-only Lv 2/3 scaling for skills that originally had flat boolean effects.
 * Called strictly inside `if (pantheon?.enabled)` so legacy golden hashes stay unchanged.
 */
export const applyPantheonExtraSkillScaling = (fighter: DetailedFighter): void => {
  for (const skill of Object.values(fighter.skills)) {
    if (!skill) {
      continue;
    }

    const bonus = getPantheonExtraSkillBonus(skill.name, skill.tier);

    if (!bonus) {
      continue;
    }

    if (bonus.blockPct) {
      fighter.block = Math.min(PANTHEON_MAX_BLOCK_CAP, fighter.block + (bonus.blockPct / 100));
    }

    if (bonus.counterPct) {
      fighter.counter += bonus.counterPct / 100;
    }

    if (bonus.reversalPct) {
      fighter.reversal += bonus.reversalPct / 100;
    }

    if (bonus.comboPct) {
      fighter.combo += bonus.comboPct / 100;
    }

    if (bonus.evasionPct) {
      fighter.evasion = Math.min(
        PANTHEON_MAX_EVASION_CAP,
        fighter.evasion + (bonus.evasionPct / 100),
      );
    }

    if (bonus.initiativeFlat) {
      fighter.initiative -= bonus.initiativeFlat / 100;
    }

    if (bonus.armorPct) {
      fighter.armor = Math.min(PANTHEON_MAX_ARMOR_CAP, fighter.armor + (bonus.armorPct / 100));
    }

    if (bonus.accuracyPct) {
      fighter.accuracy += bonus.accuracyPct / 100;
    }

    if (bonus.deflectPct) {
      fighter.deflect += bonus.deflectPct / 100;
    }

    if (bonus.disarmPct) {
      fighter.disarm += bonus.disarmPct / 100;
    }

    if (bonus.weaponGripPct) {
      fighter.weaponGrip += bonus.weaponGripPct / 100;
    }

    if (bonus.healingPct) {
      fighter.pantheonHealingBonusPct = (fighter.pantheonHealingBonusPct ?? 0) + bonus.healingPct;
    }
  }
};

export const applyPackLeaderToPet = (
  owner: DetailedFighter,
  pet: DetailedFighter,
): void => {
  const packLeader = owner.skills[SkillName.packLeader];

  if (!packLeader) {
    return;
  }

  const bonus = ExtraTieredSkillData[SkillName.packLeader]?.[packLeader.tier - 1] ?? 0;

  if (bonus <= 0) {
    return;
  }

  const multiplier = 1 + bonus;

  pet.maxHp = Math.max(1, Math.round(pet.maxHp * multiplier));
  pet.hp = pet.maxHp;
  pet.strength = Math.max(1, Math.round(pet.strength * multiplier));
  pet.baseDamage = Math.max(1, Math.round(pet.baseDamage * multiplier));
};

export const adjustCriticalChanceForPantheonSkills = (
  baseCritChance: number,
  opponent: DetailedFighter,
): number => {
  const stoneSkin = opponent.skills[SkillName.stoneSkin];

  if (!stoneSkin) {
    return baseCritChance;
  }

  const { critChanceReduction } = getStoneSkinCritReduction(stoneSkin.tier);

  return Math.max(0, baseCritChance - critChanceReduction);
};

export const applyPantheonSkillDamageModifiers = ({
  damage,
  criticalHit,
  fighter,
  opponent,
}: {
  damage: number;
  criticalHit: boolean;
  fighter: DetailedFighter;
  opponent: DetailedFighter;
}): number => {
  let result = damage;

  // Executioner: +25% / +32% / +40% bonus damage when target is below 30% HP.
  const executioner = fighter.skills[SkillName.executioner];

  if (executioner && opponent.hp < opponent.maxHp * 0.3) {
    const bonus = ExtraTieredSkillData[SkillName.executioner]?.[executioner.tier - 1] ?? 0;

    result = Math.floor(result * (1 + bonus));
  }

  // Stone Skin: reduce critical hit damage taken.
  const stoneSkin = opponent.skills[SkillName.stoneSkin];

  if (stoneSkin && criticalHit) {
    const { critDamageReduction } = getStoneSkinCritReduction(stoneSkin.tier);

    result = Math.floor(result * (1 - critDamageReduction));
  }

  // Iron Will: damage taken reduction when below 40% HP.
  const ironWill = opponent.skills[SkillName.ironWill];

  if (ironWill && opponent.hp < opponent.maxHp * 0.4) {
    const reduction = ExtraTieredSkillData[SkillName.ironWill]?.[ironWill.tier - 1] ?? 0;

    result = Math.floor(result * (1 - reduction));
  }

  return Math.max(1, result);
};

export const applyPantheonSkillOnHitEffects = ({
  fightData,
  fighter,
  opponent,
  dealt,
  thrown,
  source,
  healFighter,
}: {
  fightData: DetailedFight;
  fighter: DetailedFighter;
  opponent: DetailedFighter;
  dealt: number;
  thrown?: boolean;
  source?: string;
  healFighter: (fighter: DetailedFighter, amount: number) => void;
}): void => {
  if (!fightData.pantheon?.enabled || source === 'poison' || dealt <= 0) {
    return;
  }

  // Bloodlust: lifesteal percentage of damage dealt on non-poison attacks.
  const bloodlust = fighter.skills[SkillName.bloodlust];

  if (bloodlust && fighter.hp > 0 && fighter.hp < fighter.maxHp) {
    const ratio = ExtraTieredSkillData[SkillName.bloodlust]?.[bloodlust.tier - 1] ?? 0.12;
    const healMult = 1 + ((fighter.pantheonHealingBonusPct ?? 0) / 100);
    const rawHeal = Math.max(1, Math.floor(dealt * ratio * healMult));
    const heal = Math.min(rawHeal, fighter.maxHp - fighter.hp);

    if (heal > 0) {
      healFighter(fighter, heal);
      fightData.steps.push({
        a: StepType.Regeneration,
        f: fighter.index,
        h: heal,
      });
    }
  }

  // Venom Blade: weapon melee strikes poison the target for 2-3 turns.
  const venomBlade = fighter.skills[SkillName.venomBlade];

  if (
    venomBlade
    && fighter.activeWeapon
    && !thrown
    && !source
    && opponent.hp > 0
  ) {
    const turns = ExtraTieredSkillData[SkillName.venomBlade]?.[venomBlade.tier - 1] ?? 2;
    const poisonPct = getVenomBladePoisonPct(venomBlade.tier);

    opponent.pantheonPoisonTurns = Math.max(opponent.pantheonPoisonTurns ?? 0, turns);
    opponent.pantheonPoisonSource = fighter.index;
    opponent.pantheonPoisonPct = Math.max(opponent.pantheonPoisonPct ?? 0, poisonPct);
  }
};

export const tickPantheonTimedPoison = ({
  fightData,
  fighter,
  applyDamage,
}: {
  fightData: DetailedFight;
  fighter: DetailedFighter;
  applyDamage: (source: DetailedFighter, target: DetailedFighter, damage: number) => void;
}): void => {
  if (!fightData.pantheon?.enabled || fightData.loser || fighter.hp <= 0) {
    return;
  }

  if (!fighter.pantheonPoisonTurns || fighter.pantheonPoisonTurns <= 0) {
    return;
  }

  const source = fightData.fighters.find((f) => f.index === fighter.pantheonPoisonSource)
    ?? fightData.fighters.find((f) => f.team !== fighter.team && f.hp > 0);

  if (!source) {
    fighter.pantheonPoisonTurns = 0;

    return;
  }

  const pct = fighter.pantheonPoisonPct ?? VENOM_BLADE_POISON_PCT;
  const poisonDamage = Math.max(1, Math.ceil(fighter.maxHp * pct));

  fighter.pantheonPoisonTurns -= 1;

  if (fighter.pantheonPoisonTurns <= 0) {
    fighter.pantheonPoisonTurns = 0;
    fighter.pantheonPoisonSource = undefined;
    fighter.pantheonPoisonPct = undefined;
  }

  applyDamage(source, fighter, poisonDamage);
};
