import {
  aggregatePantheonGodBonuses,
  BrutePetProgress,
  clampPetLevel,
  clampPetStars,
  computePantheonBalancedPetCombatStats,
  entries,
  ExtraTieredSkillData,
  getPantheonTitleById,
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

// VP-5: Computes bounded additive pet combat stats directly from the owner's FINAL stats
// (no runaway multiplicative cascade), applies visual size milestones (15/30/45), and keeps
// initiative/tempo responsive so pets stay active at all levels including Lv. 1000.
export const applyPetLevelScaling = (
  petFighter: DetailedFighter,
  level: number,
  owner?: DetailedFighter,
  stars = 1,
  equippedTitle?: string | null,
): DetailedFighter => {
  const clampedLevel = clampPetLevel(level);
  const clampedStars = clampPetStars(stars);
  const scale = getPetVisualScale(clampedLevel);

  petFighter.level = clampedLevel;
  petFighter.size = scale;

  const ownerMaxHp = owner?.maxHp ?? petFighter.maxHp * 4;
  const ownerStrength = owner?.strength ?? petFighter.strength * 2;
  const ownerAgility = owner?.agility ?? petFighter.agility * 2;
  const ownerSpeed = owner?.speed ?? petFighter.speed * 2;

  const packLeaderTier = owner?.skills?.packLeader?.tier ?? 0;

  const packLeaderBonusPct = packLeaderTier > 0
    ? Math.round((ExtraTieredSkillData.packLeader?.[packLeaderTier - 1] ?? 0) * 100)
    : 0;

  const divinePetBonusesPct = owner?.divineProfile
    ? aggregatePantheonGodBonuses(owner.divineProfile.godLevels, {
      isGodState: owner.divineProfile.isGodState,
      isFallenGod: owner.divineProfile.isFallenGod,
      supremeSkill: owner.divineProfile.supremeSkill,
      godUnlockedNodes: owner.divineProfile.godUnlockedNodes,
    }).petBonusesPct
    : undefined;

  const titlePetStatsPct = getPantheonTitleById(equippedTitle)?.bonuses.petStatsPct ?? 0;

  const balanced = computePantheonBalancedPetCombatStats({
    ownerMaxHp,
    ownerStrength,
    ownerAgility,
    ownerSpeed,
    petName: petFighter.name as PetName,
    petLevel: clampedLevel,
    petStars: clampedStars,
    packLeaderBonusPct,
    divinePetBonusesPct,
    titlePetStatsPct,
  });

  petFighter.maxHp = balanced.hp;
  petFighter.hp = balanced.hp;
  petFighter.strength = balanced.strength;
  petFighter.agility = balanced.agility;
  petFighter.baseDamage = balanced.baseDamage;
  petFighter.speed = balanced.speed;

  if (owner) {
    const initiativeOffset = Math.max(0.06, Math.min(0.45, petFighter.initiative));

    petFighter.tempo = Math.min(
      getPetTempo(balanced.speed),
      Math.max(0.14, owner.tempo * (petFighter.name === 'bear' ? 1.35 : 1.05)),
    );
    petFighter.initiative = owner.initiative + initiativeOffset;
  } else {
    petFighter.tempo = getPetTempo(balanced.speed);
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
