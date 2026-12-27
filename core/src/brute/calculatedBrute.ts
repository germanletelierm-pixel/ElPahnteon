import {
  Brute, FightModifier, GodName, PetName, SkillName, WeaponName,
} from '@labrute/prisma';
import {
  CalculatedBrute, Modifiers, TieredPerks,
} from '../types.js';
import {
  type BruteGodProgressDTO,
  type BruteSkillProgressDTO,
  type BruteWeaponItemDTO,
  canBruteEquipRarity,
  clampSkillLevel,
  computePantheonBruteStats,
  getExpectedPositiveBaseStatModifier,
  getPantheonPositiveSkillModifiers,
  getPantheonWeaponRarityId,
  normalizePantheonWeaponBelt,
  type PantheonBaseStatsSnapshot,
  type PantheonEquipmentStatInput,
  type PantheonWeaponPassiveInput,
} from '../pantheon/index.js';
import { getTempWeapon } from './getTempWeapon.js';
import { getTempSkill } from './getTempSkill.js';
import { entries } from '../utils/index.js';
import { FightStat } from './skills.js';
import { getScaledStat } from './scaledStat.js';
import { getBruteHP } from './getHP.js';
import { applySkillModifiers } from './applySkillModifiers.js';

export const getTieredSkills = (brute: Pick<Brute, 'id' | 'skills'>, modifiers: Modifiers) => {
  const tieredSkills: TieredPerks['skills'] = {};

  for (const skill of brute.skills) {
    tieredSkills[skill] = (tieredSkills[skill] ?? 0) + 1;
  }

  const randomSkill = getTempSkill(brute, modifiers);

  if (randomSkill) {
    tieredSkills[randomSkill] = (tieredSkills[randomSkill] ?? 0) + 1;
  }

  return tieredSkills;
};

export const getTieredWeapons = (brute: Pick<Brute, 'id' | 'weapons'>, modifiers: Modifiers) => {
  const tieredWeapons: TieredPerks['weapons'] = {};

  for (const weapon of brute.weapons) {
    tieredWeapons[weapon] = (tieredWeapons[weapon] ?? 0) + 1;
  }

  const randomWeapon = getTempWeapon(brute, modifiers);

  if (randomWeapon) {
    tieredWeapons[randomWeapon] = (tieredWeapons[randomWeapon] ?? 0) + 1;
  }

  return tieredWeapons;
};

export const getTieredPets = (brute: Pick<Brute, 'pets'>) => {
  const tieredPets: TieredPerks['pets'] = {};

  for (const pet of brute.pets) {
    tieredPets[pet] = (tieredPets[pet] ?? 0) + 1;
  }

  return tieredPets;
};

/**
 * Get the calculated brute with temporary skills/weapons/pets applied
 * It includes all the recalculated stats
 * There is no need to do any recalculation after using this function
 */
