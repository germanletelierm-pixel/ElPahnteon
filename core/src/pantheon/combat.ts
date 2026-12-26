import type {
  GodName, ItemRarity, PetName, WeaponName,
} from '@labrute/prisma';
import { ExtraTieredSkillData } from '../brute/skills.js';
import { pets } from '../brute/pets.js';
import { getPetScaledStat } from '../brute/scaledStat.js';
import type { CalculatedBrute } from '../types.js';
import type {
  BrutePantheonCombatProfile,
  PantheonAggregatedBonuses,
} from './gods.js';
import { clampPetStars, getPetStarMultipliers } from './pets.js';
import { getPantheonTitleById } from './titles.js';

export const PANTHEON_FIGHT_COOLDOWN_MS = 5000;

export const PANTHEON_MAX_BELT_WEAPONS = 12;

export const PANTHEON_FIGHT_SPEEDS = [1, 2, 3] as const;

export type PantheonFightSpeed = typeof PANTHEON_FIGHT_SPEEDS[number];

export const PANTHEON_PET_LIMITS = {
  '1v1': 3,
  '2v2': 2,
  '4v4': 1,
  '15v15': 0,
} as const;

export type PantheonFightMode = keyof typeof PANTHEON_PET_LIMITS;

export const PANTHEON_PET_MIN_LEVEL = 1;

export const PANTHEON_PET_MAX_LEVEL = 50;

export const PANTHEON_PET_WIN_XP = 2;

export const PANTHEON_PET_LOSS_XP = 1;

export type BrutePetProgress = {
  pet: PetName;
  level: number;
  xp: number;
  stars?: number;
};

export type PantheonUpdateWeaponBeltResponse = {
  weaponBelt: WeaponName[];
};

export type PantheonTrainingDummySummary = {
  totalDamage: number;
  hits: number;
  crits: number;
  maxHit: number;
  turns: number;
};

export type PantheonTrainingDummyResponse = {
  fight: {
    winnerId: string | null;
    loserId: string | null;
    winner: string;
    loser: string;
    fighters: string;
    steps: string;
    background: string;
  };
  summary: PantheonTrainingDummySummary;
  nextFightAvailableAt?: string;
};

export type PantheonFightOptions = {
  enabled?: boolean;
  mode?: PantheonFightMode;
  beltByBruteId?: Record<string, WeaponName[]>;
  petLevelsByBruteId?: Record<string, Partial<Record<PetName, number>>>;
  petStarsByBruteId?: Record<string, Partial<Record<PetName, number>>>;
  weaponItemsByBruteId?: Record<
    string,
    Partial<Record<WeaponName, { rarity: ItemRarity; forgeLevel: number }>>
  >;
  godsByBruteId?: Record<string, BrutePantheonCombatProfile>;
  titlesByBruteId?: Record<string, string | null | undefined>;
  trainingDummy?: boolean;
};

export type PantheonGodName = GodName;

// Runtime guard shared by server validation and client playback preferences.
export const isValidFightSpeed = (value: unknown): value is PantheonFightSpeed => {
  if (typeof value !== 'number') {
    return false;
  }

  return PANTHEON_FIGHT_SPEEDS.includes(value as PantheonFightSpeed);
};

// Cycles playback speeds deterministically: x1 -> x2 -> x3 -> x1.
export const getNextFightSpeed = (current: number): PantheonFightSpeed => {
  if (current === 1) {
    return 2;
  }

  if (current === 2) {
    return 3;
  }

  return 1;
};

export const clampPetLevel = (level: number): number => {
  if (!Number.isFinite(level)) {
    return PANTHEON_PET_MIN_LEVEL;
  }

  const floored = Math.floor(level);

  return Math.max(PANTHEON_PET_MIN_LEVEL, Math.min(PANTHEON_PET_MAX_LEVEL, floored));
};

// Linear 2% stat growth per pet level above 1 (level 50 => 1.98x base stats).
export const getPetLevelStatMultiplier = (level: number): number => {
  const clamped = clampPetLevel(level);

  return 1 + ((clamped - 1) * 0.02);
};

// Visual growth milestones at levels 15, 30, and 45.
export const getPetVisualScale = (level: number): number => {
  const clamped = clampPetLevel(level);

  if (clamped >= 45) {
    return 1.45;
  }

  if (clamped >= 30) {
    return 1.3;
  }

  if (clamped >= 15) {
    return 1.15;
  }

  return 1;
};

