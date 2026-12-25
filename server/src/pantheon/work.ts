import {
  getPantheonWorkGoldReward,
  InvalidAPIUseError,
  isPantheonWorkJobKey,
  LimitError,
  NotFoundError,
  PANTHEON_WORK_JOBS,
  PantheonWorkClaimResponse,
  PantheonWorkJobKey,
  PantheonWorkSessionDTO,
  PantheonWorkStateResponse,
} from '@labrute/core';
import type { PrismaClient } from '@labrute/prisma';
import type { Request, Response } from 'express';
import { auth } from '../utils/auth.js';
import { lock } from '../utils/lock.js';
import { sendError } from '../utils/sendError.js';
import { traced } from '../utils/trace.js';
import { translate } from '../utils/translate.js';
import { recordCurrencyDelta } from './currencyLedger.js';

type WorkSessionRow = {
  id: string;
  bruteId: string;
  jobKey: string;
  durationMinutes: number;
  startedAt: Date;
  endsAt: Date;
  rewardGold: number;
  claimedAt: Date | null;
};

const toWorkSessionDTO = (row: WorkSessionRow): PantheonWorkSessionDTO => ({
  id: row.id,
  jobKey: row.jobKey as PantheonWorkJobKey,
  durationMinutes: row.durationMinutes,
  startedAtIso: row.startedAt.toISOString(),
  endsAtIso: row.endsAt.toISOString(),
  rewardGold: row.rewardGold,
  claimedAtIso: row.claimedAt ? row.claimedAt.toISOString() : null,
});

