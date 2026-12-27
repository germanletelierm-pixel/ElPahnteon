import {
  BrutePetProgress,
  calculatePantheonRankedElo,
  canLevelUp,
  evaluateUnlockedPantheonTitles,
  FightLogTemplateCount,
  getCalculatedBrute,
  getPantheonRankedDivision,
  getPantheonRankedWinGoldReward,
  getTieredPets,
  InvalidAPIUseError,
  isPantheonRankedDivision,
  isPantheonTitleId,
  isWinner,
  LimitError,
  NotFoundError,
  PANTHEON_FIGHT_COOLDOWN_MS,
  PANTHEON_MAX_BRUTE_LEVEL,
  PANTHEON_RANKED_DIVISIONS,
  PantheonFightOptions,
  PantheonRankedEntryDTO,
  PantheonRankedFightResponse,
  PantheonRankedLeaderboardResponse,
  PantheonRankedOpponentsResponse,
  PantheonUpdateTitleResponse,
  applyPetXpGain,
  getPetFightXpReward,
  randomBetween,
  resolvePantheonWeekendEvent,
} from '@labrute/core';
import {
  LogType, PetName, Prisma, PrismaClient,
} from '@labrute/prisma';
import type { Request, Response } from 'express';
import { auth } from '../utils/auth.js';
import { generateFightWithRetry } from '../utils/fight/generateFight.js';
import { lock } from '../utils/lock.js';
import { sendError } from '../utils/sendError.js';
import { ServerState } from '../utils/ServerState.js';
import { traced } from '../utils/trace.js';
import { translate } from '../utils/translate.js';
import { recordCurrencyDelta } from './currencyLedger.js';
import {
  assertBruteFightCooldownReady,
  claimBruteFightCooldown,
} from './fightCooldown.js';
import {
  evaluateGodInactivity,
  getFallenGodVictoryUpdate,
  toCombatGodProfile,
} from './gods.js';
import { incrementUserDailyMissionProgress } from './missions.js';
import { toWeaponItemsMap } from './forging.js';
import { toPetStarsMap, selectPetsForMode } from './petReform.js';
import { getValidatedEquippedTitle } from './titleCombat.js';

const toPetLevelsMap = (
  rows: readonly BrutePetProgress[] | undefined,
): Partial<Record<PetName, number>> => {
  const levels: Partial<Record<PetName, number>> = {};

  if (!rows) {
    return levels;
  }

  for (const row of rows) {
    levels[row.pet] = row.level;
  }

  return levels;
};

type RankedBruteRow = {
  id: string;
  name: string;
  level: number;
  gender: string;
  body: string;
  colors: string;
  heroAppearance?: unknown;
  rankedRating: number;
  rankedWins: number;
  rankedLosses: number;
  rankedPeakRating: number;
  equippedTitle: string | null;
  userId: string | null;
};

const toRankedEntryDTO = (row: RankedBruteRow): PantheonRankedEntryDTO => ({
  bruteId: row.id,
  name: row.name,
  level: row.level,
  gender: row.gender,
  body: row.body,
  colors: row.colors,
  heroAppearance: row.heroAppearance,
  rankedRating: row.rankedRating,
  rankedWins: row.rankedWins,
  rankedLosses: row.rankedLosses,
  rankedPeakRating: row.rankedPeakRating,
  division: getPantheonRankedDivision(row.rankedRating).id,
  equippedTitle: row.equippedTitle,
  isBot: row.userId === null,
});

export const syncBruteUnlockedTitles = async (
  db: PrismaClient | Prisma.TransactionClient,
  brute: {
    id: string;
    level: number;
    victories: number;
    rankedPeakRating: number;
    pets: PetName[];
    unlockedTitles: readonly string[];
    brutePets?: readonly { level: number }[];
    godProgress?: readonly { level: number }[];
  },
  hasTitanAttempt = false,
): Promise<{
  unlockedTitles: string[];
  newlyUnlocked: string[];
}> => {
  const maxPetLevel = brute.brutePets?.reduce(
    (max, row) => Math.max(max, row.level),
    0,
  ) ?? 0;

  const maxGodLevel = brute.godProgress?.reduce(
    (max, row) => Math.max(max, row.level),
    0,
  ) ?? 0;

  const evaluated = evaluateUnlockedPantheonTitles({
    level: brute.level,
    victories: brute.victories,
    rankedPeakRating: brute.rankedPeakRating,
    petsCount: brute.pets.length,
    maxPetLevel,
    maxGodLevel,
    hasTitanAttempt,
  }, brute.unlockedTitles);

  const prevSet = new Set(brute.unlockedTitles);
  const newlyUnlocked = evaluated.filter((id) => !prevSet.has(id));

  if (newlyUnlocked.length > 0) {
    await traced('pantheon.titles.syncUnlocked', () => db.brute.update({
      where: { id: brute.id },
      data: { unlockedTitles: evaluated },
      select: { id: true },
    }));
  }

  return {
    unlockedTitles: evaluated,
    newlyUnlocked,
  };
};

