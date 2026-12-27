import type { ItemRarity, WeaponName } from '@labrute/prisma';
import type { PantheonLocalizedText } from './gods.js';

export const PANTHEON_FORGE_MIN_LEVEL = 0;

export const PANTHEON_FORGE_MAX_LEVEL = 10;

export const PANTHEON_FORGE_DAMAGE_PCT_PER_LEVEL = 3;

export const PANTHEON_ITEM_RARITY_ORDER: readonly ItemRarity[] = [
  'normal',
  'rare',
  'epic',
  'legendary',
  'mythic',
] as const;

export type PantheonItemRarityDefinition = {
  id: ItemRarity;
  order: number;
  damageBonusPct: number;
  minLevel: number;
  requiresGodState: boolean;
  /** Multiplier applied to negative weapon stat penalties (1.0 = full, 0 = none). */
  penaltyMultiplier: number;
  /** Number of deterministic passive stat bonuses granted by this rarity tier. */
  passiveBonusCount: number;
  /** Percentage value of each passive bonus granted by this rarity tier. */
  passiveBonusPct: number;
  label: PantheonLocalizedText;
  color: string;
  bg: string;
  border: string;
  text: string;
};

/**
 * Official 5-tier rarity scale with equip locks, penalty reduction, and passive bonuses:
 * - Normal (Green): Lv 1, +0%, 100% penalties
 * - Rare (Blue): Lv 50, +8%, -25% penalties
 * - Epic (Purple): Lv 250, +16%, -50% penalties, 1 passive +1%
 * - Legendary (Yellow): Lv 500, +26%, 0 penalties, 1 passive +2%
 * - Mythic (Red): God State, +38%, 0 penalties, 2 passives +3%
 */
export const PANTHEON_ITEM_RARITIES: Record<ItemRarity, PantheonItemRarityDefinition> = {
  normal: {
    id: 'normal',
    order: 1,
    damageBonusPct: 0,
    minLevel: 1,
    requiresGodState: false,
    penaltyMultiplier: 1,
    passiveBonusCount: 0,
    passiveBonusPct: 0,
    label: {
      es: 'Normal',
      en: 'Normal',
    },
    color: '#22C55E',
    bg: '#DCFCE7',
    border: '#22C55E',
    text: '#14532D',
  },
  rare: {
    id: 'rare',
    order: 2,
    damageBonusPct: 8,
    minLevel: 50,
    requiresGodState: false,
    penaltyMultiplier: 0.75,
    passiveBonusCount: 0,
    passiveBonusPct: 0,
    label: {
      es: 'Raro',
      en: 'Rare',
    },
    color: '#3B82F6',
    bg: '#DBEAFE',
    border: '#3B82F6',
    text: '#1E3A8A',
  },
  epic: {
    id: 'epic',
    order: 3,
    damageBonusPct: 16,
    minLevel: 250,
    requiresGodState: false,
    penaltyMultiplier: 0.5,
    passiveBonusCount: 1,
    passiveBonusPct: 1,
    label: {
      es: 'Épico',
      en: 'Epic',
    },
    color: '#A855F7',
    bg: '#F3E8FF',
    border: '#A855F7',
    text: '#581C87',
  },
  legendary: {
    id: 'legendary',
    order: 4,
    damageBonusPct: 26,
    minLevel: 500,
    requiresGodState: false,
    penaltyMultiplier: 0,
    passiveBonusCount: 1,
    passiveBonusPct: 2,
    label: {
      es: 'Legendario',
      en: 'Legendary',
    },
    color: '#EAB308',
    bg: '#FEF9C3',
    border: '#EAB308',
    text: '#713F12',
  },
  mythic: {
    id: 'mythic',
    order: 5,
    damageBonusPct: 38,
    minLevel: 1000,
    requiresGodState: true,
    penaltyMultiplier: 0,
    passiveBonusCount: 2,
    passiveBonusPct: 3,
    label: {
      es: 'Mítico',
      en: 'Mythic',
    },
    color: '#EF4444',
    bg: '#FEE2E2',
    border: '#EF4444',
    text: '#7F1D1D',
  },
};

export type PantheonRarityLockSubject = {
  level: number;
  isGodState?: boolean | null;
  isFallenGod?: boolean | null;
};

export type PantheonRarityEquipCheck = {
  allowed: boolean;
  requiredLevel: number;
  requiresGodState: boolean;
};

