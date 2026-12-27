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

export type PantheonBalancedPetStatsInput = {
  ownerMaxHp: number;
  ownerStrength: number;
  ownerAgility: number;
  ownerSpeed: number;
  petName: PetName;
  petLevel: number;
  petStars?: number;
  packLeaderBonusPct?: number;
  divinePetBonusesPct?: Partial<{
    hpPct: number;
    damagePct: number;
    agilityPct: number;
    speedPct: number;
  }>;
  titlePetStatsPct?: number;
};

export type PantheonBalancedPetCombatStats = {
  hp: number;
  strength: number;
  baseDamage: number;
  agility: number;
  speed: number;
  attack: number;
  tempo: number;
  initiative: number;
};

const getPetTempoForStats = (speed: number): number => (
  0.10 + ((20 / Math.max(1, 10 + (speed * 1.5))) * 0.90)
);

/**
 * Bounded additive pet scaling relative to the owner's FINAL combat stats (VP-5).
 * Replaces runaway multiplicative cascades so pets never eclipse a Lv. 1000 God Brute:
 * - Dog 20★ (Lv. 50): ~21.5–24.5% of owner HP, ~1.15x owner speed.
 * - Panther 20★ (Lv. 50): ~31.5–34.5% of owner HP, ~1.25x owner speed.
 * - Bear 20★ (Lv. 50): ~59–63.5% of owner HP, ~0.75x owner speed (heavy tank).
 */
