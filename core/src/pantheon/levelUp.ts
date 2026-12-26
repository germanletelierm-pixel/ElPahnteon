import {
  Brute, BruteStat, DestinyChoiceType, PetName, SkillName, WeaponName,
} from '@labrute/prisma';
import { getTieredPets, getTieredSkills } from '../brute/calculatedBrute.js';
import { petList, pets } from '../brute/pets.js';
import { skillList, skills } from '../brute/skills.js';
import {
  limitedWeapons, MAX_LIMITED_WEAPONS, weaponList,
} from '../brute/weapons.js';
import { keys, randomBetween } from '../utils/index.js';
import { weightedRandom } from '../utils/weightedRandom.js';
import type { BrutePetProgress } from './combat.js';
import { clampPetStars, PANTHEON_PET_MAX_STARS } from './pets.js';

export const PANTHEON_LEVEL_UP_CHOICES_COUNT = 3;

export const PANTHEON_MAX_GOLD_REROLLS = 2;

export const PANTHEON_MAX_DIAMOND_REROLLS = 10;

export const PANTHEON_GOLD_REROLL_COST = 50;

export const PANTHEON_DIAMOND_REROLL_COST = 10;

export type PantheonCurrency = 'GOLD' | 'DIAMONDS';

export type PantheonLevelUpOption = {
  id: string;
  type: DestinyChoiceType;
  skill?: SkillName;
  weapon?: WeaponName;
  pet?: PetName;
  petAscension?: boolean;
  nextStars?: number;
  maxStars?: number;
  stat1?: BruteStat;
  stat1Value?: number;
  stat2?: BruteStat;
  stat2Value?: number;
};

export type PantheonLevelUpOfferResponse = {
  targetLevel: number;
  options: [PantheonLevelUpOption, PantheonLevelUpOption, PantheonLevelUpOption];
  goldRerollsUsed: number;
  diamondRerollsUsed: number;
  maxGoldRerolls: number;
  maxDiamondRerolls: number;
  goldRerollCost: number;
  diamondRerollCost: number;
  userGold: number;
  userDiamonds: number;
};

export type PantheonLevelUpRerollRequest = {
  currency: PantheonCurrency;
};

export type PantheonLevelUpChooseRequest = {
  optionId: string;
};

export type PantheonLevelUpChooseResponse = {
  brute: Brute & {
    brutePets?: BrutePetProgress[];
  };
};

export const getPantheonLevelUpOptionKey = (
  option: Pick<PantheonLevelUpOption, 'type' | 'skill' | 'weapon' | 'pet' | 'stat1' | 'stat1Value' | 'stat2' | 'stat2Value'>,
): string => {
  if (option.type === DestinyChoiceType.weapon && option.weapon) {
    return `weapon:${option.weapon}`;
  }

  if (option.type === DestinyChoiceType.skill && option.skill) {
    return `skill:${option.skill}`;
  }

  if (option.type === DestinyChoiceType.pet && option.pet) {
    return `pet:${option.pet}`;
  }

  if (option.stat1 && option.stat2) {
    const pair = [option.stat1, option.stat2].sort();

    return `stats:${pair[0]}+${pair[1]}`;
  }

  return `stats:${option.stat1 ?? 'hp'}:${option.stat1Value ?? 0}`;
};

const createStatsOption = (
  id: string,
  preferSplit: boolean,
): PantheonLevelUpOption => {
  const bruteStats = Object.values(BruteStat);

  if (preferSplit) {
    const firstStat = bruteStats[randomBetween(0, bruteStats.length - 1)] ?? BruteStat.strength;
    let secondStat = bruteStats[randomBetween(0, bruteStats.length - 1)] ?? BruteStat.agility;

    while (secondStat === firstStat) {
      secondStat = bruteStats[randomBetween(0, bruteStats.length - 1)] ?? BruteStat.speed;
    }

    return {
      id,
      type: DestinyChoiceType.stats,
      stat1: firstStat,
      stat1Value: firstStat === BruteStat.hp ? 6 : 1,
      stat2: secondStat,
      stat2Value: secondStat === BruteStat.hp ? 6 : 1,
    };
  }

  const stat1 = bruteStats[randomBetween(0, bruteStats.length - 1)] ?? BruteStat.hp;

  return {
    id,
    type: DestinyChoiceType.stats,
    stat1,
    stat1Value: stat1 === BruteStat.hp ? 12 : 2,
  };
};

