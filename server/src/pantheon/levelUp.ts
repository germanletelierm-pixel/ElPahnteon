import { randomUUID } from 'node:crypto';
import {
  canLevelUp,
  clampPetStars,
  ExpectedError,
  generatePantheonLevelUpOptions,
  getBruteHP,
  getPantheonWeaponRarityId,
  getTieredPets,
  getTieredSkills,
  getXPNeeded,
  InvalidAPIUseError,
  isUuid,
  LimitError,
  NotFoundError,
  PANTHEON_DIAMOND_REROLL_COST,
  PANTHEON_GOLD_REROLL_COST,
  PANTHEON_LEVEL_UP_CHOICES_COUNT,
  PANTHEON_MAX_DIAMOND_REROLLS,
  PANTHEON_MAX_GOLD_REROLLS,
  PANTHEON_PET_MAX_STARS,
  PantheonCurrency,
  PantheonLevelUpChooseResponse,
  PantheonLevelUpOfferResponse,
  PantheonLevelUpOption,
  pets,
  resolvePantheonWeekendEvent,
} from '@labrute/core';
import {
  DestinyChoiceSide, DestinyChoiceType, Lang, LogType, PetName,
  Prisma, PrismaClient, SkillName, WeaponName,
} from '@labrute/prisma';
import type { Request, Response } from 'express';
import { LOGGER } from '../context.js';
import { auth } from '../utils/auth.js';
import { checkLevelUpAchievements } from '../utils/brute/checkLevelUpAchievements.js';
import { createBot } from '../utils/brute/generateBot.js';
import { getOpponents } from '../utils/brute/getOpponents.js';
import { updateBruteData } from '../utils/brute/updateBruteData.js';
import { updateClanPoints } from '../utils/clan/updateClanPoints.js';
import { lock } from '../utils/lock.js';
import { sendError } from '../utils/sendError.js';
import { increaseLevelUpStats } from '../utils/stats/updateStats.js';
import { traced } from '../utils/trace.js';
import { translate } from '../utils/translate.js';
import { recordCurrencyDelta } from './currencyLedger.js';
import { incrementUserDailyMissionProgress } from './missions.js';
import { toPetStarsMap } from './petReform.js';

const loadBrutePetStars = async (
  tx: Prisma.TransactionClient,
  bruteId: string,
): Promise<Partial<Record<PetName, number>>> => {
  const rows = await traced('pantheon.levelUp.loadPetStars', () => tx.brutePet.findMany({
    where: { bruteId },
    select: {
      pet: true,
      stars: true,
    },
  }));

  return toPetStarsMap(rows);
};

type LevelUpRerollBody = {
  currency?: unknown;
};

type LevelUpChooseBody = {
  optionId?: unknown;
};

type OfferRow = {
  id: string;
  bruteId: string;
  targetLevel: number;
  resets: number;
  options: Prisma.JsonValue;
  goldRerollsUsed: number;
  diamondRerollsUsed: number;
  consumedAt: Date | null;
  chosenOptionIndex: number | null;
};

const parseStoredOptions = (
  raw: Prisma.JsonValue,
): [PantheonLevelUpOption, PantheonLevelUpOption, PantheonLevelUpOption] => {
  if (!Array.isArray(raw) || raw.length !== PANTHEON_LEVEL_UP_CHOICES_COUNT) {
    throw new Error('Stored LevelUpOffer options are invalid');
  }

  const parsed = raw as unknown as PantheonLevelUpOption[];

  if (!parsed[0] || !parsed[1] || !parsed[2]) {
    throw new Error('Stored LevelUpOffer options are incomplete');
  }

  return [parsed[0], parsed[1], parsed[2]];
};

const getEffectiveGoldRerollCost = (now = new Date()): number => {
  const weekendState = resolvePantheonWeekendEvent(
    now,
    process.env.PANTHEON_FORCE_WEEKEND_EVENT,
  );

  const discount = weekendState.active ? weekendState.event.goldRerollDiscountPct : 0;

  return Math.max(1, Math.round(PANTHEON_GOLD_REROLL_COST * (1 - (discount / 100))));
};

