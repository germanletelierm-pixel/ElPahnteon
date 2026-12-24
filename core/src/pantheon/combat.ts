import { PetName, WeaponName } from '@labrute/prisma';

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

export type BrutePetProgress = {
  pet: PetName;
  level: number;
  xp: number;
};

export type PantheonFightOptions = {
  enabled?: boolean;
  mode?: PantheonFightMode;
  beltByBruteId?: Record<string, WeaponName[]>;
  petLevelsByBruteId?: Record<string, Partial<Record<PetName, number>>>;
  trainingDummy?: boolean;
};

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