export const PantheonWork = {
  get: (prisma: PrismaClient) => async (
    req: Request<{ name: string }>,
    res: Response<PantheonWorkStateResponse>,
  ) => {
    try {
      const user = await auth(prisma, req);
      const bruteName = req.params.name?.trim();

      if (!bruteName) {
        throw new InvalidAPIUseError(user, translate('invalidParameters', user));
      }

      const brute = await prisma.brute.findFirst({
        where: {
          nameLower: bruteName.toLowerCase(),
          deletedAt: null,
          userId: user.id,
        },
        select: {
          id: true,
          level: true,
        },
      });

      if (!brute) {
        throw new NotFoundError(translate('bruteNotFound', user));
      }

      const [active, history] = await Promise.all([
        prisma.bruteWorkSession.findFirst({
          where: {
            bruteId: brute.id,
            claimedAt: null,
          },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.bruteWorkSession.findMany({
          where: {
            bruteId: brute.id,
            claimedAt: { not: null },
          },
          orderBy: { claimedAt: 'desc' },
          take: 5,
        }),
      ]);

      res.status(200).send({
        serverNowIso: new Date().toISOString(),
        activeSession: active ? toWorkSessionDTO(active) : null,
        availableJobs: PANTHEON_WORK_JOBS.map((job) => ({
          key: job.key,
          durationMinutes: job.durationMinutes,
          rewardGold: getPantheonWorkGoldReward(job.key, brute.level),
        })),
        history: history.map(toWorkSessionDTO),
      });
    } catch (error) {
      sendError(res, error);
    }
  },

  start: (prisma: PrismaClient) => async (
    req: Request<{ name: string }, unknown, { jobKey?: unknown }>,
    res: Response<PantheonWorkSessionDTO>,
  ) => {
    try {
      const user = await auth(prisma, req);
      const bruteName = req.params.name?.trim();
      const { jobKey } = req.body;

      if (!bruteName || !isPantheonWorkJobKey(jobKey)) {
        throw new InvalidAPIUseError(user, translate('invalidParameters', user));
      }

      const job = PANTHEON_WORK_JOBS.find((entry) => entry.key === jobKey);

      if (!job) {
        throw new InvalidAPIUseError(user, translate('invalidParameters', user));
      }

      const session = await prisma.$transaction(async (tx) => {
        const lockedBrute = await lock.OwnedBrute(tx, user.id, bruteName, ['level']);

        if (!lockedBrute) {
          throw new NotFoundError(translate('bruteNotFound', user));
        }

        const existing = await tx.bruteWorkSession.findFirst({
          where: {
            bruteId: lockedBrute.id,
            claimedAt: null,
          },
          select: { id: true },
        });

        if (existing) {
          throw new LimitError('Brute already has an active work session');
        }

        const startedAt = new Date();
        const endsAt = new Date(startedAt.getTime() + (job.durationMinutes * 60 * 1000));
        const rewardGold = getPantheonWorkGoldReward(job.key, lockedBrute.level);

        const created = await traced('pantheon.work.start', () => tx.bruteWorkSession.create({
          data: {
            bruteId: lockedBrute.id,
            jobKey: job.key,
            durationMinutes: job.durationMinutes,
            startedAt,
            endsAt,
            rewardGold,
          },
        }));

        await tx.brute.update({
          where: { id: lockedBrute.id },
          data: { lastActiveAt: startedAt },
          select: { id: true },
        });

        return toWorkSessionDTO(created);
      });

      res.status(200).send(session);
    } catch (error) {
      sendError(res, error);
    }
  },

  claim: (prisma: PrismaClient) => async (
    req: Request<{ name: string }>,
    res: Response<PantheonWorkClaimResponse>,
  ) => {
    try {
      const user = await auth(prisma, req);
      const bruteName = req.params.name?.trim();

      if (!bruteName) {
        throw new InvalidAPIUseError(user, translate('invalidParameters', user));
      }

      const response = await prisma.$transaction(async (tx) => {
        const lockedUser = await lock.User(tx, user.id, ['gold', 'diamonds']);

        if (!lockedUser) {
          throw new NotFoundError('User account not found');
        }

        const lockedBrute = await lock.OwnedBrute(tx, lockedUser.id, bruteName, ['level']);

        if (!lockedBrute) {
          throw new NotFoundError(translate('bruteNotFound', user));
        }

        const lockedRows = await traced('pantheon.work.lockSession', () => (
          tx.$queryRaw<WorkSessionRow[]>`
            SELECT
              id,
              "bruteId",
              "jobKey",
              "durationMinutes",
              "startedAt",
              "endsAt",
              "rewardGold",
              "claimedAt"
            FROM "BruteWorkSession"
            WHERE "bruteId" = ${lockedBrute.id}::uuid
              AND "claimedAt" IS NULL
            FOR UPDATE
          `
        ));

        const session = lockedRows[0];

        if (!session) {
          throw new NotFoundError('No active work session found');
        }

        const now = new Date();

        if (now.getTime() < session.endsAt.getTime()) {
          throw new LimitError('Work shift is not finished yet');
        }

        await traced('pantheon.work.markClaimed', () => tx.bruteWorkSession.update({
          where: { id: session.id },
          data: { claimedAt: now },
          select: { id: true },
        }));

        const ledger = await recordCurrencyDelta(tx, {
          userId: lockedUser.id,
          currency: 'GOLD',
          delta: session.rewardGold,
          reason: 'AFK_WORK_CLAIM',
          metadata: {
            sessionId: session.id,
            bruteId: lockedBrute.id,
            jobKey: session.jobKey,
            durationMinutes: session.durationMinutes,
          },
        });

        return {
          sessionId: session.id,
          rewardGold: session.rewardGold,
          userGold: ledger.gold,
          claimedAtIso: now.toISOString(),
        };
      });

      res.status(200).send(response);
    } catch (error) {
      sendError(res, error);
    }
  },

  cancel: (prisma: PrismaClient) => async (
    req: Request<{ name: string }>,
    res: Response<{ cancelled: boolean }>,
  ) => {
    try {
      const user = await auth(prisma, req);
      const bruteName = req.params.name?.trim();

      if (!bruteName) {
        throw new InvalidAPIUseError(user, translate('invalidParameters', user));
      }

      await prisma.$transaction(async (tx) => {
        const lockedBrute = await lock.OwnedBrute(tx, user.id, bruteName, ['level']);

        if (!lockedBrute) {
          throw new NotFoundError(translate('bruteNotFound', user));
        }

        await traced('pantheon.work.cancel', () => tx.bruteWorkSession.deleteMany({
          where: {
            bruteId: lockedBrute.id,
            claimedAt: null,
          },
        }));
      });

      res.status(200).send({ cancelled: true });
    } catch (error) {
      sendError(res, error);
    }
  },
};
