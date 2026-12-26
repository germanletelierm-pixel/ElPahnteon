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
  label: PantheonLocalizedText;
  color: string;
  bg: string;
  border: string;
  text: string;
};

/**
 * Official Phase 4 5-tier rarity palette & damage scaling:
 * Normal (Green) +0% · Rare (Blue) +8% · Epic (Purple) +16% · Legendary (Yellow) +26% · Mythic (Red) +38%.
 */
export const PANTHEON_ITEM_RARITIES: Record<ItemRarity, PantheonItemRarityDefinition> = {
  normal: {
    id: 'normal',
    order: 1,
    damageBonusPct: 0,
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
