import {
  BARE_HANDS_DAMAGE,
  BASE_FIGHTER_STATS,
  BruteRanking,
  CalculatedBrute,
  canBruteEquipRarity,
  entries,
  extractHeroEquippedVisuals,
  ExtraTieredSkillData,
  FightStat, getBruteHP, getPantheonPositiveSkillModifiers, getPantheonWeaponRarityId,
  getPetScaledStat,
  getScaledStat,
  keys,
  Modifiers,
  PantheonFightOptions,
  pets,
  randomBetween,
  resolveBruteHeroAppearance,
  Skill,
  SkillModifiers,
  skills,
  Tiered,
  Weapon,
  weapons, PANTHEON_PET_LIMITS,
} from '@labrute/core';
import { Boss } from '@labrute/core/src/brute/bosses.js';
import {
  FightModifier, ItemRarity, SkillName,
  WeaponName,
} from '@labrute/prisma';
import { DetailedFighter } from './generateFight.js';
import { filterWeaponsToBelt, normalizeWeaponBelt } from '../../pantheon/weaponBelt.js';
import { applyPetLevelScaling, selectPetsForMode } from '../../pantheon/petReform.js';
import {
  applyPantheonExtraSkillScaling,
} from '../../pantheon/combatSkills.js';
import {
  applyDivinePreCombatToBrute,
  applyDivinePreCombatToPet,
} from '../../pantheon/divineCombat.js';
import {
  applyTitlePreCombatToBrute,
} from '../../pantheon/titleCombat.js';

type Team = {
  brutes: CalculatedBrute[];
  backups: CalculatedBrute[];
  bosses: (Boss & {
    startHP: number;
  })[]
}

const handleSkills = (
  chaos: boolean,
  fighter: DetailedFighter,
  pantheonEnabled = false,
) => {
  Object.values(fighter.skills).forEach((skill) => {
    const activeModifiers = pantheonEnabled
      ? getPantheonPositiveSkillModifiers(skill.name)
      : SkillModifiers[skill.name];

    // Stat changes
    for (const [unsafeStat, modifier] of Object.entries(activeModifiers)) {
      const stat = unsafeStat as FightStat;

      // Ignore conditional modifiers
      if (modifier.details || (typeof modifier.weaponType !== 'undefined')) {
        continue;
      }

      // Ignore some stats handled elsewhere
      if (stat === FightStat.DEXTERITY
        || stat === FightStat.DAMAGE
        || stat === FightStat.HP
        || stat === FightStat.STRENGTH
        || stat === FightStat.AGILITY
        || stat === FightStat.SPEED) {
        continue;
      }

      if (modifier.flat) {
        const flat = getScaledStat({
          chaos,
          skill: skill.name,
          type: 'flat',
          stat,
          value: modifier.flat[skill.tier - 1] ?? 0,
          precision: 2,
        });

        if (stat === FightStat.INITIATIVE) {
          fighter.initiative -= flat / 100;
        } else {
          fighter[stat] += flat;
        }
      }

      if (modifier.percent) {
        fighter[stat] += getScaledStat({
          chaos,
          skill: skill.name,
          type: 'percent',
          stat,
          value: modifier.percent[skill.tier - 1] ?? 0,
          precision: 2,
        });
      }
    }

    // Extra handling for specific skills
    if (ExtraTieredSkillData[skill.name]) {
      switch (skill.name) {
        case SkillName.determination:
        case SkillName.resistant:
        case SkillName.ironHead:
          fighter[skill.name] = ExtraTieredSkillData[skill.name]?.[skill.tier - 1] ?? 0;
          break;
        case SkillName.saboteur:
          // Nothing to do, the sabotage is applied in fightMethods
          break;
        case SkillName.chef:
          // Nothing to do, the poison is applied in fightMethods
          break;
        case SkillName.spy:
          // Nothing to do, the damage reduction is applied in generateFight
          break;
        case SkillName.backup:
          // Nothing to do, the intitiative is handled when creating the backup fighter
          break;
        case SkillName.rewind:
          // Nothing to do, the rewind is handled in fightRewind
          break;
        case SkillName.bloodlust:
        case SkillName.ironWill:
        case SkillName.venomBlade:
        case SkillName.packLeader:
        case SkillName.executioner:
          // Handled inside Pantheon combat hooks when pantheon?.enabled is true.
          break;
        default:
          throw new Error(`No extra handling defined for skill ${skill.name}`);
      }
    }

    // Passives
    switch (skill.name) {
      case SkillName.shield:
        fighter.shield = true;
        break;
      case SkillName.bodybuilder:
        fighter.bodybuilder = true;
        break;
      case SkillName.survival:
        fighter.survival = true;
        break;
      case SkillName.balletShoes:
        fighter.balletShoes = true;
        break;
      case SkillName.fastMetabolism:
        fighter.fastMetabolism = 0;
        break;

      case SkillName.fierceBrute: {
        // Add one fierceBrute use every 30 strength
        skill.uses = skill.uses?.map(
          (use) => use + Math.floor(fighter.strength / 30),
        ) as [number, number, number];
        break;
      }

      default:
    }
  });
};

