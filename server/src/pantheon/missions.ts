import {
  getPantheonStreakRewardForDay,
  getPantheonUtcDateKey,
  getPreviousPantheonUtcDateKey,
  InvalidAPIUseError,
  isUuid,
  LimitError,
  NotFoundError,
  PANTHEON_LOGIN_STREAK_REWARDS,
  PantheonClaimMissionResponse,
  PantheonClaimStreakResponse,
  PantheonDailyMissionDTO,
  PantheonMissionKey,
  PantheonMissionsResponse,
  pickDailyMissionsForDate,
} from '@labrute/core';
import type { Prisma, PrismaClient } from '@labrute/prisma';
import type { Request, Response } from 'express';
import { auth } from '../utils/auth.js';
import { lock } from '../utils/lock.js';
import { sendError } from '../utils/sendError.js';
import { traced } from '../utils/trace.js';
import { translate } from '../utils/translate.js';
import { recordCurrencyDelta } from './currencyLedger.js';

type MissionRow = {
  id: string;
  userId: string;
  dateKey: string;
  missionKey: string;
  target: number;
  progress: number;
  rewardGold: number;
  rewardDiamonds: number;
  claimedAt: Date | null;
};

const toMissionDTO = (row: MissionRow): PantheonDailyMissionDTO => ({
  id: row.id,
  dateKey: row.dateKey,
  missionKey: row.missionKey as PantheonMissionKey,
  target: row.target,
  progress: row.progress,
  rewardGold: row.rewardGold,
  rewardDiamonds: row.rewardDiamonds,
  claimedAt: row.claimedAt ? row.claimedAt.toISOString() : null,
});

export const ensureUserDailyMissions = async (
  db: PrismaClient | Prisma.TransactionClient,
  userId: string,
  dateKey = getPantheonUtcDateKey(),
): Promise<MissionRow[]> => {
  const templates = pickDailyMissionsForDate(dateKey);

  await traced('pantheon.missions.ensure', () => db.userDailyMission.createMany({
    data: templates.map((template) => ({
      userId,
      dateKey,
      missionKey: template.key,
      target: template.target,
      progress: 0,
      rewardGold: template.rewardGold,
      rewardDiamonds: template.rewardDiamonds,
    })),
    skipDuplicates: true,
  }));

  return traced('pantheon.missions.listForDay', () => db.userDailyMission.findMany({
    where: {
      userId,
      dateKey,
    },
    orderBy: { createdAt: 'asc' },
  }));
};

export const incrementUserDailyMissionProgress = async (
  db: PrismaClient | Prisma.TransactionClient,
  userId: string,
  missionKeys: readonly PantheonMissionKey[],
  amount = 1,
  now = new Date(),
): Promise<void> => {
  if (missionKeys.length === 0 || amount <= 0) {
    return;
  }

  const dateKey = getPantheonUtcDateKey(now);
  const rows = await ensureUserDailyMissions(db, userId, dateKey);
  const targetSet = new Set<string>(missionKeys);

  for (const row of rows) {
    if (!targetSet.has(row.missionKey) || row.claimedAt !== null || row.progress >= row.target) {
      continue;
    }

    const nextProgress = Math.min(row.target, row.progress + amount);

    await traced('pantheon.missions.increment', () => db.userDailyMission.update({
      where: { id: row.id },
      data: { progress: nextProgress },
      select: { id: true },
    }));
  }
};

export const getStreakClaimStatus = (
  loginStreak: number,
  lastStreakClaimDate: string | null,
  now = new Date(),
) => {
  const todayKey = getPantheonUtcDateKey(now);
  const yesterdayKey = getPreviousPantheonUtcDateKey(todayKey);
  const canClaimStreakToday = lastStreakClaimDate !== todayKey;

  let claimableDay = Math.max(1, Math.min(7, loginStreak || 1));

  if (canClaimStreakToday) {
    claimableDay = lastStreakClaimDate === yesterdayKey
      ? ((Math.max(0, loginStreak) % 7) + 1)
      : 1;
  }

  return {
    todayKey,
    yesterdayKey,
    canClaimStreakToday,
    claimableDay,
  };
};

