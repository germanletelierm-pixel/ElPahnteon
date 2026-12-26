import type { ItemRarity, WeaponName } from '@labrute/prisma';
import {
  PANTHEON_ITEM_RARITIES,
  PANTHEON_ITEM_RARITY_ORDER,
  type PantheonItemRarityDefinition,
} from './forging.js';

export type PantheonWeaponRarityId = ItemRarity;

export type PantheonWeaponRarityDefinition = PantheonItemRarityDefinition;

export const PANTHEON_WEAPON_RARITIES = PANTHEON_ITEM_RARITIES;

export const PANTHEON_WEAPON_RARITY_ORDER = PANTHEON_ITEM_RARITY_ORDER;

const WEAPON_RARITY_MAP: Record<WeaponName, ItemRarity> = {
  broadsword: 'normal',
  knife: 'normal',
  baton: 'normal',
  bumps: 'normal',
  hatchet: 'normal',
  lance: 'normal',
  mammothBone: 'rare',
  trident: 'rare',
  shuriken: 'rare',
  morningStar: 'epic',
  sai: 'epic',
  scimitar: 'epic',
  flail: 'epic',
  sword: 'epic',
  axe: 'legendary',
  whip: 'legendary',
  fan: 'legendary',
  halbard: 'legendary',
  fryingPan: 'mythic',
  keyboard: 'mythic',
  leek: 'mythic',
  mug: 'mythic',
  noodleBowl: 'mythic',
  piopio: 'mythic',
  racquet: 'mythic',
  trombone: 'mythic',
};

export const getPantheonWeaponRarityId = (weaponName: WeaponName): ItemRarity => (
  WEAPON_RARITY_MAP[weaponName] ?? 'normal'
);

export const getPantheonWeaponRarity = (
  weaponName: WeaponName,
  overrideRarity?: ItemRarity | null,
): PantheonItemRarityDefinition => (
  PANTHEON_ITEM_RARITIES[overrideRarity ?? getPantheonWeaponRarityId(weaponName)]
);