export const canBruteEquipRarity = (
  rarity: ItemRarity | null | undefined,
  brute: PantheonRarityLockSubject,
): PantheonRarityEquipCheck => {
  const safeRarity: ItemRarity = rarity && rarity in PANTHEON_ITEM_RARITIES
    ? rarity
    : 'normal';

  const def = PANTHEON_ITEM_RARITIES[safeRarity];

  if (def.requiresGodState) {
    return {
      allowed: Boolean(brute.isGodState && !brute.isFallenGod),
      requiredLevel: def.minLevel,
      requiresGodState: true,
    };
  }

  return {
    allowed: brute.level >= def.minLevel,
    requiredLevel: def.minLevel,
    requiresGodState: false,
  };
};

/**
 * Scales negative weapon modifiers by rarity penalty multiplier.
 * Positive bonuses are never reduced.
 */
export const scalePantheonWeaponStatModifier = (
  rawValue: number,
  rarity: ItemRarity | null | undefined,
): number => {
  if (rawValue >= 0) {
    return rawValue;
  }

  const safeRarity: ItemRarity = rarity && rarity in PANTHEON_ITEM_RARITIES
    ? rarity
    : 'normal';

  const mult = PANTHEON_ITEM_RARITIES[safeRarity].penaltyMultiplier;

  if (mult <= 0) {
    return 0;
  }

  return Number((rawValue * mult).toFixed(4));
};

export type PantheonWeaponPassiveBonusKey =
  | 'hpPct'
  | 'strengthPct'
  | 'agilityPct'
  | 'armorPct'
  | 'healingPct';

const PASSIVE_BONUS_POOL: readonly PantheonWeaponPassiveBonusKey[] = [
  'hpPct',
  'strengthPct',
  'agilityPct',
  'armorPct',
  'healingPct',
] as const;

const PASSIVE_BONUS_LABELS: Record<PantheonWeaponPassiveBonusKey, PantheonLocalizedText> = {
  hpPct: {
    es: 'Vida',
    en: 'HP',
  },
  strengthPct: {
    es: 'Fuerza',
    en: 'Strength',
  },
  agilityPct: {
    es: 'Agilidad',
    en: 'Agility',
  },
  armorPct: {
    es: 'Armadura',
    en: 'Armor',
  },
  healingPct: {
    es: 'Curación',
    en: 'Healing',
  },
};

const hashKey = (key: string): number => {
  let hash = 2166136261;

  for (let i = 0; i < key.length; i += 1) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  return Math.abs(hash >>> 0);
};

export const getItemRarityPassiveBonuses = (
  itemKey: string,
  rarity: ItemRarity | null | undefined,
): Partial<Record<PantheonWeaponPassiveBonusKey, number>> => {
  const safeRarity: ItemRarity = rarity && rarity in PANTHEON_ITEM_RARITIES
    ? rarity
    : 'normal';

  const def = PANTHEON_ITEM_RARITIES[safeRarity];

  if (def.passiveBonusCount <= 0 || def.passiveBonusPct <= 0) {
    return {};
  }

  const baseIdx = hashKey(itemKey) % PASSIVE_BONUS_POOL.length;
  const result: Partial<Record<PantheonWeaponPassiveBonusKey, number>> = {};

  for (let i = 0; i < def.passiveBonusCount; i += 1) {
    const pickIdx = (baseIdx + (i * 2)) % PASSIVE_BONUS_POOL.length;
    const key = PASSIVE_BONUS_POOL[pickIdx] as PantheonWeaponPassiveBonusKey;

    result[key] = def.passiveBonusPct;
  }

  return result;
};

export const getWeaponRarityPassiveBonuses = (
  weaponName: WeaponName,
  rarity: ItemRarity | null | undefined,
): Partial<Record<PantheonWeaponPassiveBonusKey, number>> => (
  getItemRarityPassiveBonuses(`weapon:${weaponName}`, rarity)
);

export const formatWeaponRarityPassiveLines = (
  bonuses: Partial<Record<PantheonWeaponPassiveBonusKey, number>>,
  locale: 'es' | 'en',
): string[] => {
  const lines: string[] = [];

  for (const key of PASSIVE_BONUS_POOL) {
    const value = bonuses[key];

    if (value && value > 0) {
      lines.push(`+${value}% ${PASSIVE_BONUS_LABELS[key][locale]}`);
    }
  }

  return lines;
};