export const getCalculatedBrute = <T extends Pick<Brute, 'id' | 'weapons' | 'skills' | 'pets' | 'hpStat' | 'hpModifier' | 'hpValue' | 'strengthStat' | 'strengthModifier' | 'strengthValue' | 'agilityStat' | 'agilityModifier' | 'agilityValue' | 'speedStat' | 'speedModifier' | 'speedValue' | 'level'>>(
  brute: T,
  modifiers: Modifiers,
) => {
  const calculatedBrute: Omit<T, 'weapons' | 'skills' | 'pets'> & TieredPerks = {
    ...brute,
    weapons: {},
    skills: {},
    pets: {},
  };

  // Weapons
  for (const weapon of brute.weapons) {
    calculatedBrute.weapons[weapon] = (calculatedBrute.weapons[weapon] ?? 0) + 1;
  }

  const randomWeapon = getTempWeapon(brute, modifiers);

  if (randomWeapon) {
    calculatedBrute.weapons[randomWeapon] = (calculatedBrute.weapons[randomWeapon] ?? 0) + 1;
    calculatedBrute.randomWeapon = randomWeapon;
  }

  // Skills
  for (const skill of brute.skills) {
    calculatedBrute.skills[skill] = (calculatedBrute.skills[skill] ?? 0) + 1;
  }

  const skillProgressRows = (brute as {
    skillProgress?: readonly BruteSkillProgressDTO[] | null;
  }).skillProgress;

  if (skillProgressRows) {
    for (const row of skillProgressRows) {
      const current = calculatedBrute.skills[row.skill] ?? 0;

      calculatedBrute.skills[row.skill] = clampSkillLevel(Math.max(current, row.level));
    }
  }

  const randomSkill = getTempSkill(brute, modifiers);

  if (randomSkill) {
    calculatedBrute.skills[randomSkill] = (calculatedBrute.skills[randomSkill] ?? 0) + 1;
    calculatedBrute.randomSkill = randomSkill;

    applySkillModifiers(calculatedBrute, randomSkill);
  }

  // Pets
  for (const pet of brute.pets) {
    calculatedBrute.pets[pet] = (calculatedBrute.pets[pet] ?? 0) + 1;
  }

  const skillsList = modifiers[FightModifier.chaos] ? entries(calculatedBrute.skills) : [];

  // HP, Strength, Agility, Speed
  for (const stat of [
    FightStat.HP, FightStat.STRENGTH, FightStat.AGILITY, FightStat.SPEED,
  ] as const) {
    if (modifiers[FightModifier.chaos]) {
      for (const [skillName, tier] of skillsList) {
        const modifier = getPantheonPositiveSkillModifiers(skillName)[stat];

        if (!modifier) {
          continue;
        }

        // Flat modifier
        if (modifier?.flat) {
          calculatedBrute[`${stat}Stat`] -= modifier.flat[tier - 1] ?? 0;
          calculatedBrute[`${stat}Stat`] += getScaledStat({
            chaos: true,
            skill: skillName,
            type: 'flat',
            stat,
            value: modifier.flat[tier - 1] ?? 0,
          });
        }

        // Percent modifier
        if (modifier?.percent) {
          calculatedBrute[`${stat}Modifier`] -= modifier.percent[tier - 1] ?? 0;
          calculatedBrute[`${stat}Modifier`] += getScaledStat({
            chaos: true,
            skill: skillName,
            type: 'percent',
            stat,
            value: modifier.percent[tier - 1] ?? 0,
            precision: 2,
          });
        }
      }

      if (stat === FightStat.HP) {
        calculatedBrute[`${stat}Value`] = getBruteHP(calculatedBrute);
      } else {
        calculatedBrute[`${stat}Value`] = Math.floor(calculatedBrute[`${stat}Stat`] * calculatedBrute[`${stat}Modifier`]);
      }
    } else if (stat !== FightStat.HP) {
      // Neutralize any inherited negative self-penalty modifiers (e.g. Immortality/Armor/Deity)
      const minPositiveMod = getExpectedPositiveBaseStatModifier(calculatedBrute.skills, stat);

      if (calculatedBrute[`${stat}Modifier`] + 1e-6 < minPositiveMod) {
        calculatedBrute[`${stat}Modifier`] = minPositiveMod;
        calculatedBrute[`${stat}Value`] = Math.floor(
          calculatedBrute[`${stat}Stat`] * calculatedBrute[`${stat}Modifier`],
        );
      }
    }

    if (stat === FightStat.AGILITY && modifiers[FightModifier.doubleAgility]) {
      calculatedBrute[`${stat}Value`] *= 2;
    }
  }

  // Apply unified Pantheon bonuses (God tree + Divine Aura + Title + Equipment)
  // while keeping raw pre-Pantheon base values in `pantheonBaseStats`.
  const pantheonBrute = brute as {
    godProgress?: readonly Pick<BruteGodProgressDTO, 'god' | 'level' | 'unlockedNodeIds'>[] | null;
    activeGod?: GodName | null;
    equippedAura?: GodName | null;
    isGodState?: boolean | null;
    isFallenGod?: boolean | null;
    supremeSkill?: string | null;
    equippedTitle?: string | null;
    equipmentItems?: readonly PantheonEquipmentStatInput[] | null;
    weaponBelt?: readonly WeaponName[] | null;
    weaponItems?: readonly BruteWeaponItemDTO[] | null;
  };

  const lockSubject = {
    level: calculatedBrute.level,
    isGodState: pantheonBrute.isGodState,
    isFallenGod: pantheonBrute.isFallenGod,
  };

  const weaponRarityMap = new Map<WeaponName, BruteWeaponItemDTO['rarity']>(
    (pantheonBrute.weaponItems ?? []).map((entry) => [entry.weapon, entry.rarity]),
  );

  const ownedWeaponsList = brute.weapons.filter((w) => (
    canBruteEquipRarity(weaponRarityMap.get(w) ?? getPantheonWeaponRarityId(w), lockSubject).allowed
  ));

  const effectiveBelt = normalizePantheonWeaponBelt(
    ownedWeaponsList,
    pantheonBrute.weaponBelt ?? undefined,
  );

  const weaponBeltItems: PantheonWeaponPassiveInput[] = effectiveBelt.map((weapon) => ({
    weapon,
    rarity: weaponRarityMap.get(weapon) ?? getPantheonWeaponRarityId(weapon),
  }));

  const baseSnapshot: PantheonBaseStatsSnapshot = {
    hpValue: calculatedBrute.hpValue,
    strengthValue: calculatedBrute.strengthValue,
    agilityValue: calculatedBrute.agilityValue,
    speedValue: calculatedBrute.speedValue,
  };

  const computed = computePantheonBruteStats(baseSnapshot, {
    godProgress: pantheonBrute.godProgress,
    activeGod: pantheonBrute.activeGod,
    equippedAura: pantheonBrute.equippedAura,
    isGodState: pantheonBrute.isGodState,
    isFallenGod: pantheonBrute.isFallenGod,
    supremeSkill: pantheonBrute.supremeSkill,
    equippedTitle: pantheonBrute.equippedTitle,
    equipmentItems: pantheonBrute.equipmentItems,
    level: calculatedBrute.level,
    weaponBeltItems,
  });

  if (computed.hasPantheonBonuses) {
    calculatedBrute.pantheonBaseStats = baseSnapshot;
    calculatedBrute.hpValue = computed.hpValue;
    calculatedBrute.strengthValue = computed.strengthValue;
    calculatedBrute.agilityValue = computed.agilityValue;
    calculatedBrute.speedValue = computed.speedValue;
  }

  return calculatedBrute;
};