type LockedRankedRow = {
  id: string;
  rankedRating: number;
  rankedPeakRating: number;
  unlockedTitles: string[];
  isGodState: boolean;
  isFallenGod: boolean;
  fallenGodRitualWins: number;
};

export const PantheonRanked = {
  leaderboard: (prisma: PrismaClient) => async (
    req: Request,
    res: Response<PantheonRankedLeaderboardResponse>,
  ) => {
    try {
      const rawDivision = typeof req.query.division === 'string'
        ? req.query.division.trim().toLowerCase()
        : '';

      const divisionFilter = isPantheonRankedDivision(rawDivision)
        ? rawDivision
        : null;

      let ratingRange: Prisma.IntFilter | undefined;

      if (divisionFilter) {
        const div = PANTHEON_RANKED_DIVISIONS.find((entry) => entry.id === divisionFilter);

        if (div) {
          ratingRange = {
            gte: div.minRating,
            ...(div.maxRating !== null ? { lte: div.maxRating } : {}),
          };
        }
      }

      const rows = await traced('pantheon.ranked.leaderboard', () => prisma.brute.findMany({
        where: {
          deletedAt: null,
          eventId: null,
          ...(ratingRange ? { rankedRating: ratingRange } : {}),
        },
        select: {
          id: true,
          name: true,
          level: true,
          gender: true,
          body: true,
          colors: true,
          heroAppearance: true,
          rankedRating: true,
          rankedWins: true,
          rankedLosses: true,
          rankedPeakRating: true,
          equippedTitle: true,
          userId: true,
        },
        orderBy: [
          { rankedRating: 'desc' },
          { rankedWins: 'desc' },
          { level: 'desc' },
        ],
        take: 50,
      }));

      res.status(200).send({
        divisionFilter,
        entries: rows.map(toRankedEntryDTO),
      });
    } catch (error) {
      sendError(res, error);
    }
  },

  opponents: (prisma: PrismaClient) => async (
    req: Request<{ name: string }>,
    res: Response<PantheonRankedOpponentsResponse>,
  ) => {
    try {
      const user = await auth(prisma, req);
      const bruteName = req.params.name?.trim();

      if (!bruteName) {
        throw new InvalidAPIUseError(user, translate('invalidParameters', user));
      }

      const brute = await traced('pantheon.ranked.findOwnBrute', () => prisma.brute.findFirst({
        where: {
          nameLower: bruteName.toLowerCase(),
          deletedAt: null,
          userId: user.id,
        },
        select: {
          id: true,
          name: true,
          level: true,
          gender: true,
          body: true,
          colors: true,
          heroAppearance: true,
          victories: true,
          pets: true,
          rankedRating: true,
          rankedWins: true,
          rankedLosses: true,
          rankedPeakRating: true,
          equippedTitle: true,
          unlockedTitles: true,
          userId: true,
          brutePets: { select: { level: true } },
          godProgress: { select: { level: true } },
        },
      }));

      if (!brute) {
        throw new NotFoundError(translate('bruteNotFound', user));
      }

      const synced = await syncBruteUnlockedTitles(prisma, brute);

      // Select nearby-rating opponents excluding the player's own brutes.
      const candidates = await traced('pantheon.ranked.candidates', () => prisma.brute.findMany({
        where: {
          deletedAt: null,
          eventId: null,
          id: { not: brute.id },
          OR: [
            { userId: null },
            { userId: { not: user.id } },
          ],
        },
        select: {
          id: true,
          name: true,
          level: true,
          gender: true,
          body: true,
          colors: true,
          heroAppearance: true,
          rankedRating: true,
          rankedWins: true,
          rankedLosses: true,
          rankedPeakRating: true,
          equippedTitle: true,
          userId: true,
        },
        orderBy: { rankedRating: 'desc' },
        take: 40,
      }));

      const sorted = candidates
        .sort((a, b) => (
          Math.abs(a.rankedRating - brute.rankedRating)
          - Math.abs(b.rankedRating - brute.rankedRating)
        ))
        .slice(0, 6);

      res.status(200).send({
        brute: {
          ...toRankedEntryDTO(brute),
          unlockedTitles: synced.unlockedTitles,
        },
        opponents: sorted.map(toRankedEntryDTO),
      });
    } catch (error) {
      sendError(res, error);
    }
  },

  fight: (prisma: PrismaClient) => async (
    req: Request<{ name: string }, unknown, { opponentName?: unknown }>,
    res: Response<PantheonRankedFightResponse>,
  ) => {
    try {
      const user = await auth(prisma, req);
      const bruteName = req.params.name?.trim();

      const opponentName = typeof req.body.opponentName === 'string'
        ? req.body.opponentName.trim()
        : '';

      if (!bruteName || !opponentName) {
        throw new InvalidAPIUseError(user, translate('invalidParameters', user));
      }

      const baseBrute1 = await traced('pantheon.ranked.fight.brute1', () => prisma.brute.findFirst({
        where: {
          nameLower: bruteName.toLowerCase(),
          deletedAt: null,
          userId: user.id,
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

      if (!baseBrute1) {
        throw new NotFoundError(translate('bruteNotFound', user));
      }

      const baseBrute2 = await traced('pantheon.ranked.fight.brute2', () => prisma.brute.findFirst({
        where: {
          nameLower: opponentName.toLowerCase(),
          deletedAt: null,
          eventId: null,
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

      if (!baseBrute2) {
        throw new NotFoundError(translate('bruteNotFound', user));
      }

      if (baseBrute2.id === baseBrute1.id || baseBrute2.userId === user.id) {
        throw new LimitError('Cannot play a Ranked match against your own brute');
      }

      const brute1Inactivity = await evaluateGodInactivity(prisma, baseBrute1);
      const brute2Inactivity = await evaluateGodInactivity(prisma, baseBrute2);

      baseBrute1.isFallenGod = brute1Inactivity.isFallenGod;
      baseBrute1.fallenGodRitualWins = brute1Inactivity.fallenGodRitualWins;
      baseBrute2.isFallenGod = brute2Inactivity.isFallenGod;
      baseBrute2.fallenGodRitualWins = brute2Inactivity.fallenGodRitualWins;

      const modifiers = await ServerState.getModifiers(prisma);
      const brute1 = getCalculatedBrute(baseBrute1, modifiers);
      const brute2 = getCalculatedBrute(baseBrute2, modifiers);

      if (canLevelUp(brute1)) {
        throw new LimitError(translate('cantFightBeforeLevelingUp', user));
      }

      assertBruteFightCooldownReady(baseBrute1.lastFightAt);

      const beltByBruteId: NonNullable<PantheonFightOptions['beltByBruteId']> = {};

      if (baseBrute1.weaponBelt.length > 0) {
        beltByBruteId[brute1.id] = baseBrute1.weaponBelt;
      }

      if (baseBrute2.weaponBelt.length > 0) {
        beltByBruteId[brute2.id] = baseBrute2.weaponBelt;
      }

      const pantheonConfig: PantheonFightOptions = {
        enabled: true,
        mode: '1v1',
        beltByBruteId,
        petLevelsByBruteId: {
          [brute1.id]: toPetLevelsMap(baseBrute1.brutePets),
          [brute2.id]: toPetLevelsMap(baseBrute2.brutePets),
        },
        petStarsByBruteId: {
          [brute1.id]: toPetStarsMap(baseBrute1.brutePets),
          [brute2.id]: toPetStarsMap(baseBrute2.brutePets),
        },
        weaponItemsByBruteId: {
          [brute1.id]: toWeaponItemsMap(baseBrute1.weaponItems),
          [brute2.id]: toWeaponItemsMap(baseBrute2.weaponItems),
        },
        godsByBruteId: {
          [brute1.id]: toCombatGodProfile(baseBrute1),
          [brute2.id]: toCombatGodProfile(baseBrute2),
        },
        titlesByBruteId: {
          [brute1.id]: getValidatedEquippedTitle(baseBrute1),
          [brute2.id]: getValidatedEquippedTitle(baseBrute2),
        },
      };

      const { data: generatedFight } = await generateFightWithRetry({
        prisma,
        team1: { brutes: [brute1] },
        team2: { brutes: [brute2] },
        modifiers,
        backups: false,
        achievements: false,
        pantheon: pantheonConfig,
      }, `${brute1.name} ranked vs ${brute2.name}`);

      const won = isWinner(brute1, generatedFight);

      const weekendState = resolvePantheonWeekendEvent(
        new Date(),
        process.env.PANTHEON_FORCE_WEEKEND_EVENT,
      );

      let xpWon = 0;

      if (brute1.level < PANTHEON_MAX_BRUTE_LEVEL) {
        const baseXp = won ? 2 : 1;

        xpWon = weekendState.active
          ? Math.round(baseXp * weekendState.event.bruteXpMultiplier)
          : baseXp;
      }

      const txResult = await prisma.$transaction(async (tx) => {
        const now = new Date();
        const cooldown = await claimBruteFightCooldown(tx, brute1.id, now);

        const lockedRows = await traced('pantheon.ranked.lockBrutes', () => tx.$queryRaw<LockedRankedRow[]>`
          SELECT
            id,
            "rankedRating",
            "rankedPeakRating",
            COALESCE("unlockedTitles"::text[], ARRAY[]::text[]) AS "unlockedTitles",
            "isGodState",
            "isFallenGod",
            "fallenGodRitualWins"
          FROM "Brute"
          WHERE id IN (${brute1.id}::uuid, ${brute2.id}::uuid)
          ORDER BY id
          FOR NO KEY UPDATE
        `);

        const locked1 = lockedRows.find((r) => r.id === brute1.id);
        const locked2 = lockedRows.find((r) => r.id === brute2.id);

        if (!locked1 || !locked2) {
          throw new NotFoundError(translate('bruteNotFound', user));
        }

        const ratingBefore = locked1.rankedRating;
        const ratingAfter = calculatePantheonRankedElo(ratingBefore, locked2.rankedRating, won);
        const ratingDelta = ratingAfter - ratingBefore;
        const nextPeak1 = Math.max(locked1.rankedPeakRating, ratingAfter);

        const oppRatingAfter = calculatePantheonRankedElo(
          locked2.rankedRating,
          ratingBefore,
          !won,
        );

        const nextPeak2 = Math.max(locked2.rankedPeakRating, oppRatingAfter);

        const { id: fightId } = await traced('pantheon.ranked.createFight', () => tx.fight.create({
          data: generatedFight,
          select: { id: true },
        }));

        const ritualUpdate = won ? getFallenGodVictoryUpdate(locked1) : {};

        await traced('pantheon.ranked.updateBrute1', () => tx.brute.update({
          where: { id: brute1.id },
          data: {
            rankedRating: ratingAfter,
            rankedPeakRating: nextPeak1,
            rankedWins: { increment: won ? 1 : 0 },
            rankedLosses: { increment: won ? 0 : 1 },
            xp: { increment: xpWon },
            victories: { increment: won ? 1 : 0 },
            losses: { increment: won ? 0 : 1 },
            lastActiveAt: now,
            ...ritualUpdate,
          },
          select: { id: true },
        }));

        await traced('pantheon.ranked.updateBrute2', () => tx.brute.update({
          where: { id: brute2.id },
          data: {
            rankedRating: oppRatingAfter,
            rankedPeakRating: nextPeak2,
            rankedWins: { increment: won ? 0 : 1 },
            rankedLosses: { increment: won ? 1 : 0 },
          },
          select: { id: true },
        }));

        // Grant pet XP to active pets in Ranked matches as well.
        const activeOwnedPets = selectPetsForMode(getTieredPets(baseBrute1), '1v1');

        if (activeOwnedPets.length > 0) {
          const petXpMult = weekendState.active
            ? weekendState.event.petXpMultiplier
            : 1;

          const petXpGain = Math.round(getPetFightXpReward(won) * petXpMult);

          const existingByPet = new Map(baseBrute1.brutePets.map((row) => [row.pet, row]));

          for (const [petName] of activeOwnedPets) {
            const existing = existingByPet.get(petName) ?? {
              level: 1,
              xp: 0,
            };

            const nextProgress = applyPetXpGain(existing, petXpGain);

            await tx.brutePet.upsert({
              where: {
                bruteId_pet: {
                  bruteId: brute1.id,
                  pet: petName,
                },
              },
              create: {
                bruteId: brute1.id,
                pet: petName,
                level: nextProgress.level,
                xp: nextProgress.xp,
              },
              update: {
                level: nextProgress.level,
                xp: nextProgress.xp,
              },
            });
          }
        }

        await tx.log.createMany({
          data: [
            {
              currentBruteId: brute1.id,
              type: won ? LogType.win : LogType.lose,
              brute: brute2.name,
              fightId,
              xp: xpWon,
              template: randomBetween(0, FightLogTemplateCount - 1).toString(),
            },
            {
              currentBruteId: brute2.id,
              type: !won ? LogType.win : LogType.lose,
              brute: brute1.name,
              fightId,
              template: randomBetween(0, FightLogTemplateCount - 1).toString(),
            },
          ],
        });

        let goldReward = 0;

        if (won) {
          const baseGold = getPantheonRankedWinGoldReward(ratingBefore);
          const goldMult = weekendState.active ? weekendState.event.goldMultiplier : 1;

          goldReward = Math.round(baseGold * goldMult);
          await recordCurrencyDelta(tx, {
            userId: user.id,
            currency: 'GOLD',
            delta: goldReward,
            reason: 'RANKED_WIN_REWARD',
            metadata: {
              fightId,
              bruteId: brute1.id,
              opponentId: brute2.id,
              ratingBefore,
              ratingAfter,
            },
          });
        }

        const titleSync = await syncBruteUnlockedTitles(tx, {
          id: brute1.id,
          level: baseBrute1.level,
          victories: baseBrute1.victories + (won ? 1 : 0),
          rankedPeakRating: nextPeak1,
          pets: baseBrute1.pets,
          unlockedTitles: locked1.unlockedTitles,
          brutePets: baseBrute1.brutePets,
          godProgress: baseBrute1.godProgress,
        });

        await incrementUserDailyMissionProgress(
          tx,
          user.id,
          won ? ['ranked_fight_1', 'win_fights_2'] : ['ranked_fight_1'],
          1,
          now,
        );

        return {
          fightId,
          won,
          ratingBefore,
          ratingAfter,
          ratingDelta,
          division: getPantheonRankedDivision(ratingAfter).id,
          goldReward,
          xpWon,
          newlyUnlockedTitles: titleSync.newlyUnlocked,
          nextFightAvailableAt: cooldown.nextFightAvailableAt
            ?? new Date(now.getTime() + PANTHEON_FIGHT_COOLDOWN_MS).toISOString(),
        };
      });

      res.status(200).send(txResult);
    } catch (error) {
      sendError(res, error);
    }
  },

  setTitle: (prisma: PrismaClient) => async (
    req: Request<{ name: string }, unknown, { titleId?: unknown }>,
    res: Response<PantheonUpdateTitleResponse>,
  ) => {
    try {
      const user = await auth(prisma, req);
      const bruteName = req.params.name?.trim();
      const { titleId } = req.body;

      if (!bruteName || (titleId !== null && !isPantheonTitleId(titleId))) {
        throw new InvalidAPIUseError(user, translate('invalidParameters', user));
      }

      const response = await prisma.$transaction(async (tx) => {
        const lockedBrute = await lock.OwnedBrute(tx, user.id, bruteName, [
          'level',
          'victories',
          'rankedPeakRating',
          'pets',
          'unlockedTitles',
          'equippedTitle',
        ]);

        if (!lockedBrute) {
          throw new NotFoundError(translate('bruteNotFound', user));
        }

        const [brutePets, godProgress] = await Promise.all([
          tx.brutePet.findMany({
            where: { bruteId: lockedBrute.id },
            select: { level: true },
          }),
          tx.bruteGodProgress.findMany({
            where: { bruteId: lockedBrute.id },
            select: { level: true },
          }),
        ]);

        const synced = await syncBruteUnlockedTitles(tx, {
          id: lockedBrute.id,
          level: lockedBrute.level,
          victories: lockedBrute.victories,
          rankedPeakRating: lockedBrute.rankedPeakRating,
          pets: lockedBrute.pets,
          unlockedTitles: lockedBrute.unlockedTitles,
          brutePets,
          godProgress,
        });

        if (titleId !== null && !synced.unlockedTitles.includes(titleId)) {
          throw new LimitError('Title is not unlocked yet');
        }

        await traced('pantheon.titles.equip', () => tx.brute.update({
          where: { id: lockedBrute.id },
          data: {
            equippedTitle: titleId,
            lastActiveAt: new Date(),
          },
          select: { id: true },
        }));

        return {
          equippedTitle: titleId,
          unlockedTitles: synced.unlockedTitles,
        };
      });

      res.status(200).send(response);
    } catch (error) {
      sendError(res, error);
    }
  },
};
