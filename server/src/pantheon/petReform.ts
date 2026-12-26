import {
  BrutePetProgress,
  clampPetLevel,
  clampPetStars,
  entries,
  getPetLevelStatMultiplier,
  getPetStarMultipliers,
  getPetVisualScale,
  PANTHEON_PET_LIMITS,
  PantheonFightMode,
} from '@labrute/core';

export const toPetStarsMap = (
  rows: readonly Pick<BrutePetProgress, 'pet' | 'stars'>[] | undefined,
): Partial<Record<PetName, number>> => {
  const map: Partial<Record<PetName, number>> = {};

  if (!rows) {
    return map;
  }

  for (const row of rows) {
    map[row.pet] = clampPetStars(row.stars);
  }

  return map;
};

import { PetName } from '@labrute/prisma';
import { DetailedFight, DetailedFighter } from '../utils/fight/generateFight.js';

// Caps the active pets for a brute according to the fight mode (1v1:3, 2v2:2, 4v4:1, 15v15:0).
export const selectPetsForMode = (
  brutePets: Partial<Record<PetName, number>>,
  mode: PantheonFightMode,
): Array<[PetName, number]> => {
  const limit = PANTHEON_PET_LIMITS[mode];

  if (limit <= 0) {
    return [];
  }

  return entries(brutePets).slice(0, limit);
};

const getPetTempo = (speed: number) => (
  0.10 + (20 / Math.max(1, 10 + (speed * 1.5))) * 0.90
);

// Scales pet combat stats linearly (levels 1-50), multiplies by Ascension Stars (1★-20★),
// applies visual size milestones (15/30/45), and anchors initiative/tempo to the owner
// so pets keep attacking at high levels (e.g. Lv 1000).
export const applyPetLevelScaling = (
  petFighter: DetailedFighter,
  level: number,
  owner?: DetailedFighter,
  stars = 1,
): DetailedFighter => {
  const clampedLevel = clampPetLevel(level);
  const clampedStars = clampPetStars(stars);
  const multiplier = getPetLevelStatMultiplier(clampedLevel);
  const starMult = getPetStarMultipliers(petFighter.name as PetName, clampedStars);
  const scale = getPetVisualScale(clampedLevel);
  const maxHp = Math.max(1, Math.round(petFighter.maxHp * multiplier * starMult.hp));

  petFighter.level = clampedLevel;
  petFighter.size = scale;
  petFighter.maxHp = maxHp;
  petFighter.hp = maxHp;
  petFighter.strength = Math.max(1, Math.round(petFighter.strength * multiplier * starMult.damage));
  petFighter.agility = Math.max(1, Math.round(petFighter.agility * multiplier * starMult.agility));
  petFighter.baseDamage = Math.max(
    1,
    Math.round(petFighter.baseDamage * multiplier * starMult.damage),
  );

  if (owner) {
    const levelProgress = (clampedLevel - 1) / 49;
    const ownerSpeedSynergy = Math.floor(owner.speed * (0.20 + (0.35 * levelProgress)));

    const scaledSpeed = Math.max(
      8,
      Math.round(
        ((petFighter.speed * multiplier) + ownerSpeedSynergy) * starMult.speed,
      ),
    );

    const rawPetTempo = getPetTempo(scaledSpeed);
    const initiativeOffset = Math.max(0.06, Math.min(0.45, petFighter.initiative));

    petFighter.speed = scaledSpeed;
    petFighter.tempo = Math.min(rawPetTempo, Math.max(0.14, owner.tempo * 1.45));
    petFighter.initiative = owner.initiative + initiativeOffset;
  } else {
    petFighter.speed = Math.max(1, Math.round(petFighter.speed * multiplier * starMult.speed));
    petFighter.tempo = getPetTempo(petFighter.speed);
  }

  return petFighter;
};

// In Pantheon Combat 2.0, living pets keep the team fighting (enabling post-mortem wins).
export const hasLivingTeamUnit = (
  fightData: Pick<DetailedFight, 'fighters'>,
  team: 'L' | 'R',
): boolean => fightData.fighters.some(
  (fighter) => fighter.team === team && fighter.hp > 0 && !fighter.eaten,
);

// Resolves the canonical primary fighter (non-backup brute or boss) representing a team.
export const findTeamPrimaryFighterId = (
  fightData: Pick<DetailedFight, 'fighters'>,
  team: 'L' | 'R',
): string | null => {
  const primary = fightData.fighters.find(
    (fighter) => fighter.team === team && !fighter.master && (fighter.type === 'brute' || fighter.type === 'boss'),
  );

  return primary?.id ?? null;
};