export const computePantheonBalancedPetCombatStats = ({
  ownerMaxHp,
  ownerStrength,
  ownerAgility,
  ownerSpeed,
  petName,
  petLevel,
  petStars = 1,
  packLeaderBonusPct = 0,
  divinePetBonusesPct,
  titlePetStatsPct = 0,
}: PantheonBalancedPetStatsInput): PantheonBalancedPetCombatStats => {
  const clampedLevel = clampPetLevel(petLevel);
  const clampedStars = clampPetStars(petStars);
  const levelProgress = (clampedLevel - 1) / (PANTHEON_PET_MAX_LEVEL - 1);
  const starProgress = (clampedStars - 1) / 19;

  const safeHp = Math.max(1, ownerMaxHp);
  const safeStr = Math.max(1, ownerStrength);
  const safeAgi = Math.max(1, ownerAgility);
  const safeSpd = Math.max(1, ownerSpeed);

  const totalHpSynergyPct = Math.max(
    0,
    packLeaderBonusPct + (divinePetBonusesPct?.hpPct ?? 0) + titlePetStatsPct,
  );

  const totalAtkSynergyPct = Math.max(
    0,
    packLeaderBonusPct + (divinePetBonusesPct?.damagePct ?? 0) + titlePetStatsPct,
  );

  const totalAgiSynergyPct = Math.max(
    0,
    (divinePetBonusesPct?.agilityPct ?? 0) + titlePetStatsPct,
  );

  const totalSpdSynergyPct = Math.max(
    0,
    (divinePetBonusesPct?.speedPct ?? 0) + titlePetStatsPct,
  );

  // Additive bounded caps keep 20★ pets strictly inside their intended role bands.
  const synergyHpAdd = Math.min(0.03, totalHpSynergyPct / 3500);
  const synergyAtkMult = 1 + Math.min(0.22, totalAtkSynergyPct / 300);
  const synergyAgiMult = 1 + Math.min(0.20, totalAgiSynergyPct / 300);
  const synergySpdAdd = Math.min(0.04, totalSpdSynergyPct / 2500);

  let hpRatio: number;
  let speedRatio: number;
  let rawBaseDamage: number;
  let strRatio: number;
  let agiRatio: number;

  if (petName === 'bear') {
    hpRatio = 0.14 + (0.08 * levelProgress) + (0.37 * starProgress) + (synergyHpAdd * 1.5);
    speedRatio = 0.48 + (0.10 * levelProgress) + (0.16 * starProgress) + (synergySpdAdd * 0.5);
    rawBaseDamage = 10 + (2 * levelProgress) + (4 * starProgress);
    strRatio = (0.18 + (0.08 * levelProgress) + (0.34 * starProgress)) * synergyAtkMult;
    agiRatio = (0.25 + (0.10 * levelProgress) + (0.20 * starProgress)) * synergyAgiMult;
  } else if (petName === 'panther') {
    hpRatio = 0.08 + (0.06 * levelProgress) + (0.175 * starProgress) + synergyHpAdd;
    speedRatio = 0.85 + (0.15 * levelProgress) + (0.23 * starProgress) + synergySpdAdd;
    rawBaseDamage = 7 + (2 * levelProgress) + (3 * starProgress);
    strRatio = (0.14 + (0.08 * levelProgress) + (0.20 * starProgress)) * synergyAtkMult;
    agiRatio = (0.65 + (0.20 * levelProgress) + (0.30 * starProgress)) * synergyAgiMult;
  } else {
    // Dogs (dog1 / dog2 / dog3)
    hpRatio = 0.055 + (0.045 * levelProgress) + (0.115 * starProgress) + synergyHpAdd;
    speedRatio = 0.78 + (0.14 * levelProgress) + (0.21 * starProgress) + synergySpdAdd;
    rawBaseDamage = 5 + (1.5 * levelProgress) + (2.5 * starProgress);
    strRatio = (0.10 + (0.06 * levelProgress) + (0.14 * starProgress)) * synergyAtkMult;
    agiRatio = (0.45 + (0.15 * levelProgress) + (0.25 * starProgress)) * synergyAgiMult;
  }

  const baseDamage = Math.max(1, Math.round(rawBaseDamage * synergyAtkMult));

  const hp = Math.max(1, Math.round(safeHp * hpRatio));
  const strength = Math.max(1, Math.round(safeStr * strRatio));
  const agility = Math.max(1, Math.round(safeAgi * agiRatio));
  const speed = Math.max(1, Math.round(safeSpd * speedRatio));

  // Matches getDamage.ts melee formula: baseDamage + strength * (0.2 + baseDamage * 0.05).
  const attack = Math.max(1, Math.round(baseDamage + (strength * (0.2 + (baseDamage * 0.05)))));

  const tempo = getPetTempoForStats(speed);
  const initiative = Math.max(10, Math.round(100 / tempo));

  return {
    hp,
    strength,
    baseDamage,
    agility,
    speed,
    attack,
    tempo,
    initiative,
  };
};

/**
 * Mirrors server combat scaling (VP-5 bounded ratios)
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
  void tier;
  void pets;
  void getPetScaledStat;
  void getPetStarMultipliers;

  const ownerMaxHp = brute?.hpValue ?? 100;
  const ownerStrength = brute?.strengthValue ?? 10;
  const ownerAgility = brute?.agilityValue ?? 10;
  const ownerSpeed = brute?.speedValue ?? 10;

  const packLeaderTier = brute?.skills?.packLeader ?? 0;

  const packLeaderBonusPct = packLeaderTier > 0
    ? Math.round((ExtraTieredSkillData.packLeader?.[packLeaderTier - 1] ?? 0) * 100)
    : 0;

  const titlePetStatsPct = getPantheonTitleById(brute?.equippedTitle)?.bonuses.petStatsPct ?? 0;

  const computed = computePantheonBalancedPetCombatStats({
    ownerMaxHp,
    ownerStrength,
    ownerAgility,
    ownerSpeed,
    petName,
    petLevel,
    petStars,
    packLeaderBonusPct,
    divinePetBonusesPct: bonuses?.petBonusesPct,
    titlePetStatsPct,
  });

  return {
    hp: computed.hp,
    attack: computed.attack,
    agility: computed.agility,
    speed: computed.speed,
    initiative: computed.initiative,
  };
};