export const getWeaponsList = (brute: Pick<CalculatedBrute, 'weapons'>) => {
  const weapons: WeaponName[] = [];

  for (const [weaponName, tier] of entries(brute.weapons)) {
    for (let i = 0; i < tier; i++) {
      weapons.push(weaponName);
    }
  }

  return weapons;
};

export const getSkillsList = (brute: Pick<CalculatedBrute, 'skills'>) => {
  const skills: SkillName[] = [];

  for (const [skillName, tier] of entries(brute.skills)) {
    for (let i = 0; i < tier; i++) {
      skills.push(skillName);
    }
  }

  return skills;
};

export const getPetsList = (brute: Pick<CalculatedBrute, 'pets'>) => {
  const pets: PetName[] = [];

  for (const [petName, tier] of entries(brute.pets)) {
    for (let i = 0; i < tier; i++) {
      pets.push(petName);
    }
  }

  return pets;
};

export const getBruteToSave = <T extends Pick<CalculatedBrute, 'weapons' | 'skills' | 'pets' | 'pantheonBaseStats' | 'equipmentItems' | 'weaponItems' | 'skillProgress'>>(
  brute: T,
) => {
  const {
    pantheonBaseStats,
    equipmentItems: _equipmentItems,
    weaponItems: _weaponItems,
    skillProgress: _skillProgress,
    ...rest
  } = brute;

  const bruteToSave = {
    ...rest,
    weapons: getWeaponsList(brute),
    skills: getSkillsList(brute),
    pets: getPetsList(brute),
  } as Omit<T, 'weapons' | 'skills' | 'pets' | 'pantheonBaseStats' | 'equipmentItems' | 'weaponItems' | 'skillProgress'> & Pick<Brute, 'weapons' | 'skills' | 'pets'>;

  if (pantheonBaseStats) {
    Object.assign(bruteToSave, pantheonBaseStats);
  }

  return bruteToSave;
};
