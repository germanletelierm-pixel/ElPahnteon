import {
  applySkillModifiers,
  clampSkillLevel,
  getSkillUpgradeGoldCost,
  InvalidAPIUseError,
  LimitError,
  NotFoundError,
  PANTHEON_SKILL_MAX_LEVEL,
  PantheonUpgradeSkillResponse,
  skills,
} from '@labrute/core';
import {
  PrismaClient, SkillName, TournamentType,
} from '@labrute/prisma';
import dayjs from 'dayjs';
import type { Request, Response } from 'express';
import { auth } from '../utils/auth.js';
import { lock } from '../utils/lock.js';
import { sendError } from '../utils/sendError.js';
import { traced } from '../utils/trace.js';
import { translate } from '../utils/translate.js';
import { recordCurrencyDelta } from './currencyLedger.js';

const VALID_SKILL_NAMES = new Set<string>(Object.keys(skills));

const syncSkillsArrayCount = (
  currentSkills: readonly SkillName[],
  targetSkill: SkillName,
  targetLevel: number,
): SkillName[] => {
  const withoutTarget = currentSkills.filter((entry) => entry !== targetSkill);
  const next = [...withoutTarget];

  for (let i = 0; i < targetLevel; i++) {
    next.push(targetSkill);
  }

  return next;
};

export const PantheonSkills = {
  upgrade: (prisma: PrismaClient) => async (
    req: Request<{ name: string; skill: string }>,
    res: Response<PantheonUpgradeSkillResponse>,
  ) => {
    try {
      const authed = await auth(prisma, req);
      const bruteName = req.params.name?.trim();
      const rawSkill = req.params.skill?.trim();

      if (!bruteName || !rawSkill || !VALID_SKILL_NAMES.has(rawSkill)) {
        throw new InvalidAPIUseError(authed, translate('invalidParameters', authed));
      }

      const skill = rawSkill as SkillName;

      const response = await prisma.$transaction(async (tx) => {
        const userRow = await lock.User(tx, authed.id, ['gold', 'diamonds']);

        if (!userRow) {
          throw new NotFoundError(translate('userNotFound', authed));
        }

        const lockedBrute = await lock.OwnedBrute(tx, authed.id, bruteName, [
          'skills',
          'level',
          'hpStat',
          'hpModifier',
          'hpValue',
          'strengthStat',
          'strengthModifier',
          'strengthValue',
          'agilityStat',
          'agilityModifier',
          'agilityValue',
          'speedStat',
          'speedModifier',
          'speedValue',
        ]);

        if (!lockedBrute) {
          throw new NotFoundError(translate('bruteNotFound', authed));
        }

        const arrayCount = lockedBrute.skills.filter((s) => s === skill).length;

        const existingProgress = await traced(
          'pantheon.skills.findProgress',
          () => tx.bruteSkillProgress.findUnique({
            where: {
              bruteId_skill: {
                bruteId: lockedBrute.id,
                skill,
              },
            },
            select: { level: true },
          }),
        );

        const rawLevel = Math.max(arrayCount, existingProgress?.level ?? 0);

        if (rawLevel < 1) {
          throw new NotFoundError(translate('bruteNotFound', authed));
        }

        const currentLevel = clampSkillLevel(rawLevel);

        if (currentLevel >= PANTHEON_SKILL_MAX_LEVEL) {
          throw new LimitError(translate('maxTierReached', authed));
        }

        const nextLevel = currentLevel + 1;
        const goldCost = getSkillUpgradeGoldCost(skill, currentLevel);

        const ledger = await recordCurrencyDelta(tx, {
          userId: userRow.id,
          currency: 'GOLD',
          delta: -goldCost,
          reason: 'SKILL_LEVEL_UPGRADE',
          metadata: {
            bruteId: lockedBrute.id,
            bruteName,
            skill,
            fromLevel: currentLevel,
            toLevel: nextLevel,
          },
        });

        await traced('pantheon.skills.upsertProgress', () => tx.bruteSkillProgress.upsert({
          where: {
            bruteId_skill: {
              bruteId: lockedBrute.id,
              skill,
            },
          },
          update: { level: nextLevel },
          create: {
            bruteId: lockedBrute.id,
            skill,
            level: nextLevel,
          },
        }));

        const nextSkillsArray = syncSkillsArrayCount(lockedBrute.skills, skill, nextLevel);

        const mutableStats = {
          level: lockedBrute.level,
          hpStat: lockedBrute.hpStat,
          hpModifier: lockedBrute.hpModifier,
          hpValue: lockedBrute.hpValue,
          strengthStat: lockedBrute.strengthStat,
          strengthModifier: lockedBrute.strengthModifier,
          strengthValue: lockedBrute.strengthValue,
          agilityStat: lockedBrute.agilityStat,
          agilityModifier: lockedBrute.agilityModifier,
          agilityValue: lockedBrute.agilityValue,
          speedStat: lockedBrute.speedStat,
          speedModifier: lockedBrute.speedModifier,
          speedValue: lockedBrute.speedValue,
          skills: {},
        };

        // Only apply stat delta when the skill wasn't already at nextLevel in the legacy array.
        if (arrayCount < nextLevel) {
          applySkillModifiers(mutableStats, skill, nextLevel, arrayCount > 0);
        }

        const updatedBrute = await traced('pantheon.skills.updateBrute', () => tx.brute.update({
          where: { id: lockedBrute.id },
          data: {
            skills: nextSkillsArray,
            hpStat: mutableStats.hpStat,
            hpModifier: mutableStats.hpModifier,
            hpValue: mutableStats.hpValue,
            strengthStat: mutableStats.strengthStat,
            strengthModifier: mutableStats.strengthModifier,
            strengthValue: mutableStats.strengthValue,
            agilityStat: mutableStats.agilityStat,
            agilityModifier: mutableStats.agilityModifier,
            agilityValue: mutableStats.agilityValue,
            speedStat: mutableStats.speedStat,
            speedModifier: mutableStats.speedModifier,
            speedValue: mutableStats.speedValue,
            lastActiveAt: new Date(),
          },
          include: {
            master: {
              select: {
                id: true,
                name: true,
              },
            },
            clan: {
              select: {
                id: true,
                name: true,
              },
            },
            user: {
              select: {
                id: true,
                name: true,
                lastSeen: true,
                activeCellTheme: true,
              },
            },
            tournaments: {
              where: {
                type: TournamentType.DAILY,
                date: dayjs.utc().startOf('day').toDate(),
              },
            },
            clanRole: {
              select: {
                clanId: true,
                permissions: true,
              },
            },
            inventory: {
              select: {
                type: true,
                count: true,
              },
            },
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

        return {
          skill,
          level: nextLevel,
          maxLevel: PANTHEON_SKILL_MAX_LEVEL,
          goldCost,
          userGold: ledger.gold,
          brute: updatedBrute,
        };
      });

      res.status(200).send(response);
    } catch (error) {
      sendError(res, error);
    }
  },
};
