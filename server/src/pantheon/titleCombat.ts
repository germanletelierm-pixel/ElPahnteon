import { getPantheonTitleById, PANTHEON_MAX_ARMOR_CAP } from '@labrute/core';
import type { DetailedFighter } from '../utils/fight/generateFight.js';

const getTempo = (speed: number) => 0.10 + (20 / Math.max(1, 10 + (speed * 1.5))) * 0.90;

export const getValidatedEquippedTitle = (brute: {
  equippedTitle: string | null;
  unlockedTitles: readonly string[];
}): string | null => {
  if (!brute.equippedTitle) {
    return null;
  }

  return brute.unlockedTitles.includes(brute.equippedTitle)
    ? brute.equippedTitle
    : null;
};

/**
 * Applies percentage combat bonuses from the brute's equipped Pantheon Title.
 * Called strictly inside `if (pantheon?.enabled)` so legacy golden hashes stay unchanged.
 */
export const applyTitlePreCombatToBrute = (
  fighter: DetailedFighter,
  titleId: string | null | undefined,
): void => {
  const title = getPantheonTitleById(titleId);

  if (!title) {
    return;
  }

  const { bonuses } = title;

  if (bonuses.hpPct) {
    const mult = 1 + (bonuses.hpPct / 100);

    fighter.maxHp = Math.max(1, Math.round(fighter.maxHp * mult));
    fighter.hp = fighter.maxHp;
  }

  if (bonuses.strengthPct) {
    const mult = 1 + (bonuses.strengthPct / 100);

    fighter.strength = Math.max(1, Math.round(fighter.strength * mult));
  }

  if (bonuses.agilityPct) {
    fighter.agility = Math.max(1, Math.round(fighter.agility * (1 + (bonuses.agilityPct / 100))));
  }

  if (bonuses.speedPct) {
    fighter.speed = Math.max(1, Math.round(fighter.speed * (1 + (bonuses.speedPct / 100))));
    fighter.tempo = getTempo(fighter.speed);
  }

  if (bonuses.critChancePct) {
    fighter.criticalChance = Math.min(0.95, fighter.criticalChance + (bonuses.critChancePct / 100));
  }

  if (bonuses.armorPct) {
    fighter.armor = Math.min(PANTHEON_MAX_ARMOR_CAP, fighter.armor + (bonuses.armorPct / 100));
  }
};

/**
 * Applies pet stats percentage synergy from the owner's equipped Pantheon Title.
 */
export const applyTitlePreCombatToPet = (
  petFighter: DetailedFighter,
  titleId: string | null | undefined,
): void => {
  const title = getPantheonTitleById(titleId);

  if (!title?.bonuses.petStatsPct) {
    return;
  }

  const mult = 1 + (title.bonuses.petStatsPct / 100);

  petFighter.maxHp = Math.max(1, Math.round(petFighter.maxHp * mult));
  petFighter.hp = petFighter.maxHp;
  petFighter.strength = Math.max(1, Math.round(petFighter.strength * mult));
  petFighter.agility = Math.max(1, Math.round(petFighter.agility * mult));
  petFighter.speed = Math.max(1, Math.round(petFighter.speed * mult));
  petFighter.tempo = getTempo(petFighter.speed);
  petFighter.baseDamage = Math.max(1, Math.round(petFighter.baseDamage * mult));
};
