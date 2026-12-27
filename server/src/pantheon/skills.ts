import {
  applySkillModifiers,
  clampSkillLevel,
  FightStat,
  getBruteHP,
  getPantheonPositiveSkillModifiers,
  getSkillUpgradeGoldCost,
  InvalidAPIUseError,
  LimitError,
  NotFoundError,
  PANTHEON_SINGLE_SKILL_RESET_GOLD_COST,
  PANTHEON_SKILL_MAX_LEVEL,
  PANTHEON_SKILLS_RESET_GOLD_COST,
  PantheonResetSkillsResponse,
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

export const getEffectiveSkillsResetGoldCost = (singleSkill = false): number => {
  const rawOverride = process.env.PANTHEON_SKILLS_RESPEC_GOLD_COST;

  if (rawOverride !== undefined && rawOverride !== '') {
    const parsed = Number.parseInt(rawOverride, 10);

    if (Number.isSafeInteger(parsed) && parsed >= 0) {
      return parsed;
    }
  }

  if (
    process.env.NODE_ENV !== 'production'
    || process.env.PANTHEON_FREE_RESPEC === 'true'
  ) {
    return 0;
  }

  return singleSkill ? PANTHEON_SINGLE_SKILL_RESET_GOLD_COST : PANTHEON_SKILLS_RESET_GOLD_COST;
};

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

type MutableBruteStats = {
  level: number;
  hpStat: number;
  hpModifier: number;
  hpValue: number;
  strengthStat: number;
  strengthModifier: number;
  strengthValue: number;
  agilityStat: number;
  agilityModifier: number;
  agilityValue: number;
  speedStat: number;
  speedModifier: number;
  speedValue: number;
  skills: Record<string, never>;
};

const revertSkillModifiersToLv1 = (
  brute: MutableBruteStats,
  skillName: SkillName,
  prevTier: number,
): void => {
  if (prevTier <= 1) {
    return;
  }

  Object.entries(getPantheonPositiveSkillModifiers(skillName)).forEach(([unsafeStat, modifier]) => {
    const stat = unsafeStat as FightStat;

    if (
      stat !== FightStat.HP
      && stat !== FightStat.STRENGTH
      && stat !== FightStat.AGILITY
      && stat !== FightStat.SPEED
    ) {
      return;
    }

    if (modifier.flat) {
      const deltaFlat = (modifier.flat[prevTier - 1] ?? 0) - (modifier.flat[0] ?? 0);

      brute[`${stat}Stat`] = Math.max(1, brute[`${stat}Stat`] - deltaFlat);
    }

    if (modifier.percent) {
      const deltaPct = (modifier.percent[prevTier - 1] ?? 0) - (modifier.percent[0] ?? 0);

      brute[`${stat}Modifier`] = Math.max(0.1, Number((brute[`${stat}Modifier`] - deltaPct).toFixed(4)));
    }

    if (stat === FightStat.HP) {
      brute.hpValue = Math.max(1, getBruteHP(brute));
    } else {
      brute[`${stat}Value`] = Math.max(1, Math.floor(brute[`${stat}Stat`] * brute[`${stat}Modifier`]));
    }
  });
};

const bruteHookInclude = () => ({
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
      activePanelSkin: true,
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
    orderBy: { order: 'asc' as const },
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
});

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

        const mutableStats: MutableBruteStats = {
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
          include: bruteHookInclude(),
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

  reset: (prisma: PrismaClient) => async (
    req: Request<{ name: string }, unknown, { skill?: unknown }>,
    res: Response<PantheonResetSkillsResponse>,
  ) => {
    try {
      const authed = await auth(prisma, req);
      const bruteName = req.params.name?.trim();
      const rawSkill = req.body?.skill;

      if (!bruteName) {
        throw new InvalidAPIUseError(authed, translate('invalidParameters', authed));
      }

      let targetSkill: SkillName | null = null;

      if (rawSkill !== undefined && rawSkill !== null) {
        if (typeof rawSkill !== 'string' || !VALID_SKILL_NAMES.has(rawSkill)) {
          throw new InvalidAPIUseError(authed, translate('invalidParameters', authed));
        }

        targetSkill = rawSkill as SkillName;
      }

      const configuredCost = getEffectiveSkillsResetGoldCost(Boolean(targetSkill));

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

        const progressRows = await traced(
          'pantheon.skills.listProgressForReset',
          () => tx.bruteSkillProgress.findMany({
            where: { bruteId: lockedBrute.id },
            select: {
              skill: true,
              level: true,
            },
          }),
        );

        const levelBySkill = new Map<SkillName, number>();
        const arrayCountBySkill = new Map<SkillName, number>();

        for (const s of lockedBrute.skills) {
          arrayCountBySkill.set(s, (arrayCountBySkill.get(s) ?? 0) + 1);
          levelBySkill.set(s, Math.min(3, (levelBySkill.get(s) ?? 0) + 1));
        }

        for (const row of progressRows) {
          const prev = levelBySkill.get(row.skill) ?? 0;

          levelBySkill.set(row.skill, clampSkillLevel(Math.max(prev, row.level)));
        }

        if (targetSkill && (levelBySkill.get(targetSkill) ?? 0) < 1) {
          throw new NotFoundError(translate('bruteNotFound', authed));
        }

        const candidateSkills = targetSkill ? [targetSkill] : [...levelBySkill.keys()];

        const skillsToReset = candidateSkills.filter(
          (skillName) => (levelBySkill.get(skillName) ?? 0) > 1,
        );

        // No-charge clean return when target skill(s) are already at Lv 1.
        if (skillsToReset.length === 0) {
          const currentBrute = await traced(
            'pantheon.skills.loadCurrentBrute',
            () => tx.brute.findUniqueOrThrow({
              where: { id: lockedBrute.id },
              include: bruteHookInclude(),
            }),
          );

          return {
            resetCount: 0,
            skill: targetSkill,
            goldCost: 0,
            respecCostGold: configuredCost,
            userGold: userRow.gold,
            brute: currentBrute,
          };
        }

        let nextGold = userRow.gold;

        if (configuredCost > 0) {
          const ledger = await recordCurrencyDelta(tx, {
            userId: userRow.id,
            currency: 'GOLD',
            delta: -configuredCost,
            reason: 'PANTHEON_SKILLS_RESET',
            metadata: {
              bruteId: lockedBrute.id,
              bruteName,
              skill: targetSkill ?? 'ALL',
              resetSkills: skillsToReset,
            },
          });

          nextGold = ledger.gold;
        }

        const mutableStats: MutableBruteStats = {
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

        let nextSkillsArray = [...lockedBrute.skills];

        for (const skillName of skillsToReset) {
          const prevArrayTier = Math.min(3, arrayCountBySkill.get(skillName) ?? 1);

          revertSkillModifiersToLv1(mutableStats, skillName, prevArrayTier);
          nextSkillsArray = syncSkillsArrayCount(nextSkillsArray, skillName, 1);

          await traced('pantheon.skills.resetProgress', () => tx.bruteSkillProgress.upsert({
            where: {
              bruteId_skill: {
                bruteId: lockedBrute.id,
                skill: skillName,
              },
            },
            update: { level: 1 },
            create: {
              bruteId: lockedBrute.id,
              skill: skillName,
              level: 1,
            },
          }));
        }

        const updatedBrute = await traced('pantheon.skills.updateAfterReset', () => tx.brute.update({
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
          include: bruteHookInclude(),
        }));

        return {
          resetCount: skillsToReset.length,
          skill: targetSkill,
          goldCost: configuredCost,
          respecCostGold: configuredCost,
          userGold: nextGold,
          brute: updatedBrute,
        };
      });

      res.status(200).send(response);
    } catch (error) {
      sendError(res, error);
    }
  },
};
