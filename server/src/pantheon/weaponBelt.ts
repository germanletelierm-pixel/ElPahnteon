import { FightWeapon, PANTHEON_MAX_BELT_WEAPONS } from '@labrute/core';
import { WeaponName } from '@labrute/prisma';

// Validates a requested tactical belt order against actually owned weapons,
// deduplicating entries and capping at PANTHEON_MAX_BELT_WEAPONS (12).
export const normalizeWeaponBelt = (
  ownedWeapons: WeaponName[],
  requestedOrder?: WeaponName[],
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

// Returns a shallow copy of the fighter weapon map restricted to the active belt.
export const filterWeaponsToBelt = (
  weaponsMap: Partial<Record<WeaponName, FightWeapon>>,
  beltOrder: WeaponName[],
): Partial<Record<WeaponName, FightWeapon>> => {
  const filtered: Partial<Record<WeaponName, FightWeapon>> = {};

  for (const weaponName of beltOrder) {
    const weapon = weaponsMap[weaponName];

    if (weapon) {
      filtered[weaponName] = weapon;
    }
  }

  return filtered;
};

// Picks the next available weapon strictly in belt order without consuming RNG.
export const pickNextBeltWeapon = (fighter: {
  weapons: Partial<Record<WeaponName, FightWeapon>>;
  weaponBeltOrder?: WeaponName[];
}): FightWeapon | null => {
  if (!fighter.weaponBeltOrder?.length) {
    return null;
  }

  for (const weaponName of fighter.weaponBeltOrder) {
    const weapon = fighter.weapons[weaponName];

    if (weapon) {
      return weapon;
    }
  }

  return null;
};
