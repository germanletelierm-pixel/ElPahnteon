import type { WeaponName } from '@labrute/prisma';
import type { PantheonLocalizedText } from './gods.js';

export type PantheonWeaponRarityId = 'opaque' | 'common' | 'rare' | 'epic' | 'gold';

export type PantheonWeaponRarityDefinition = {
  id: PantheonWeaponRarityId;
  order: number;
  label: PantheonLocalizedText;
  bg: string;
  border: string;
  text: string;
};

export const PANTHEON_WEAPON_RARITIES: Record<
  PantheonWeaponRarityId,
  PantheonWeaponRarityDefinition
> = {
  opaque: {
    id: 'opaque',
    order: 1,
    label: {
      es: 'Opaco',
      en: 'Opaque',
    },
    bg: '#E0DED7',
    border: '#6E6A63',
    text: '#2F2C27',
  },
  common: {
    id: 'common',
    order: 2,
    label: {
      es: 'Común',
      en: 'Common',
    },
    bg: '#D4EDDA',
    border: '#2E7D32',
    text: '#144419',
  },
  rare: {
    id: 'rare',
    order: 3,
    label: {
      es: 'Raro',
      en: 'Rare',
    },
    bg: '#D6E9FF',
    border: '#1565C0',
    text: '#0D386E',
  },
  epic: {
    id: 'epic',
    order: 4,
    label: {
      es: 'Épico',
      en: 'Epic',
    },
    bg: '#FADBD8',
    border: '#C62828',
    text: '#781515',
  },
  gold: {
    id: 'gold',
    order: 5,
    label: {
      es: 'Dorado',
      en: 'Gold',
    },
    bg: '#FFF2C2',
    border: '#B8860B',
    text: '#5C3D00',
  },
};

export const PANTHEON_WEAPON_RARITY_ORDER: readonly PantheonWeaponRarityId[] = [
  'opaque',
  'common',
  'rare',
  'epic',
  'gold',
] as const;

const WEAPON_RARITY_MAP: Record<WeaponName, PantheonWeaponRarityId> = {
  broadsword: 'opaque',
  knife: 'opaque',
  baton: 'opaque',
  bumps: 'opaque',
  hatchet: 'opaque',
  lance: 'opaque',
  mammothBone: 'common',
  trident: 'common',
  shuriken: 'common',
  morningStar: 'rare',
  sai: 'rare',
  scimitar: 'rare',
  flail: 'rare',
  sword: 'rare',
  axe: 'epic',
  whip: 'epic',
  fan: 'epic',
  halbard: 'epic',
  fryingPan: 'gold',
  keyboard: 'gold',
  leek: 'gold',
  mug: 'gold',
  noodleBowl: 'gold',
  piopio: 'gold',
  racquet: 'gold',
  trombone: 'gold',
};

export const getPantheonWeaponRarityId = (weaponName: WeaponName): PantheonWeaponRarityId => (
  WEAPON_RARITY_MAP[weaponName] ?? 'opaque'
);

export const getPantheonWeaponRarity = (
  weaponName: WeaponName,
): PantheonWeaponRarityDefinition => (
  PANTHEON_WEAPON_RARITIES[getPantheonWeaponRarityId(weaponName)]
);