export const PantheonMissions = {
  get: (prisma: PrismaClient) => async (
    req: Request,
    res: Response<PantheonMissionsResponse>,
  ) => {
    try {
      const user = await auth(prisma, req);
      const now = new Date();
      const dateKey = getPantheonUtcDateKey(now);
      const rows = await ensureUserDailyMissions(prisma, user.id, dateKey);

      const account = await prisma.user.findUnique({
        where: { id: user.id },
        select: {
          gold: true,
          diamonds: true,
          loginStreak: true,
          lastStreakClaimDate: true,
        },
      });

      const loginStreak = account?.loginStreak ?? 0;
      const lastStreakClaimDate = account?.lastStreakClaimDate ?? null;
      const status = getStreakClaimStatus(loginStreak, lastStreakClaimDate, now);

      res.status(200).send({
        dateKey,
        missions: rows.map(toMissionDTO),
        streak: {
          loginStreak,
          lastStreakClaimDate,
          canClaimStreakToday: status.canClaimStreakToday,
          claimableDay: status.claimableDay,
          rewards: PANTHEON_LOGIN_STREAK_REWARDS,
        },
        userGold: account?.gold ?? 0,
        userDiamonds: account?.diamonds ?? 0,
      });
    } catch (error) {
      sendError(res, error);
    }
  },

  claimMission: (prisma: PrismaClient) => async (
    req: Request<{ id: string }>,
    res: Response<PantheonClaimMissionResponse>,
  ) => {
    try {
      const user = await auth(prisma, req);
      const missionId = req.params.id?.trim();

      if (!missionId || !isUuid(missionId)) {
        throw new InvalidAPIUseError(user, translate('invalidParameters', user));
      }

      const response = await prisma.$transaction(async (tx) => {
        const lockedUser = await lock.User(tx, user.id, ['gold', 'diamonds']);

        if (!lockedUser) {
          throw new NotFoundError('User account not found');
        }

        const lockedRows = await traced('pantheon.missions.lockRow', () => (
          tx.$queryRaw<MissionRow[]>`
            SELECT
              id,
              "userId",
              "dateKey",
              "missionKey",
              target,
              progress,
              "rewardGold",
              "rewardDiamonds",
              "claimedAt"
            FROM "UserDailyMission"
            WHERE id = ${missionId}::uuid
            FOR UPDATE
          `
        ));

        const mission = lockedRows[0];

        if (!mission || mission.userId !== lockedUser.id) {
          throw new NotFoundError('Mission not found');
        }

        if (mission.claimedAt !== null) {
          throw new LimitError('Mission reward already claimed');
        }

        if (mission.progress < mission.target) {
          throw new LimitError('Mission is not completed yet');
        }

        const now = new Date();

        await traced('pantheon.missions.markClaimed', () => tx.userDailyMission.update({
          where: { id: mission.id },
          data: { claimedAt: now },
          select: { id: true },
        }));

        let userGold = lockedUser.gold;
        let userDiamonds = lockedUser.diamonds;

        if (mission.rewardGold > 0) {
          const goldEntry = await recordCurrencyDelta(tx, {
            userId: lockedUser.id,
            currency: 'GOLD',
            delta: mission.rewardGold,
            reason: 'DAILY_MISSION_CLAIM',
            metadata: {
              missionId: mission.id,
              missionKey: mission.missionKey,
              dateKey: mission.dateKey,
            },
          });

          userGold = goldEntry.gold;
          userDiamonds = goldEntry.diamonds;
        }

        if (mission.rewardDiamonds > 0) {
          const diamondEntry = await recordCurrencyDelta(tx, {
            userId: lockedUser.id,
            currency: 'DIAMONDS',
            delta: mission.rewardDiamonds,
            reason: 'DAILY_MISSION_CLAIM',
            metadata: {
              missionId: mission.id,
              missionKey: mission.missionKey,
              dateKey: mission.dateKey,
            },
          });

          userGold = diamondEntry.gold;
          userDiamonds = diamondEntry.diamonds;
        }

        return {
          missionId: mission.id,
          claimedAt: now.toISOString(),
          rewardGold: mission.rewardGold,
          rewardDiamonds: mission.rewardDiamonds,
          userGold,
          userDiamonds,
        };
      });

      res.status(200).send(response);
    } catch (error) {
      sendError(res, error);
    }
  },

  claimStreak: (prisma: PrismaClient) => async (
    req: Request,
    res: Response<PantheonClaimStreakResponse>,
  ) => {
    try {
      const user = await auth(prisma, req);
      const now = new Date();

      const response = await prisma.$transaction(async (tx) => {
        const lockedUser = await lock.User(tx, user.id, [
          'gold',
          'diamonds',
          'loginStreak',
          'lastStreakClaimDate',
        ]);

        if (!lockedUser) {
          throw new NotFoundError('User account not found');
        }

        const status = getStreakClaimStatus(
          lockedUser.loginStreak,
          lockedUser.lastStreakClaimDate,
          now,
        );

        if (!status.canClaimStreakToday) {
          throw new LimitError('Daily streak reward already claimed today');
        }

        const nextStreak = status.claimableDay;
        const reward = getPantheonStreakRewardForDay(nextStreak);

        await traced('pantheon.streak.updateUser', () => tx.user.update({
          where: { id: lockedUser.id },
          data: {
            loginStreak: nextStreak,
            lastStreakClaimDate: status.todayKey,
          },
          select: { id: true },
        }));

        let userGold = lockedUser.gold;
        let userDiamonds = lockedUser.diamonds;

        if (reward.gold > 0) {
          const goldEntry = await recordCurrencyDelta(tx, {
            userId: lockedUser.id,
            currency: 'GOLD',
            delta: reward.gold,
            reason: 'DAILY_STREAK_CLAIM',
            metadata: {
              day: nextStreak,
              dateKey: status.todayKey,
            },
          });

          userGold = goldEntry.gold;
          userDiamonds = goldEntry.diamonds;
        }

        if (reward.diamonds > 0) {
          const diamondEntry = await recordCurrencyDelta(tx, {
            userId: lockedUser.id,
            currency: 'DIAMONDS',
            delta: reward.diamonds,
            reason: 'DAILY_STREAK_CLAIM',
            metadata: {
              day: nextStreak,
              dateKey: status.todayKey,
            },
          });

          userGold = diamondEntry.gold;
          userDiamonds = diamondEntry.diamonds;
        }

        return {
          loginStreak: nextStreak,
          claimedDateKey: status.todayKey,
          rewardGold: reward.gold,
          rewardDiamonds: reward.diamonds,
          userGold,
          userDiamonds,
        };
      });

      res.status(200).send(response);
    } catch (error) {
      sendError(res, error);
    }
  },
};