const toOfferResponse = (
  offer: Pick<OfferRow, 'targetLevel' | 'options' | 'goldRerollsUsed' | 'diamondRerollsUsed'>,
  userBalances: { gold: number; diamonds: number },
): PantheonLevelUpOfferResponse => ({
  targetLevel: offer.targetLevel,
  options: parseStoredOptions(offer.options),
  goldRerollsUsed: offer.goldRerollsUsed,
  diamondRerollsUsed: offer.diamondRerollsUsed,
  maxGoldRerolls: PANTHEON_MAX_GOLD_REROLLS,
  maxDiamondRerolls: PANTHEON_MAX_DIAMOND_REROLLS,
  goldRerollCost: getEffectiveGoldRerollCost(),
  diamondRerollCost: PANTHEON_DIAMOND_REROLL_COST,
  userGold: userBalances.gold,
  userDiamonds: userBalances.diamonds,
});

const getOrCreateLockedOffer = async (
  tx: Prisma.TransactionClient,
  brute: {
    id: string;
    level: number;
    resets: number;
    pets: PetName[];
    skills: SkillName[];
    weapons: WeaponName[];
  },
): Promise<OfferRow> => {
  const targetLevel = brute.level + 1;

  const findLocked = async (): Promise<OfferRow | undefined> => {
    const rows = await traced('pantheon.levelUp.lockOffer', () => tx.$queryRaw<OfferRow[]>`
      SELECT
        id,
        "bruteId",
        "targetLevel",
        resets,
        options,
        "goldRerollsUsed",
        "diamondRerollsUsed",
        "consumedAt",
        "chosenOptionIndex"
      FROM "LevelUpOffer"
      WHERE "bruteId" = ${brute.id}::uuid
        AND "targetLevel" = ${targetLevel}
        AND resets = ${brute.resets}
      FOR UPDATE
    `);

    return rows[0];
  };

  let existing = await findLocked();

  if (existing) {
    return existing;
  }

  const petStarsByPet = await loadBrutePetStars(tx, brute.id);
  const generated = generatePantheonLevelUpOptions(brute, randomUUID, petStarsByPet);

  await traced('pantheon.levelUp.createOffer', () => tx.levelUpOffer.createMany({
    data: [{
      bruteId: brute.id,
      targetLevel,
      resets: brute.resets,
      options: generated as unknown as Prisma.InputJsonValue,
    }],
    skipDuplicates: true,
  }));

  existing = await findLocked();

  if (!existing) {
    throw new Error('Failed to load newly created LevelUpOffer');
  }

  return existing;
};

const assertCanLevelUpEvent = async (
  tx: Prisma.TransactionClient,
  brute: { eventId: string | null; level: number },
  user: { lang: Lang },
) => {
  if (!brute.eventId) {
    return;
  }

  const { eventId } = brute;

  const event = await traced('pantheon.levelUp.findEvent', () => tx.event.findFirst({
    where: { id: eventId },
    select: { maxLevel: true },
  }));

  if (!event) {
    throw new NotFoundError(translate('eventNotFound', user));
  }

  if (brute.level >= event.maxLevel) {
    throw new LimitError(translate('eventMaxLevelReached', user));
  }
};