/**
 * Universal damage mitigation (Damage Resistance % + Shining Divine Armor).
 * Applies to ALL incoming damage types (physical, divine, elemental, poison, bleed, piercing).
 * Strictly distinct from Armor (which reduces physical hits only).
 */
export const applyPantheonUniversalDamageReduction = (
  damage: number,
  target: {
    pantheonDamageResistPct?: number;
    shiningArmorActive?: boolean;
  },
): number => {
  if (damage <= 0) {
    return 0;
  }

  let result = damage;

  if (target.pantheonDamageResistPct && target.pantheonDamageResistPct > 0) {
    const resistFactor = Math.max(0.25, 1 - (target.pantheonDamageResistPct / 100));

    result = Math.floor(result * resistFactor);
  }

  if (target.shiningArmorActive) {
    result = Math.floor(result * 0.9);
  }

  return Math.max(1, result);
};

// Passive pet XP awarded to participating arena pets after each fight.
export const getPetFightXpReward = (won: boolean): number => (
  won ? PANTHEON_PET_WIN_XP : PANTHEON_PET_LOSS_XP
);

// Progressive XP curve to advance a pet from `level` to `level + 1` (0 at max level 50).
export const getPetXpForNextLevel = (level: number): number => {
  const clamped = clampPetLevel(level);

  if (clamped >= PANTHEON_PET_MAX_LEVEL) {
    return 0;
  }

  return Math.max(2, Math.floor(2 + ((clamped - 1) * 0.5)));
};

// Applies passive XP to a pet, carrying overflow across levels up to cap 50.
export const applyPetXpGain = (
  current: Pick<BrutePetProgress, 'level' | 'xp'>,
  xpGain: number,
): Pick<BrutePetProgress, 'level' | 'xp'> => {
  let level = clampPetLevel(current.level);
  let xp = Number.isFinite(current.xp) ? Math.max(0, Math.floor(current.xp)) : 0;

  if (level >= PANTHEON_PET_MAX_LEVEL) {
    return {
      level: PANTHEON_PET_MAX_LEVEL,
      xp: 0,
    };
  }

  const safeGain = Number.isFinite(xpGain) ? Math.max(0, Math.floor(xpGain)) : 0;

  xp += safeGain;

  while (level < PANTHEON_PET_MAX_LEVEL) {
    const needed = getPetXpForNextLevel(level);

    if (xp < needed) {
      break;
    }

    xp -= needed;
    level += 1;
  }

  if (level >= PANTHEON_PET_MAX_LEVEL) {
    return {
      level: PANTHEON_PET_MAX_LEVEL,
      xp: 0,
    };
  }

  return {
    level,
    xp,
  };
};

// Validates a requested tactical belt order against owned weapons,
// deduplicating entries and capping at PANTHEON_MAX_BELT_WEAPONS (12).
export const normalizePantheonWeaponBelt = (
  ownedWeapons: readonly WeaponName[],
  requestedOrder?: readonly WeaponName[],
): WeaponName[] => {
  const ownedSet = new Set<WeaponName>(ownedWeapons);

  const sourceOrder = requestedOrder && requestedOrder.length > 0
    ? requestedOrder
    : ownedWeapons;

  const seen = new Set<WeaponName>();
  const normalized: WeaponName[] = [];

  for (const weaponName of sourceOrder) {
    if (!ownedSet.has(weaponName) || seen.has(weaponName)) {
      continue;
    }

    seen.add(weaponName);
    normalized.push(weaponName);

    if (normalized.length >= PANTHEON_MAX_BELT_WEAPONS) {
      break;
    }
  }

  return normalized;
};

export type PantheonPetCalculatedStats = {
  hp: number;
  attack: number;
  agility: number;
  speed: number;
  initiative: number;
};

const getPetTempoForStats = (speed: number): number => (
  0.10 + ((20 / Math.max(1, 10 + (speed * 1.5))) * 0.90)
);

/**
 * Mirrors server combat scaling (petReform + packLeader + divine synergies + equipped title)
 * so the Hub Mascotas tab displays accurate real combat stats.
 */
