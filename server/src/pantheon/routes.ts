import {
  clampPetLevel,
  getCalculatedBrute,
  InvalidAPIUseError,
  NotFoundError,
  weapons,
  pets,
} from '@labrute/core';
import {
  PetName, PrismaClient, WeaponName,
} from '@labrute/prisma';
import type { Request, Response } from 'express';
import { auth } from '../utils/auth.js';
import type { routesWithRequestLocks } from '../utils/middlewares/locks.js';
import { sendError } from '../utils/sendError.js';
import { ServerState } from '../utils/ServerState.js';
import { traced } from '../utils/trace.js';
import { translate } from '../utils/translate.js';
import { pantheonArenaCooldown } from './fightCooldown.js';
import { simulateTrainingDummyFight, TrainingDummyResult } from './trainingDummy.js';

type TrainingDummyRequestBody = {
  bruteName?: unknown;
  beltWeapons?: unknown;
  petLevels?: unknown;
};

const validWeaponNames = new Set<string>(Object.keys(weapons));
const validPetNames = new Set<string>(Object.keys(pets));

const sanitizeBeltWeapons = (value: unknown): WeaponName[] | undefined => {
  if (!Array.isArray(value)) {
    return undefined;
  }

  return value.filter(
    (entry): entry is WeaponName => typeof entry === 'string' && validWeaponNames.has(entry),
  );
};

const sanitizePetLevels = (value: unknown): Partial<Record<PetName, number>> | undefined => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return undefined;
  }

  const sanitized: Partial<Record<PetName, number>> = {};

  for (const [petName, level] of Object.entries(value)) {
    if (validPetNames.has(petName) && typeof level === 'number' && Number.isFinite(level)) {
      sanitized[petName as PetName] = clampPetLevel(level);
    }
  }

  return sanitized;
};

export const initPantheonRoutes = (
  app: Pick<ReturnType<typeof routesWithRequestLocks>, 'post'>,
  prisma: PrismaClient,
): void => {
  // Zero-persistence sparring endpoint: no XP, no gold, no DB writes.
  app.post(
    '/api/pantheon/training-dummy',
    async (
      req: Request<never, unknown, TrainingDummyRequestBody>,
      res: Response<TrainingDummyResult>,
    ) => {
      try {
        const user = await auth(prisma, req);

        const {
          bruteName, beltWeapons, petLevels,
        } = req.body;

        if (typeof bruteName !== 'string' || bruteName.trim().length === 0) {
          throw new InvalidAPIUseError(user, translate('invalidParameters', user));
        }

        const baseBrute = await traced(
          'pantheon.trainingDummy.findBrute',
          () => prisma.brute.findFirst({
            where: {
              nameLower: bruteName.trim().toLowerCase(),
              deletedAt: null,
              userId: user.id,
            },
          }),
        );

        if (!baseBrute) {
          throw new NotFoundError(translate('bruteNotFound', user));
        }

        pantheonArenaCooldown.assertAndTouch(baseBrute.id, user);

        const modifiers = await ServerState.getModifiers(prisma);
        const brute = getCalculatedBrute(baseBrute, modifiers);
        const sanitizedBelt = sanitizeBeltWeapons(beltWeapons);
        const sanitizedPets = sanitizePetLevels(petLevels);

        const result = simulateTrainingDummyFight({
          brute,
          modifiers,
          pantheon: {
            enabled: true,
            mode: '1v1',
            trainingDummy: true,
            beltByBruteId: sanitizedBelt ? {
              [brute.id]: sanitizedBelt,
            } : undefined,
            petLevelsByBruteId: sanitizedPets ? {
              [brute.id]: sanitizedPets,
            } : undefined,
          },
        });

        res.send(result);
      } catch (error) {
        sendError(res, error);
      }
    },
  );
};