const isEligiblePet = (
  brutePets: Partial<Record<PetName, number>>,
  petName: PetName,
  petStarsByPet?: Partial<Record<PetName, number>>,
): boolean => {
  const tier = brutePets[petName] ?? 0;
  const maxTier = pets[petName].hp.length;

  // Already-owned pets at max tier remain eligible for Star Ascension up to 20★.
  if (tier >= maxTier) {
    const currentStars = clampPetStars(petStarsByPet?.[petName] ?? 1);

    return currentStars < PANTHEON_PET_MAX_STARS;
  }

  if (petName === PetName.dog2 && !brutePets[PetName.dog1]) {
    return false;
  }

  if (petName === PetName.dog3 && (!brutePets[PetName.dog1] || !brutePets[PetName.dog2])) {
    return false;
  }

  return true;
};

const isEligibleSkill = (
  bruteSkills: Partial<Record<SkillName, number>>,
  skillName: SkillName,
): boolean => {
  const tier = bruteSkills[skillName] ?? 0;

  if (tier >= 3) {
    return false;
  }

  const selectedSkill = skills[skillName];

  if (selectedSkill.type === 'booster' && tier === 0) {
    const boostersCount = keys(bruteSkills).filter(
      (owned) => skills[owned].type === 'booster',
    ).length;

    if (boostersCount === 1 && randomBetween(1, 100) < 95) {
      return false;
    }

    if (boostersCount === 2 && randomBetween(1, 100) < 98) {
      return false;
    }

    if (boostersCount >= 3 && randomBetween(1, 1000) < 999) {
      return false;
    }
  }

  return true;
};

const pickUniquePerkOption = (
  brute: Pick<Brute, 'level' | 'pets' | 'skills' | 'weapons'>,
  usedKeys: Set<string>,
  createId: () => string,
  petStarsByPet?: Partial<Record<PetName, number>>,
): PantheonLevelUpOption | null => {
  const ownedWeapons = new Set<WeaponName>(brute.weapons);
  const ownedLimitedCount = brute.weapons.filter((w) => limitedWeapons.includes(w)).length;

  const bruteSkills = getTieredSkills({
    ...brute,
    id: '',
  }, {});

  const brutePets = getTieredPets(brute);

  // Strict no-repeat rule: never offer any weapon already owned by the brute (zero weaponUpgrade).
  const eligibleWeapons = weaponList.filter((weapon) => {
    if (ownedWeapons.has(weapon.name)) {
      return false;
    }

    if (ownedLimitedCount >= MAX_LIMITED_WEAPONS && limitedWeapons.includes(weapon.name)) {
      return false;
    }

    return !usedKeys.has(`weapon:${weapon.name}`);
  });

  const eligibleSkills = skillList.filter(
    (skill) => (bruteSkills[skill.name] ?? 0) < 3 && !usedKeys.has(`skill:${skill.name}`),
  );

  const eligiblePets = petList.filter(
    (pet) => isEligiblePet(brutePets, pet.name, petStarsByPet) && !usedKeys.has(`pet:${pet.name}`),
  );

  const buildPetOption = (petName: PetName): PantheonLevelUpOption => {
    const tier = brutePets[petName] ?? 0;
    const isMaxTier = tier >= pets[petName].hp.length;

    if (isMaxTier) {
      const currentStars = clampPetStars(petStarsByPet?.[petName] ?? 1);

      return {
        id: createId(),
        type: DestinyChoiceType.pet,
        pet: petName,
        petAscension: true,
        nextStars: Math.min(PANTHEON_PET_MAX_STARS, currentStars + 1),
        maxStars: PANTHEON_PET_MAX_STARS,
      };
    }

    return {
      id: createId(),
      type: DestinyChoiceType.pet,
      pet: petName,
    };
  };

  const weaponOdds = eligibleWeapons.reduce((acc, item) => acc + item.odds, 0);
  const skillOdds = eligibleSkills.reduce((acc, item) => acc + item.odds, 0);
  const petOdds = eligiblePets.reduce((acc, item) => acc + item.odds, 0);

  const categories: { name: DestinyChoiceType; odds: number }[] = [];

  if (weaponOdds > 0) {
    categories.push({
      name: DestinyChoiceType.weapon,
      odds: weaponOdds,
    });
  }

  if (skillOdds > 0) {
    categories.push({
      name: DestinyChoiceType.skill,
      odds: skillOdds,
    });
  }

  if (petOdds > 0) {
    categories.push({
      name: DestinyChoiceType.pet,
      odds: petOdds,
    });
  }

  if (categories.length === 0) {
    return null;
  }

  for (let attempt = 0; attempt < 24; attempt++) {
    const category = weightedRandom(categories).name;

    if (category === DestinyChoiceType.weapon && eligibleWeapons.length > 0) {
      const chosen = weightedRandom(eligibleWeapons);

      const option: PantheonLevelUpOption = {
        id: createId(),
        type: DestinyChoiceType.weapon,
        weapon: chosen.name,
      };

      if (!usedKeys.has(getPantheonLevelUpOptionKey(option))) {
        return option;
      }
    } else if (category === DestinyChoiceType.skill && eligibleSkills.length > 0) {
      const chosen = weightedRandom(eligibleSkills);

      if (!isEligibleSkill(bruteSkills, chosen.name)) {
        continue;
      }

      const option: PantheonLevelUpOption = {
        id: createId(),
        type: DestinyChoiceType.skill,
        skill: chosen.name,
      };

      if (!usedKeys.has(getPantheonLevelUpOptionKey(option))) {
        return option;
      }
    } else if (category === DestinyChoiceType.pet && eligiblePets.length > 0) {
      const chosen = weightedRandom(eligiblePets);
      const option = buildPetOption(chosen.name);

      if (!usedKeys.has(getPantheonLevelUpOptionKey(option))) {
        return option;
      }
    }
  }

  // Deterministic fallback scanning eligible pools so valid perks aren't lost to unlucky rolls.
  if (eligibleWeapons.length > 0 && eligibleWeapons[0]) {
    return {
      id: createId(),
      type: DestinyChoiceType.weapon,
      weapon: eligibleWeapons[0].name,
    };
  }

  if (eligibleSkills.length > 0 && eligibleSkills[0]) {
    return {
      id: createId(),
      type: DestinyChoiceType.skill,
      skill: eligibleSkills[0].name,
    };
  }

  if (eligiblePets.length > 0 && eligiblePets[0]) {
    return buildPetOption(eligiblePets[0].name);
  }

  return null;
};

