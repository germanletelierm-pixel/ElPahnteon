import {
  clampPetStars,
  getPetStarAscendGoldCost,
  InvalidAPIUseError,
  LimitError,
  NotFoundError,
  PANTHEON_PET_MAX_STARS,
  PantheonAscendPetResponse,
  pets,
} from '@labrute/core';
import type { PetName, PrismaClient } from '@labrute/prisma';
import type { Request, Response } from 'express';
import { auth } from '../utils/auth.js';
import { lock } from '../utils/lock.js';
import { sendError } from '../utils/sendError.js';
import { traced } from '../utils/trace.js';
import { translate } from '../utils/translate.js';
import { recordCurrencyDelta } from './currencyLedger.js';

const VALID_PET_NAMES = new Set<string>(Object.keys(pets));

export const PantheonPets = {
  ascend: (prisma: PrismaClient) => async (
    req: Request<{ name: string; pet: string }>,
    res: Response<PantheonAscendPetResponse>,
  ) => {
    try {
      const authed = await auth(prisma, req);
      const bruteName = req.params.name?.trim();
      const rawPet = req.params.pet?.trim();

      if (!bruteName || !rawPet || !VALID_PET_NAMES.has(rawPet)) {
        throw new InvalidAPIUseError(authed, translate('invalidParameters', authed));
      }

      const pet = rawPet as PetName;

      const response = await prisma.$transaction(async (tx) => {
        const userRow = await lock.User(tx, authed.id, ['gold', 'diamonds']);

        if (!userRow) {
          throw new NotFoundError(translate('userNotFound', authed));
        }

        const lockedBrute = await lock.OwnedBrute(tx, authed.id, bruteName, ['pets']);

        if (!lockedBrute) {
          throw new NotFoundError(translate('bruteNotFound', authed));
        }

        if (!lockedBrute.pets.includes(pet)) {
          throw new NotFoundError(translate('bruteNotFound', authed));
        }

        const existing = await traced('pantheon.pets.findPet', () => tx.brutePet.findUnique({
          where: {
            bruteId_pet: {
              bruteId: lockedBrute.id,
              pet,
            },
          },
          select: {
            stars: true,
            level: true,
            xp: true,
          },
        }));

        const currentStars = clampPetStars(existing?.stars ?? 1);

        if (currentStars >= PANTHEON_PET_MAX_STARS) {
          throw new LimitError(translate('maxTierReached', authed));
        }

        const goldCost = getPetStarAscendGoldCost(currentStars);
        const nextStars = currentStars + 1;

        const ledger = await recordCurrencyDelta(tx, {
          userId: userRow.id,
          currency: 'GOLD',
          delta: -goldCost,
          reason: 'PET_STAR_ASCEND',
          metadata: {
            bruteId: lockedBrute.id,
            bruteName,
            pet,
            fromStars: currentStars,
            toStars: nextStars,
          },
        });

        await traced('pantheon.pets.ascendUpsert', () => tx.brutePet.upsert({
          where: {
            bruteId_pet: {
              bruteId: lockedBrute.id,
              pet,
            },
          },
          update: { stars: nextStars },
          create: {
            bruteId: lockedBrute.id,
            pet,
            level: existing?.level ?? 1,
            xp: existing?.xp ?? 0,
            stars: nextStars,
          },
        }));

        const brutePets = await traced('pantheon.pets.listAfterAscend', () => tx.brutePet.findMany({
          where: { bruteId: lockedBrute.id },
          select: {
            pet: true,
            level: true,
            xp: true,
            stars: true,
          },
        }));

        return {
          pet,
          stars: nextStars,
          maxStars: PANTHEON_PET_MAX_STARS,
          goldCost,
          userGold: ledger.gold,
          brutePets,
        };
      });

      res.status(200).send(response);
    } catch (error) {
      sendError(res, error);
    }
  },
};
