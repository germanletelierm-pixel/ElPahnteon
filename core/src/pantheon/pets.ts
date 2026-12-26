import type { PetName } from '@labrute/prisma';
import type { BrutePetProgress } from './combat.js';

export const PANTHEON_PET_MIN_STARS = 1;

export const PANTHEON_PET_MAX_STARS = 20;

export type PantheonAscendPetResponse = {
  pet: PetName;
  stars: number;
  maxStars: number;
  goldCost: number;
  userGold: number;
  brutePets: BrutePetProgress[];
};

export const clampPetStars = (stars: number | null | undefined): number => {
  if (typeof stars !== 'number' || !Number.isFinite(stars)) {
    return PANTHEON_PET_MIN_STARS;
  }

  return Math.max(
    PANTHEON_PET_MIN_STARS,
    Math.min(PANTHEON_PET_MAX_STARS, Math.floor(stars)),
  );
};

/**
 * Progressive Gold cost for ascending a pet directly from `currentStars` to `currentStars + 1`.
 * Returns 0 once the pet has reached the 20★ cap.
 */
export const getPetStarAscendGoldCost = (currentStars: number | null | undefined): number => {
  const clamped = clampPetStars(currentStars);

  if (clamped >= PANTHEON_PET_MAX_STARS) {
    return 0;
  }

  const s = clamped - 1;

  return Math.round(150 + (s * 95) + ((s ** 2) * 18));
};

export type PantheonPetStarMultipliers = {
  hp: number;
  damage: number;
  agility: number;
  speed: number;
};

/**
 * Computes Ascension Star multipliers (1★ to 20★).
 * Every pet gains substantial HP, attack, agility, and speed per star above 1.
 * The Bear receives extra tank/juggernaut scaling so a 20★ Bear feels truly formidable.
 */
export const getPetStarMultipliers = (
  petName: PetName,
  stars: number | null | undefined,
): PantheonPetStarMultipliers => {
  const clamped = clampPetStars(stars);
  const bonusStars = clamped - 1;

  if (bonusStars <= 0) {
    return {
      hp: 1,
      damage: 1,
      agility: 1,
      speed: 1,
    };
  }

  if (petName === 'bear') {
    return {
      hp: 1 + (bonusStars * 0.10),
      damage: 1 + (bonusStars * 0.085),
      agility: 1 + (bonusStars * 0.04),
      speed: 1 + (bonusStars * 0.035),
    };
  }

  if (petName === 'panther') {
    return {
      hp: 1 + (bonusStars * 0.075),
      damage: 1 + (bonusStars * 0.075),
      agility: 1 + (bonusStars * 0.065),
      speed: 1 + (bonusStars * 0.055),
    };
  }

  // Dogs (dog1 / dog2 / dog3)
  return {
    hp: 1 + (bonusStars * 0.075),
    damage: 1 + (bonusStars * 0.07),
    agility: 1 + (bonusStars * 0.055),
    speed: 1 + (bonusStars * 0.05),
  };
};