const getTempo = (speed: number) => 0.10 + (20 / Math.max(1, 10 + (speed * 1.5))) * 0.90;

const getReloadableSkills = (s: Partial<Record<SkillName, Tiered<Skill>>>) => {
  return Object.fromEntries(
    Object.entries(s).filter(([_, skill]) => skill.canReload),
  );
};

type GetFightersParams = {
  team1: Team,
  team2: Team,
  modifiers: Modifiers,
  clanFight?: boolean,
  pantheon?: PantheonFightOptions,
};

export const getFighters = ({
  team1,
  team2,
  modifiers,
  clanFight,
  pantheon,
}: GetFightersParams): DetailedFighter[] => {
  const chaos = modifiers[FightModifier.chaos] === true;

  let spawnedPets = 0;
  const fighters: DetailedFighter[] = [];
  let positiveIndex = 0;

  [team1, team2].forEach((team, teamIndex) => {
    const { brutes } = team;

    for (const brute of brutes) {
      const teamSide = teamIndex === 0 ? 'L' : 'R';

      const pantheonMode = pantheon?.enabled
        ? (pantheon.mode ?? (clanFight ? '15v15' : '1v1'))
        : null;

      const petsDisabled = clanFight
        || (pantheonMode !== null && PANTHEON_PET_LIMITS[pantheonMode] <= 0);

      // Restore HP lost by pets for clan fights or Pantheon modes with pet cap 0
      if (petsDisabled) {
        for (const petName of keys(brute.pets)) {
          const pet = pets[petName];
          const petTier = brute.pets[petName] ?? 1;

          brute.hpModifier += pet.hpMalus[petTier - 1] ?? 0;
          brute.hpValue = getBruteHP(brute);
        }
      }

      // Skills
      const tieredSkills: Partial<Record<SkillName, Tiered<Skill>>> = {};

      for (const [skillName, tier] of entries(brute.skills)) {
        tieredSkills[skillName] = {
          ...structuredClone(skills[skillName]),
          tier,
        };
      }

      // Weapons
      let tieredWeapons: Partial<Record<WeaponName, Tiered<Weapon>>> = {};

      for (const [weaponName, tier] of entries(brute.weapons)) {
        tieredWeapons[weaponName] = {
          ...structuredClone(weapons[weaponName]),
          tier,
        };
      }

      let weaponBeltOrder: WeaponName[] | undefined;

      let weaponItemsMap: Partial<
        Record<WeaponName, { rarity: ItemRarity; forgeLevel: number }>
      > | undefined;

      if (pantheon?.enabled) {
        weaponItemsMap = pantheon.weaponItemsByBruteId?.[brute.id];

        const godProfile = pantheon.godsByBruteId?.[brute.id];

        const lockSubject = {
          level: brute.level,
          isGodState: godProfile?.isGodState ?? false,
          isFallenGod: godProfile?.isFallenGod ?? false,
        };

        const eligibleWeapons = keys(brute.weapons).filter((weaponName) => {
          const rarity = weaponItemsMap?.[weaponName]?.rarity
            ?? getPantheonWeaponRarityId(weaponName);

          return canBruteEquipRarity(rarity, lockSubject).allowed;
        });

        weaponBeltOrder = normalizeWeaponBelt(
          eligibleWeapons,
          pantheon.beltByBruteId?.[brute.id],
        );
        tieredWeapons = filterWeaponsToBelt(tieredWeapons, weaponBeltOrder);
      }

      // Brute stats: read raw pre-Pantheon base snapshot when present so God/Aura/Title/Gear
      // bonuses are applied exactly once in combat and match the Cell display.
      const baseStats = brute.pantheonBaseStats ?? brute;
      const petOwnerStats = brute.pantheonBaseStats ?? brute;

      positiveIndex++;

      const fighter: DetailedFighter = {
        id: brute.id,
        eventId: brute.eventId ?? undefined,
        index: positiveIndex,
        team: teamSide,
        name: brute.name,
        // Add minimal visual data to still be able to display the fight if the brute was deleted
        gender: brute.gender,
        colors: brute.colors,
        body: brute.body,
        rank: brute.ranking as BruteRanking,
        level: brute.level,
        pupilsCount: brute.pupilsCount,
        type: 'brute',
        maxHp: baseStats.hpValue,
        hp: baseStats.hpValue,
        strength: baseStats.strengthValue,
        agility: baseStats.agilityValue,
        speed: baseStats.speedValue,
        criticalChance: BASE_FIGHTER_STATS.criticalChance,
        criticalDamage: BASE_FIGHTER_STATS.criticalDamage,
        regeneration: 0,
        initiative: (randomBetween(0, 10) - baseStats.speedValue) / 100,
        hitSpeed: 0,
        tempo: getTempo(baseStats.speedValue),
        baseDamage: BARE_HANDS_DAMAGE,
        counter: 0,
        combo: 0,
        deflect: 0,
        reversal: 0,
        block: 0,
        accuracy: 0,
        armor: 0,
        disarm: 0,
        weaponGrip: 0,
        sabotage: 0,
        evasion: 0,
        reach: 0,
        determination: 0,
        resistant: 0,
        ironHead: 0,
        size: 1,
        bodybuilder: false,
        survival: false,
        balletShoes: false,
        retryAttack: false,
        fastMetabolism: null,
        skills: tieredSkills,
        weapons: tieredWeapons,
        reloadableSkills: getReloadableSkills(structuredClone(tieredSkills)),
        reloadableWeapons: structuredClone(tieredWeapons),
        shield: false,
        activeSkills: [],
        activeWeapon: null,
        keepWeaponChance: 0,
        poisonedBy: null,
        trapped: false,
        hitBy: {},
        weaponBeltOrder,
        pantheonWeaponItems: weaponItemsMap,
      };

      handleSkills(chaos, fighter, Boolean(pantheon?.enabled));

      if (pantheon?.enabled) {
        applyPantheonExtraSkillScaling(fighter);
        applyDivinePreCombatToBrute(fighter, pantheon.godsByBruteId?.[brute.id]);
        applyTitlePreCombatToBrute(fighter, pantheon.titlesByBruteId?.[brute.id]);

        const rawAppearance = 'heroAppearance' in brute
          ? brute.heroAppearance
          : undefined;

        const equippedVisuals = extractHeroEquippedVisuals(
          pantheon.godsByBruteId?.[brute.id]?.equipmentItems,
        ) ?? extractHeroEquippedVisuals(brute.equipmentItems);

        fighter.pantheonHero = {
          appearance: resolveBruteHeroAppearance({
            id: brute.id,
            name: brute.name,
            gender: brute.gender,
            heroAppearance: rawAppearance,
          }),
          ...(equippedVisuals ? { equippedVisuals } : {}),
        };
      }

      fighters.push(fighter);

      // No pets in clan fights or Pantheon modes with cap 0
      if (petsDisabled) {
        continue;
      }

      const activePets = pantheonMode !== null
        ? selectPetsForMode(brute.pets, pantheonMode)
        : entries(brute.pets);

      // Pets stats
      for (const [petName, tier] of activePets) {
        const pet = {
          ...pets[petName],
          tier,
        };

        spawnedPets++;

        const petFighter: DetailedFighter = {
          id: `${-spawnedPets}`,
          index: -spawnedPets,
          team: teamSide,
          name: petName,
          rank: 0,
          level: 0,
          type: 'pet' as const,
          master: brute.id,
          maxHp: getPetScaledStat(chaos, petOwnerStats, pet, 'hp'),
          hp: getPetScaledStat(chaos, petOwnerStats, pet, 'hp'),
          strength: getPetScaledStat(chaos, petOwnerStats, pet, 'strength'),
          agility: getPetScaledStat(chaos, petOwnerStats, pet, 'agility'),
          speed: getPetScaledStat(chaos, petOwnerStats, pet, 'speed'),
          criticalChance: BASE_FIGHTER_STATS.criticalChance,
          criticalDamage: BASE_FIGHTER_STATS.criticalDamage,
          regeneration: 0,
          initiative: getPetScaledStat(chaos, petOwnerStats, pet, 'initiative', 2) + randomBetween(0, 10) / 100,
          hitSpeed: 0,
          tempo: getTempo(getPetScaledStat(chaos, petOwnerStats, pet, 'speed')),
          baseDamage: getPetScaledStat(chaos, petOwnerStats, pet, 'damage'),
          counter: getPetScaledStat(chaos, petOwnerStats, pet, 'counter', 2),
          combo: getPetScaledStat(chaos, petOwnerStats, pet, 'combo', 2),
          deflect: 0,
          reversal: getPetScaledStat(chaos, petOwnerStats, pet, 'counter', 2),
          block: getPetScaledStat(chaos, petOwnerStats, pet, 'block', 2),
          accuracy: getPetScaledStat(chaos, petOwnerStats, pet, 'accuracy', 2),
          reach: 0,
          armor: 0,
          disarm: getPetScaledStat(chaos, petOwnerStats, pet, 'disarm', 2),
          weaponGrip: 0,
          sabotage: 0,
          evasion: getPetScaledStat(chaos, petOwnerStats, pet, 'evasion', 2),
          determination: 0,
          resistant: 0,
          ironHead: 0,
          size: 1,
          bodybuilder: false,
          survival: false,
          balletShoes: false,
          retryAttack: false,
          fastMetabolism: null,
          skills: {},
          weapons: {},
          reloadableSkills: {},
          reloadableWeapons: {},
          shield: false,
          activeSkills: [],
          activeWeapon: null,
          keepWeaponChance: 0,
          poisonedBy: null,
          trapped: false,
          hitBy: {},
        };

        if (pantheon?.enabled) {
          const petLevel = pantheon.petLevelsByBruteId?.[brute.id]?.[petName] ?? 1;
          const petStars = pantheon.petStarsByBruteId?.[brute.id]?.[petName] ?? 1;
          const equippedTitle = pantheon.titlesByBruteId?.[brute.id];

          applyPetLevelScaling(petFighter, petLevel, fighter, petStars, equippedTitle);
          applyDivinePreCombatToPet(petFighter, fighter, pantheon.godsByBruteId?.[brute.id]);
        }

        fighters.push(petFighter);
      }
    }

    // Backup stats
    for (const backup of team.backups) {
      const backupMaster = team.brutes[0];

      if (!backupMaster) {
        throw new Error('Backup master not found');
      }

      // Arrives at a random time
      const arrivesAt = randomBetween(1, 500) / 100;
      // Skills
      const tieredSkills: Partial<Record<SkillName, Tiered<Skill>>> = {};

      for (const [skillName, tier] of entries(backup.skills)) {
        tieredSkills[skillName] = {
          ...structuredClone(skills[skillName]),
          tier,
        };
      }

      // Weapons
      const tieredWeapons: Partial<Record<WeaponName, Tiered<Weapon>>> = {};

      for (const [weaponName, tier] of entries(backup.weapons)) {
        tieredWeapons[weaponName] = {
          ...structuredClone(weapons[weaponName]),
          tier,
        };
      }

      spawnedPets++;

      const backupFighter: DetailedFighter = {
        id: `${-spawnedPets}`,
        index: -spawnedPets,
        team: teamIndex === 0 ? 'L' : 'R',
        name: backup.name,
        // Add minimal visual data to still be able to display the fight if the brute was deleted
        gender: backup.gender,
        colors: backup.colors,
        body: backup.body,
        rank: backup.ranking as BruteRanking,
        level: backup.level,
        type: 'brute' as const,
        master: backupMaster.id,
        arrivesAtInitiative: arrivesAt,
        leavesAtInitiative: arrivesAt + (ExtraTieredSkillData[SkillName.backup]?.[
          (backupMaster.skills[SkillName.backup] ?? 0) - 1
        ] ?? 0),
        maxHp: backup.hpValue,
        hp: backup.hpValue,
        strength: backup.strengthValue,
        agility: backup.agilityValue,
        speed: backup.speedValue,
        criticalChance: BASE_FIGHTER_STATS.criticalChance,
        criticalDamage: BASE_FIGHTER_STATS.criticalDamage,
        regeneration: 0,
        initiative: arrivesAt,
        hitSpeed: 0,
        tempo: getTempo(backup.speedValue),
        baseDamage: BARE_HANDS_DAMAGE,
        counter: 0,
        combo: 0,
        deflect: 0,
        reversal: 0,
        block: 0,
        accuracy: 0,
        armor: 0,
        disarm: 0,
        weaponGrip: 0,
        sabotage: 0,
        evasion: 0,
        reach: 0,
        determination: 0,
        resistant: 0,
        ironHead: 0,
        size: 1,
        bodybuilder: false,
        survival: false,
        balletShoes: false,
        retryAttack: false,
        fastMetabolism: null,
        skills: tieredSkills,
        weapons: tieredWeapons,
        reloadableSkills: getReloadableSkills(structuredClone(tieredSkills)),
        reloadableWeapons: structuredClone(tieredWeapons),
        shield: false,
        activeSkills: [],
        activeWeapon: null,
        keepWeaponChance: 0,
        poisonedBy: null,
        trapped: false,
        hitBy: {},
      };

      handleSkills(chaos, backupFighter);

      // Reset initiative to arrive at the desired time
      backupFighter.initiative = arrivesAt;

      fighters.push(backupFighter);
    }

    // Boss
    for (const boss of team.bosses) {
      positiveIndex++;
      spawnedPets++;

      fighters.push({
        id: `${-spawnedPets}`,
        index: positiveIndex,
        team: teamIndex === 0 ? 'L' : 'R',
        name: boss.name,
        rank: 0,
        level: 0,
        type: 'boss' as const,
        maxHp: boss.hp,
        hp: boss.startHP,
        strength: boss.strength,
        agility: boss.agility,
        speed: boss.speed,
        criticalChance: BASE_FIGHTER_STATS.criticalChance,
        criticalDamage: BASE_FIGHTER_STATS.criticalDamage,
        regeneration: 0,
        initiative: boss.initiative + randomBetween(0, 10) / 100,
        hitSpeed: 0,
        tempo: getTempo(boss.speed),
        baseDamage: boss.damage,
        counter: boss.counter,
        combo: boss.combo,
        deflect: 0,
        reversal: boss.counter,
        block: boss.block,
        accuracy: boss.accuracy,
        reach: boss.reach,
        armor: 0,
        disarm: boss.disarm,
        weaponGrip: 0,
        sabotage: 0,
        evasion: boss.evasion,
        determination: 0,
        resistant: 0,
        ironHead: 0,
        size: 1,
        bodybuilder: false,
        survival: false,
        balletShoes: false,
        retryAttack: false,
        fastMetabolism: null,
        skills: {},
        weapons: {},
        reloadableSkills: {},
        reloadableWeapons: {},
        shield: false,
        activeSkills: [],
        activeWeapon: null,
        keepWeaponChance: 0,
        poisonedBy: null,
        trapped: false,
        hitBy: {},
      });
    }
  });

  return fighters;
};
