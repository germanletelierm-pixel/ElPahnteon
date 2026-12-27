import {
  InvalidAPIUseError,
  NotFoundError,
  PantheonUpdateHeroAppearanceResponse,
  resolveBruteHeroAppearance,
  validateHeroAppearance,
} from '@labrute/core';
import {
  Gender,
  Prisma,
  PrismaClient,
} from '@labrute/prisma';
import type { Request, Response } from 'express';
import { auth } from '../utils/auth.js';
import { lock } from '../utils/lock.js';
import { sendError } from '../utils/sendError.js';
import { traced } from '../utils/trace.js';
import { translate } from '../utils/translate.js';

type UpdateAppearanceBody = {
  appearance?: unknown;
  showHelmet?: unknown;
};

export const PantheonAppearance = {
  update: (prisma: PrismaClient) => async (
    req: Request<{ name: string }, unknown, UpdateAppearanceBody>,
    res: Response<PantheonUpdateHeroAppearanceResponse>,
  ) => {
    try {
      const user = await auth(prisma, req);
      const bruteName = req.params.name?.trim();

      if (!bruteName) {
        throw new InvalidAPIUseError(user, translate('invalidParameters', user));
      }

      const body = req.body ?? {};
      const hasAppearance = body.appearance !== undefined;
      const hasShowHelmet = body.showHelmet !== undefined;

      if (!hasAppearance && !hasShowHelmet) {
        throw new InvalidAPIUseError(user, translate('invalidParameters', user));
      }

      if (hasAppearance && (
        !body.appearance
        || typeof body.appearance !== 'object'
        || Array.isArray(body.appearance)
      )) {
        throw new InvalidAPIUseError(user, translate('invalidParameters', user));
      }

      if (hasShowHelmet && typeof body.showHelmet !== 'boolean') {
        throw new InvalidAPIUseError(user, translate('invalidParameters', user));
      }

      const result = await prisma.$transaction(async (tx) => {
        const locked = await lock.OwnedBrute(tx, user.id, bruteName, [
          'name',
          'gender',
          'heroAppearance',
        ]);

        if (!locked) {
          throw new NotFoundError(translate('bruteNotFound', user));
        }

        const current = resolveBruteHeroAppearance({
          id: locked.id,
          name: locked.name,
          gender: locked.gender,
          heroAppearance: locked.heroAppearance,
        });

        const mergedInput: Record<string, unknown> = {
          ...current,
          ...(hasAppearance ? (body.appearance as Record<string, unknown>) : {}),
          ...(hasShowHelmet ? { showHelmet: body.showHelmet } : {}),
        };

        const validated = validateHeroAppearance(mergedInput, current.gender);
        const nextGender = validated.gender === 'female' ? Gender.female : Gender.male;

        await traced('pantheon.appearance.update', () => tx.brute.update({
          where: { id: locked.id },
          data: {
            heroAppearance: validated as unknown as Prisma.InputJsonValue,
            gender: nextGender,
          },
          select: { id: true },
        }));

        return {
          heroAppearance: validated,
          gender: nextGender,
        };
      });

      res.status(200).send(result);
    } catch (error) {
      sendError(res, error);
    }
  },
};