export const calculatePantheonPetStats = ({
  brute,
  petName,
  tier = 1,
  petLevel = 1,
  petStars = 1,
  bonuses,
}: {
  brute?: Pick<
    CalculatedBrute,
    'hpValue'
    | 'strengthValue'
    | 'agilityValue'
    | 'speedValue'
    | 'skills'
    | 'equippedTitle'
    | 'pantheonBaseStats'
  >;
  petName: PetName;
  tier?: number;
  petLevel?: number;
  petStars?: number;
  bonuses?: PantheonAggregatedBonuses;
}): PantheonPetCalculatedStats => {
  const safeTier = Math.max(1, Math.min(3, Math.floor(tier))) as 1 | 2 | 3;
  const clampedLevel = clampPetLevel(petLevel);
  const clampedStars = clampPetStars(petStars);
  const multiplier = getPetLevelStatMultiplier(clampedLevel);
  const starMult = getPetStarMultipliers(petName, clampedStars);

  const petDef = {
    ...pets[petName],
    tier: safeTier,
  };

  // Match getFighters.ts: scale pets from raw pre-Pantheon owner stats so bonuses apply once.
  const rawOwner = brute?.pantheonBaseStats ?? brute;

  const ownerStats = rawOwner ?? {
    hpValue: 100,
    strengthValue: 10,
    agilityValue: 10,
    speedValue: 10,
  };

  const ownerSpeed = rawOwner
    ? Math.max(
      1,
      Math.round(rawOwner.speedValue * (1 + ((bonuses?.bruteBonusesPct.speedPct ?? 0) / 100))),
    )
    : 10;

  let hp = Math.max(
    1,
    Math.round(getPetScaledStat(false, ownerStats, petDef, 'hp') * multiplier * starMult.hp),
  );

  let strength = Math.max(
    1,
    Math.round(
      getPetScaledStat(false, ownerStats, petDef, 'strength') * multiplier * starMult.damage,
    ),
  );

  let baseDamage = Math.max(
    1,
    Math.round(
      getPetScaledStat(false, ownerStats, petDef, 'damage') * multiplier * starMult.damage,
    ),
  );

  let agility = Math.max(
    1,
    Math.round(
      getPetScaledStat(false, ownerStats, petDef, 'agility') * multiplier * starMult.agility,
    ),
  );

  const levelProgress = (clampedLevel - 1) / 49;

  const ownerSpeedSynergy = brute
    ? Math.floor(ownerSpeed * (0.20 + (0.35 * levelProgress)))
    : 0;

  let speed = Math.max(
    brute ? 8 : 1,
    Math.round(
      (getPetScaledStat(false, ownerStats, petDef, 'speed') * multiplier) + ownerSpeedSynergy,
    ) * starMult.speed,
  );

  speed = Math.max(1, Math.round(speed));

  // Pack Leader skill (+20% / tier bonus to HP and attack).
  const packLeaderTier = brute?.skills?.packLeader ?? 0;

  if (packLeaderTier > 0) {
    const packBonus = ExtraTieredSkillData.packLeader?.[packLeaderTier - 1] ?? 0;

    if (packBonus > 0) {
      const packMult = 1 + packBonus;

      hp = Math.max(1, Math.round(hp * packMult));
      strength = Math.max(1, Math.round(strength * packMult));
      baseDamage = Math.max(1, Math.round(baseDamage * packMult));
    }
  }

  // Divine pet synergies from completed tree nodes.
  const petBonus = bonuses?.petBonusesPct;

  if (petBonus) {
    hp = Math.max(1, Math.round(hp * (1 + (petBonus.hpPct / 100))));
    strength = Math.max(1, Math.round(strength * (1 + (petBonus.damagePct / 100))));
    baseDamage = Math.max(1, Math.round(baseDamage * (1 + (petBonus.damagePct / 100))));
    agility = Math.max(1, Math.round(agility * (1 + (petBonus.agilityPct / 100))));
    speed = Math.max(1, Math.round(speed * (1 + (petBonus.speedPct / 100))));
  }

  // Equipped Pantheon Title pet stats synergy.
  const titlePetPct = getPantheonTitleById(brute?.equippedTitle)?.bonuses.petStatsPct ?? 0;

  if (titlePetPct > 0) {
    const titleMult = 1 + (titlePetPct / 100);

    hp = Math.max(1, Math.round(hp * titleMult));
    strength = Math.max(1, Math.round(strength * titleMult));
    baseDamage = Math.max(1, Math.round(baseDamage * titleMult));
    agility = Math.max(1, Math.round(agility * titleMult));
    speed = Math.max(1, Math.round(speed * titleMult));
  }

  // Matches getDamage.ts melee formula: baseDamage + strength * (0.2 + baseDamage * 0.05).
  const attack = Math.max(1, Math.round(baseDamage + (strength * (0.2 + (baseDamage * 0.05)))));

  const tempo = getPetTempoForStats(speed);
  const initiative = Math.max(10, Math.round(100 / tempo));

  return {
    hp,
    attack,
    agility,
    speed,
    initiative,
  };
};