export type PantheonForgeStepDefinition = {
  targetLevel: number;
  goldCost: number;
  successRatePct: number;
  downgradeOnFail: boolean;
  protectDiamondCost: number;
};

export const PANTHEON_FORGE_STEPS: readonly PantheonForgeStepDefinition[] = [
  {
    targetLevel: 1,
    goldCost: 50,
    successRatePct: 100,
    downgradeOnFail: false,
    protectDiamondCost: 0,
  },
  {
    targetLevel: 2,
    goldCost: 90,
    successRatePct: 100,
    downgradeOnFail: false,
    protectDiamondCost: 0,
  },
  {
    targetLevel: 3,
    goldCost: 140,
    successRatePct: 100,
    downgradeOnFail: false,
    protectDiamondCost: 0,
  },
  {
    targetLevel: 4,
    goldCost: 220,
    successRatePct: 85,
    downgradeOnFail: false,
    protectDiamondCost: 0,
  },
  {
    targetLevel: 5,
    goldCost: 340,
    successRatePct: 75,
    downgradeOnFail: false,
    protectDiamondCost: 0,
  },
  {
    targetLevel: 6,
    goldCost: 500,
    successRatePct: 60,
    downgradeOnFail: true,
    protectDiamondCost: 15,
  },
  {
    targetLevel: 7,
    goldCost: 750,
    successRatePct: 48,
    downgradeOnFail: true,
    protectDiamondCost: 22,
  },
  {
    targetLevel: 8,
    goldCost: 1100,
    successRatePct: 36,
    downgradeOnFail: true,
    protectDiamondCost: 30,
  },
  {
    targetLevel: 9,
    goldCost: 1600,
    successRatePct: 25,
    downgradeOnFail: true,
    protectDiamondCost: 38,
  },
  {
    targetLevel: 10,
    goldCost: 2400,
    successRatePct: 16,
    downgradeOnFail: true,
    protectDiamondCost: 45,
  },
] as const;

export type BruteWeaponItemDTO = {
  weapon: WeaponName;
  rarity: ItemRarity;
  forgeLevel: number;
};

export type PantheonWeaponForgeListResponse = {
  items: BruteWeaponItemDTO[];
  gold: number;
  diamonds: number;
};

export type PantheonForgeWeaponResponse = {
  item: BruteWeaponItemDTO;
  previousForgeLevel: number;
  succeeded: boolean;
  downgraded: boolean;
  protected: boolean;
  gold: number;
  diamonds: number;
};

export const clampForgeLevel = (level: number | null | undefined): number => {
  if (typeof level !== 'number' || !Number.isFinite(level)) {
    return PANTHEON_FORGE_MIN_LEVEL;
  }

  return Math.max(
    PANTHEON_FORGE_MIN_LEVEL,
    Math.min(PANTHEON_FORGE_MAX_LEVEL, Math.floor(level)),
  );
};

export const getForgeStepForLevel = (
  currentForgeLevel: number,
): PantheonForgeStepDefinition | null => {
  const nextLevel = clampForgeLevel(currentForgeLevel) + 1;

  if (nextLevel > PANTHEON_FORGE_MAX_LEVEL) {
    return null;
  }

  return PANTHEON_FORGE_STEPS.find((step) => step.targetLevel === nextLevel) ?? null;
};

export const getWeaponRarityAndForgeMultiplier = (
  rarity: ItemRarity | null | undefined,
  forgeLevel: number | null | undefined,
): number => {
  const safeRarity: ItemRarity = rarity && rarity in PANTHEON_ITEM_RARITIES
    ? rarity
    : 'normal';

  const rarityPct = PANTHEON_ITEM_RARITIES[safeRarity].damageBonusPct;
  const forgePct = clampForgeLevel(forgeLevel) * PANTHEON_FORGE_DAMAGE_PCT_PER_LEVEL;

  return (1 + (rarityPct / 100)) * (1 + (forgePct / 100));
};

export const getScaledWeaponBaseDamage = (
  baseDamage: number,
  rarity: ItemRarity | null | undefined,
  forgeLevel: number | null | undefined,
): number => {
  const multiplier = getWeaponRarityAndForgeMultiplier(rarity, forgeLevel);

  return Math.max(1, Math.round(baseDamage * multiplier));
};
