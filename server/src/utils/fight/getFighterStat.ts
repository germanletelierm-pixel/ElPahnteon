import {
  BASE_FIGHTER_STATS, FighterStat,
  FightStat, getSkillScaledStat, getWeaponScaledStat,
  getPantheonWeaponRarityId,
  scalePantheonWeaponStatModifier,
  WeaponType,
} from '@labrute/core';
import { SkillName } from '@labrute/prisma';
import { DetailedFighter } from './generateFight.js';

const getPantheonWeaponStat = (
  chaos: boolean,
  fighter: DetailedFighter,
  stat: FighterStat,
  precision?: number,
): number => {
  if (!fighter.activeWeapon) {
    return 0;
  }

  const raw = getWeaponScaledStat(chaos, fighter.activeWeapon, stat, precision);

  // Only scale negative weapon penalties in Pantheon Combat 2.0 (preserving legacy hashes).
  if (!fighter.pantheonWeaponItems || stat === 'tempo') {
    return raw;
  }

  const meta = fighter.pantheonWeaponItems[fighter.activeWeapon.name];
  const rarity = meta?.rarity ?? getPantheonWeaponRarityId(fighter.activeWeapon.name);

  return scalePantheonWeaponStatModifier(raw, rarity);
};

export const getFighterStat = (
  chaos: boolean,
  fighter: DetailedFighter,
  stat: FighterStat,
  onlyStat?: 'fighter' | 'weapon',
) => {
  // Special case for dexterity as it only exists on weapons
  if (stat === 'dexterity') {
    if (onlyStat === 'fighter') {
      return 0;
    }

    if (fighter.activeWeapon) {
      const weaponStat = getPantheonWeaponStat(chaos, fighter, stat);

      // BODYBUILDER
      if (fighter.bodybuilder && fighter.activeWeapon.types.includes(WeaponType.HEAVY)) {
        return weaponStat
          + getSkillScaledStat(chaos, fighter.skills[SkillName.bodybuilder], FightStat.DEXTERITY, 'percent');
      }

      return weaponStat;
    }

    return fighter.type === 'brute' ? BASE_FIGHTER_STATS[stat] : 0;
  }

  // Special case for tempo as it's either weapon or base
  if (stat === 'tempo') {
    if (fighter.activeWeapon) {
      return getWeaponScaledStat(chaos, fighter.activeWeapon, stat, 2);
    }

    return BASE_FIGHTER_STATS[stat];
  }

  let total = onlyStat === 'weapon' ? 0 : fighter[stat];

  if (onlyStat !== 'fighter') {
    if (fighter.activeWeapon) {
      total += getPantheonWeaponStat(chaos, fighter, stat, 2);
    } else if (stat !== FightStat.CRITICAL_DAMAGE && stat !== FightStat.CRITICAL_CHANCE) {
      // Ignore crit stats are they are already handled in getFighters
      let baseStat = 0;

      if (fighter.type === 'brute') {
        baseStat = BASE_FIGHTER_STATS[stat];
      } else if (fighter.type === 'boss') {
        baseStat = fighter[stat];
      }

      total += baseStat;
    }
  }

  return total;
};