export const PantheonLevelUp = {
  getOffer: (prisma: PrismaClient) => async (
    req: Request<{ name: string }>,
    res: Response<PantheonLevelUpOfferResponse>,
  ) => {
    try {
      const authed = await auth(prisma, req);
      const bruteName = req.params.name?.trim();

      if (!bruteName) {
        throw new InvalidAPIUseError(authed, translate('invalidParameters', authed));
      }

      const response = await prisma.$transaction(async (tx) => {
        const userRow = await lock.User(tx, authed.id, ['gold', 'diamonds']);

        if (!userRow) {
          throw new NotFoundError(translate('userNotFound', authed));
        }

        const brute = await lock.OwnedBrute(tx, authed.id, bruteName, [
          'level',
          'resets',
          'xp',
          'pets',
          'skills',
          'weapons',
          'eventId',
        ]);

        if (!brute) {
          throw new NotFoundError(translate('bruteNotFound', authed));
        }

        if (!canLevelUp(brute)) {
          throw new LimitError(translate('bruteCannotLevelUp', authed));
        }

        await assertCanLevelUpEvent(tx, brute, authed);

        const offer = await getOrCreateLockedOffer(tx, brute);

        if (offer.consumedAt) {
          throw new LimitError(translate('bruteCannotLevelUp', authed));
        }

        return toOfferResponse(offer, userRow);
      });

      res.status(200).send(response);
    } catch (error) {
      sendError(res, error);
    }
  },

  reroll: (prisma: PrismaClient) => async (
    req: Request<{ name: string }, unknown, LevelUpRerollBody>,
    res: Response<PantheonLevelUpOfferResponse>,
  ) => {
    try {
      const authed = await auth(prisma, req);
      const bruteName = req.params.name?.trim();
      const rawCurrency = req.body?.currency;

      if (!bruteName || (rawCurrency !== 'GOLD' && rawCurrency !== 'DIAMONDS')) {
        throw new InvalidAPIUseError(authed, translate('invalidParameters', authed));
      }

      const currency: PantheonCurrency = rawCurrency;

      const response = await prisma.$transaction(async (tx) => {
        const userRow = await lock.User(tx, authed.id, ['gold', 'diamonds']);

        if (!userRow) {
          throw new NotFoundError(translate('userNotFound', authed));
        }

        const brute = await lock.OwnedBrute(tx, authed.id, bruteName, [
          'level',
          'resets',
          'xp',
          'pets',
          'skills',
          'weapons',
          'eventId',
        ]);

        if (!brute) {
          throw new NotFoundError(translate('bruteNotFound', authed));
        }

        if (!canLevelUp(brute)) {
          throw new LimitError(translate('bruteCannotLevelUp', authed));
        }

        await assertCanLevelUpEvent(tx, brute, authed);

        const offer = await getOrCreateLockedOffer(tx, brute);

        if (offer.consumedAt) {
          throw new LimitError(translate('bruteCannotLevelUp', authed));
        }

        if (currency === 'GOLD') {
          if (offer.goldRerollsUsed >= PANTHEON_MAX_GOLD_REROLLS) {
            throw new LimitError('Maximum gold rerolls reached for this level');
          }
        } else if (offer.diamondRerollsUsed >= PANTHEON_MAX_DIAMOND_REROLLS) {
          throw new LimitError('Maximum diamond rerolls reached for this level');
        }

        const cost = currency === 'GOLD'
          ? getEffectiveGoldRerollCost()
          : PANTHEON_DIAMOND_REROLL_COST;

        const nextRerollIndex = currency === 'GOLD'
          ? offer.goldRerollsUsed + 1
          : offer.diamondRerollsUsed + 1;

        const ledger = await recordCurrencyDelta(tx, {
          userId: userRow.id,
          currency,
          delta: -cost,
          reason: currency === 'GOLD'
            ? 'LEVEL_UP_REROLL_GOLD'
            : 'LEVEL_UP_REROLL_DIAMONDS',
          metadata: {
            bruteId: brute.id,
            bruteName,
            targetLevel: offer.targetLevel,
            rerollIndex: nextRerollIndex,
          },
        });

        const petStarsByPet = await loadBrutePetStars(tx, brute.id);
        const nextOptions = generatePantheonLevelUpOptions(brute, randomUUID, petStarsByPet);

        const updatedOffer = await traced('pantheon.levelUp.updateOffer', () => tx.levelUpOffer.update({
          where: { id: offer.id },
          data: {
            options: nextOptions as unknown as Prisma.InputJsonValue,
            ...(currency === 'GOLD'
              ? { goldRerollsUsed: { increment: 1 } }
              : { diamondRerollsUsed: { increment: 1 } }),
          },
        }));

        return toOfferResponse(updatedOffer, {
          gold: ledger.gold,
          diamonds: ledger.diamonds,
        });
      });

      res.status(200).send(response);
    } catch (error) {
      sendError(res, error);
    }
  },

  choose: (prisma: PrismaClient) => async (
    req: Request<{ name: string }, unknown, LevelUpChooseBody>,
    res: Response<PantheonLevelUpChooseResponse>,
  ) => {
    try {
      const authed = await auth(prisma, req);
      const bruteName = req.params.name?.trim();

      const optionId = typeof req.body?.optionId === 'string'
        ? req.body.optionId
        : '';

      if (!bruteName || !optionId || !isUuid(optionId)) {
        throw new InvalidAPIUseError(authed, translate('invalidParameters', authed));
      }

      const result = await prisma.$transaction(async (tx) => {
        const brute = await lock.OwnedBrute(tx, authed.id, bruteName, [
          'level',
          'resets',
          'xp',
          'destinyPath',
          'skills',
          'hpStat',
          'strengthStat',
          'agilityStat',
          'speedStat',
          'hpModifier',
          'strengthModifier',
          'agilityModifier',
          'speedModifier',
          'hpValue',
          'strengthValue',
          'agilityValue',
          'speedValue',
          'pets',
          'weapons',
          'clanId',
          'ranking',
          'ascensions',
          'lastFight',
          'fightsLeft',
          'eventId',
        ]);

        if (!brute) {
          throw new NotFoundError(translate('bruteNotFound', authed));
        }

        await assertCanLevelUpEvent(tx, brute, authed);

        const xpNeeded = getXPNeeded(brute.level + 1);

        if (brute.xp < xpNeeded) {
          throw new LimitError(translate('notEnoughXP', authed));
        }

        const offer = await getOrCreateLockedOffer(tx, brute);

        if (offer.consumedAt) {
          throw new LimitError(translate('bruteCannotLevelUp', authed));
        }

        const options = parseStoredOptions(offer.options);
        const chosenIndex = options.findIndex((option) => option.id === optionId);
        const chosenOption = chosenIndex >= 0 ? options[chosenIndex] : undefined;

        if (!chosenOption) {
          throw new ExpectedError('Selected option is not part of the active level-up offer');
        }

        const bruteSkills = getTieredSkills(brute, {});
        const brutePets = getTieredPets(brute);

        if (
          chosenOption.type === DestinyChoiceType.weapon
          && chosenOption.weapon
          && brute.weapons.includes(chosenOption.weapon)
        ) {
          throw new ExpectedError('Weapon already owned');
        }

        if (
          chosenOption.type === DestinyChoiceType.skill
          && chosenOption.skill
          && (bruteSkills[chosenOption.skill] ?? 0) >= 3
        ) {
          throw new LimitError(translate('maxTierReached', authed));
        }

        let isPetAscension = false;
        let ascendedPetName: PetName | null = null;
        let nextPetStars = 1;

        if (chosenOption.type === DestinyChoiceType.pet && chosenOption.pet) {
          const ownedTier = brutePets[chosenOption.pet] ?? 0;

          const wantsAscension = Boolean(
            ownedTier >= 1
            && (chosenOption.petAscension || ownedTier >= pets[chosenOption.pet].hp.length),
          );

          if (wantsAscension) {
            const existingPet = await tx.brutePet.findUnique({
              where: {
                bruteId_pet: {
                  bruteId: brute.id,
                  pet: chosenOption.pet,
                },
              },
              select: { stars: true },
            });

            const currentStars = clampPetStars(existingPet?.stars ?? 1);

            if (currentStars >= PANTHEON_PET_MAX_STARS) {
              throw new LimitError(translate('maxTierReached', authed));
            }

            isPetAscension = true;
            ascendedPetName = chosenOption.pet;
            nextPetStars = currentStars + 1;
          }
        }

        const destinyPath = [...brute.destinyPath, DestinyChoiceSide.LEFT];

        const destinyChoice = await traced('pantheon.levelUp.upsertDestinyChoice', () => tx.destinyChoice.upsert({
          where: {
            bruteId_path: {
              bruteId: brute.id,
              path: destinyPath,
            },
          },
          update: {
            type: chosenOption.type,
            skill: chosenOption.skill ?? null,
            weapon: chosenOption.weapon ?? null,
            pet: chosenOption.pet ?? null,
            stat1: chosenOption.stat1 ?? null,
            stat1Value: chosenOption.stat1Value ?? null,
            stat2: chosenOption.stat2 ?? null,
            stat2Value: chosenOption.stat2Value ?? null,
          },
          create: {
            bruteId: brute.id,
            path: destinyPath,
            type: chosenOption.type,
            skill: chosenOption.skill ?? null,
            weapon: chosenOption.weapon ?? null,
            pet: chosenOption.pet ?? null,
            stat1: chosenOption.stat1 ?? null,
            stat1Value: chosenOption.stat1Value ?? null,
            stat2: chosenOption.stat2 ?? null,
            stat2Value: chosenOption.stat2Value ?? null,
          },
        }));

        const oldBrute = {
          ...brute,
          destinyPath: [...brute.destinyPath],
          pets: [...brute.pets],
          skills: [...brute.skills],
          weapons: [...brute.weapons],
        };

        let updatedBruteData: Partial<typeof brute>;

        if (isPetAscension && ascendedPetName) {
          // Star Ascension NEVER duplicates brute.pets or re-applies hpMalus.
          const nextLevel = brute.level + 1;

          updatedBruteData = {
            level: nextLevel,
            hpValue: getBruteHP({
              level: nextLevel,
              hpStat: brute.hpStat,
              hpModifier: brute.hpModifier,
            }),
          };

          const petToAscend = ascendedPetName;

          await traced('pantheon.levelUp.ascendPet', () => tx.brutePet.upsert({
            where: {
              bruteId_pet: {
                bruteId: brute.id,
                pet: petToAscend,
              },
            },
            update: { stars: nextPetStars },
            create: {
              bruteId: brute.id,
              pet: petToAscend,
              level: 1,
              xp: 0,
              stars: nextPetStars,
            },
          }));
        } else {
          const { id: _id, ...regularData } = updateBruteData(brute, destinyChoice);

          updatedBruteData = regularData;

          if (chosenOption.type === DestinyChoiceType.skill && chosenOption.skill) {
            const upgradedSkill = chosenOption.skill;
            const nextSkillLevel = Math.min(3, (bruteSkills[upgradedSkill] ?? 0) + 1);

            await traced('pantheon.levelUp.upsertSkillProgress', () => tx.bruteSkillProgress.upsert({
              where: {
                bruteId_skill: {
                  bruteId: brute.id,
                  skill: upgradedSkill,
                },
              },
              update: { level: nextSkillLevel },
              create: {
                bruteId: brute.id,
                skill: upgradedSkill,
                level: nextSkillLevel,
              },
            }));
          }

          if (chosenOption.type === DestinyChoiceType.pet && chosenOption.pet) {
            const unlockedPet = chosenOption.pet;

            await traced('pantheon.levelUp.initPet', () => tx.brutePet.upsert({
              where: {
                bruteId_pet: {
                  bruteId: brute.id,
                  pet: unlockedPet,
                },
              },
              update: {},
              create: {
                bruteId: brute.id,
                pet: unlockedPet,
                level: 1,
                xp: 0,
                stars: 1,
              },
            }));
          }

          if (chosenOption.type === DestinyChoiceType.weapon && chosenOption.weapon) {
            const unlockedWeapon = chosenOption.weapon;

            await traced('pantheon.levelUp.initWeaponItem', () => tx.bruteWeaponItem.upsert({
              where: {
                bruteId_weapon: {
                  bruteId: brute.id,
                  weapon: unlockedWeapon,
                },
              },
              update: {},
              create: {
                bruteId: brute.id,
                weapon: unlockedWeapon,
                rarity: getPantheonWeaponRarityId(unlockedWeapon),
                forgeLevel: 0,
              },
            }));
          }
        }

        const updatedBrute = await traced('pantheon.levelUp.updateBrute', () => tx.brute.update({
          where: { id: brute.id },
          data: {
            ...updatedBruteData,
            destinyPath: { push: DestinyChoiceSide.LEFT },
            xp: { decrement: xpNeeded },
            lastActiveAt: new Date(),
          },
          include: {
            brutePets: {
              select: {
                pet: true,
                level: true,
                xp: true,
                stars: true,
              },
            },
            skillProgress: {
              select: {
                skill: true,
                level: true,
              },
            },
            godProgress: {
              select: {
                god: true,
                level: true,
                unlockedNodeIds: true,
                completedAt: true,
                order: true,
              },
              orderBy: { order: 'asc' },
            },
            weaponItems: {
              select: {
                weapon: true,
                rarity: true,
                forgeLevel: true,
              },
            },
            equipmentItems: {
              select: {
                id: true,
                slot: true,
                templateKey: true,
                rarity: true,
                forgeLevel: true,
                equipped: true,
                bonusStats: true,
              },
            },
          },
        }));

        await traced('pantheon.levelUp.consumeOffer', () => tx.levelUpOffer.update({
          where: { id: offer.id },
          data: {
            consumedAt: new Date(),
            chosenOptionIndex: chosenIndex,
          },
          select: { id: true },
        }));

        await checkLevelUpAchievements(tx, updatedBrute, destinyChoice, oldBrute);

        let opponents = await getOpponents(tx, updatedBrute);

        if (opponents.length === 0) {
          LOGGER.log(`No opponents found for brute ${updatedBrute.name} (level ${updatedBrute.level}). Generating bots...`);

          for (const levelOffset of [-2, -1, 0, 1, 2]) {
            await createBot(tx, Math.max(1, updatedBrute.level + levelOffset));
          }

          opponents = await getOpponents(tx, updatedBrute);
        }

        await traced('pantheon.levelUp.updateOpponents', () => tx.brute.update({
          where: { id: updatedBrute.id },
          data: {
            opponents: {
              set: opponents.map((o) => ({ id: o.id })),
            },
            opponentsGeneratedAt: new Date(),
          },
          select: { id: true },
        }));

        await traced('pantheon.levelUp.createLog', () => tx.log.create({
          data: {
            currentBrute: { connect: { id: updatedBrute.id } },
            type: LogType.up,
            destinyChoice: { connect: { id: destinyChoice.id } },
            level: updatedBrute.level,
          },
          select: { id: true },
        }));

        if (updatedBrute.masterId) {
          await traced('pantheon.levelUp.createMasterLog', () => tx.log.create({
            data: {
              currentBrute: { connect: { id: updatedBrute.masterId as string } },
              type: LogType.childup,
              brute: updatedBrute.name,
            },
            select: { id: true },
          }));
        }

        if (brute.clanId) {
          await updateClanPoints(tx, brute.clanId, 'add', updatedBrute, oldBrute);
        }

        await incrementUserDailyMissionProgress(tx, authed.id, ['progress_step_1'], 1);

        return {
          updatedBrute,
          brute,
          destinyChoice,
        };
      });

      increaseLevelUpStats({
        prisma,
        user: authed,
        brute: result.brute,
        choices: [result.destinyChoice],
        chosenId: result.destinyChoice.id,
      });

      res.status(200).send({ brute: result.updatedBrute });
    } catch (error) {
      sendError(res, error);
    }
  },
};