/**
 * Generates strictly 3 unique level-up cards for Pantheon:
 * - Zero repeated weapons (already-owned weapons are strictly excluded).
 * - Zero duplicate cards inside the 3-option offer.
 * - Up to 2 perks + 1 stat boost (falling back to unique stat options when perks are scarce).
 */
export const generatePantheonLevelUpOptions = (
  brute: Pick<Brute, 'level' | 'pets' | 'skills' | 'weapons'>,
  createId: () => string,
  petStarsByPet?: Partial<Record<PetName, number>>,
): [PantheonLevelUpOption, PantheonLevelUpOption, PantheonLevelUpOption] => {
  const options: PantheonLevelUpOption[] = [];
  const usedKeys = new Set<string>();

  const shouldRollPerk = () => !(brute.level >= 80 && randomBetween(0, brute.level) >= 80);

  // Attempt up to 2 distinct perks first.
  for (let i = 0; i < 2; i++) {
    if (!shouldRollPerk()) {
      continue;
    }

    const perkOption = pickUniquePerkOption(brute, usedKeys, createId, petStarsByPet);

    if (perkOption) {
      usedKeys.add(getPantheonLevelUpOptionKey(perkOption));
      options.push(perkOption);
    }
  }

  // Fill remaining slots (at least 1 stat card) with strictly unique stat choices.
  let guard = 0;

  while (options.length < PANTHEON_LEVEL_UP_CHOICES_COUNT && guard < 100) {
    guard++;
    const preferSplit = options.length === 2 || guard > 20;
    const candidate = createStatsOption(createId(), preferSplit);
    const key = getPantheonLevelUpOptionKey(candidate);

    if (!usedKeys.has(key)) {
      usedKeys.add(key);
      options.push(candidate);
    }
  }

  // Final deterministic shuffle so perks and stats aren't always in the same slot.
  for (let i = options.length - 1; i > 0; i--) {
    const j = randomBetween(0, i);
    const temp = options[i];
    const swap = options[j];

    if (temp && swap) {
      options[i] = swap;
      options[j] = temp;
    }
  }

  if (
    options.length !== PANTHEON_LEVEL_UP_CHOICES_COUNT
    || !options[0]
    || !options[1]
    || !options[2]
  ) {
    throw new Error('Failed to generate 3 unique Pantheon level-up options');
  }

  return [options[0], options[1], options[2]];
};
