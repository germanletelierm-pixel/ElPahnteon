import {
  BruteWeaponItemDTO,
  clampForgeLevel,
  ExpectedError,
  getForgeStepForLevel,
  getPantheonWeaponRarityId,
  InvalidAPIUseError,
  LimitError,
  NotFoundError,
  PANTHEON_FORGE_MAX_LEVEL,
  PantheonForgeWeaponResponse,
  PantheonWeaponForgeListResponse,
  weapons,
} from '@labrute/core';
import {
  ItemRarity, Prisma, PrismaClient, WeaponName,
} from '@labrute/prisma';
import type { Request, Response } from 'express';
import { auth } from '../utils/auth.js';
import { lock } from '../utils/lock.js';
import { sendError } from '../utils/sendError.js';
import { traced } from '../utils/trace.js';
import { translate } from '../utils/translate.js';
import { recordCurrencyDelta } from './currencyLedger.js';

const validWeaponNames = new Set<string>(Object.keys(weapons));

export const isWeaponName = (value: unknown): value is WeaponName => (
  typeof value === 'string' && validWeaponNames.has(value)
);

export const toWeaponItemsMap = (
  rows: readonly BruteWeaponItemDTO[] | undefined,
): Partial<Record<WeaponName, { rarity: ItemRarity; forgeLevel: number }>> => {
  const map: Partial<Record<WeaponName, { rarity: ItemRarity; forgeLevel: number }>> = {};

  if (!rows) {
    return map;
  }

  for (const row of rows) {
    map[row.weapon] = {
      rarity: row.rarity,
      forgeLevel: clampForgeLevel(row.forgeLevel),
    };
  }

  return map;
};

/**
 * Ensures every weapon currently owned by a brute has a matching BruteWeaponItem row.
 */
export const ensureBruteWeaponItems = async (
  tx: Prisma.TransactionClient,
  bruteId: string,
  ownedWeapons: readonly WeaponName[],
): Promise<BruteWeaponItemDTO[]> => {
  const uniqueWeapons = [...new Set(ownedWeapons)];

  if (uniqueWeapons.length === 0) {
    return [];
  }

  await traced('pantheon.forging.ensureItems', () => tx.bruteWeaponItem.createMany({
    data: uniqueWeapons.map((weapon) => ({
      bruteId,
      weapon,
      rarity: getPantheonWeaponRarityId(weapon),
      forgeLevel: 0,
    })),
    skipDuplicates: true,
  }));

  const rows = await traced('pantheon.forging.listItems', () => tx.bruteWeaponItem.findMany({
    where: {
      bruteId,
      weapon: { in: uniqueWeapons },
    },
    select: {
      weapon: true,
      rarity: true,
      forgeLevel: true,
    },
    orderBy: { weapon: 'asc' },
  }));

  return rows.map((row) => ({
    weapon: row.weapon,
    rarity: row.rarity,
    forgeLevel: clampForgeLevel(row.forgeLevel),
  }));
};

type ForgeWeaponBody = {
  protectWithDiamonds?: unknown;
};

export const PantheonForging = {
  list: (prisma: PrismaClient) => async (
    req: Request<{ name: string }>,
    res: Response<PantheonWeaponForgeListResponse>,
  ) => {
    try {
      const authed = await auth(prisma, req);
      const bruteName = req.params.name?.trim();

      if (!bruteName) {
        throw new InvalidAPIUseError(authed, translate('missingParameters', authed));
      }

      const response = await prisma.$transaction(async (tx) => {
        const brute = await tx.brute.findFirst({
          where: {
            nameLower: bruteName.toLowerCase(),
            deletedAt: null,
            userId: authed.id,
          },
          select: {
            id: true,
            weapons: true,
          },
        });

        if (!brute) {
          throw new NotFoundError(translate('bruteNotFound', authed));
        }

        const userRow = await tx.user.findUnique({
          where: { id: authed.id },
          select: {
            gold: true,
            diamonds: true,
          },
        });

        const items = await ensureBruteWeaponItems(tx, brute.id, brute.weapons);

        return {
          items,
          gold: userRow?.gold ?? 0,
          diamonds: userRow?.diamonds ?? 0,
        };
      });

      res.status(200).send(response);
    } catch (error) {
      sendError(res, error);
    }
  },

  forge: (prisma: PrismaClient) => async (
    req: Request<{ name: string; weapon: string }, unknown, ForgeWeaponBody>,
    res: Response<PantheonForgeWeaponResponse>,
  ) => {
    try {
      const authed = await auth(prisma, req);
      const bruteName = req.params.name?.trim();
      const rawWeapon = req.params.weapon?.trim();
      const protectWithDiamonds = req.body?.protectWithDiamonds === true;

      if (!bruteName || !isWeaponName(rawWeapon)) {
        throw new ExpectedError('Invalid weapon forge request');
      }

      const response = await prisma.$transaction(async (tx) => {
        const lockedUser = await lock.User(tx, authed.id, ['gold', 'diamonds']);

        if (!lockedUser) {
          throw new ExpectedError('User account not found');
        }

        const brute = await lock.OwnedBrute(tx, authed.id, bruteName, ['weapons']);

        if (!brute) {
          throw new NotFoundError(translate('bruteNotFound', authed));
        }

        if (!brute.weapons.includes(rawWeapon)) {
          throw new ExpectedError('Brute does not own this weapon');
        }

        const existingItem = await tx.bruteWeaponItem.upsert({
          where: {
            bruteId_weapon: {
              bruteId: brute.id,
              weapon: rawWeapon,
            },
          },
          update: {},
          create: {
            bruteId: brute.id,
            weapon: rawWeapon,
            rarity: getPantheonWeaponRarityId(rawWeapon),
            forgeLevel: 0,
          },
          select: {
            id: true,
            weapon: true,
            rarity: true,
            forgeLevel: true,
          },
        });

        const previousForgeLevel = clampForgeLevel(existingItem.forgeLevel);
        const step = getForgeStepForLevel(previousForgeLevel);

        if (!step || previousForgeLevel >= PANTHEON_FORGE_MAX_LEVEL) {
          throw new LimitError('Weapon is already at maximum forge level (+10)');
        }

        // Deduct Gold via immutable ledger.
        let goldBalance = lockedUser.gold;
        let diamondBalance = lockedUser.diamonds;

        const goldLedger = await recordCurrencyDelta(tx, {
          userId: authed.id,
          currency: 'GOLD',
          delta: -step.goldCost,
          reason: 'PANTHEON_WEAPON_FORGE',
          metadata: {
            bruteId: brute.id,
            weapon: rawWeapon,
            targetLevel: step.targetLevel,
          },
        });

        goldBalance = goldLedger.gold;
        diamondBalance = goldLedger.diamonds;

        const usedProtection = Boolean(
          protectWithDiamonds && step.downgradeOnFail && step.protectDiamondCost > 0,
        );

        if (usedProtection) {
          const diamondLedger = await recordCurrencyDelta(tx, {
            userId: authed.id,
            currency: 'DIAMONDS',
            delta: -step.protectDiamondCost,
            reason: 'PANTHEON_FORGE_PROTECTION',
            metadata: {
              bruteId: brute.id,
              weapon: rawWeapon,
              targetLevel: step.targetLevel,
            },
          });

          goldBalance = diamondLedger.gold;
          diamondBalance = diamondLedger.diamonds;
        }

        // Server-authoritative forge roll.
        const succeeded = (Math.random() * 100) < step.successRatePct;
        let nextForgeLevel = previousForgeLevel;
        let downgraded = false;

        if (succeeded) {
          nextForgeLevel = step.targetLevel;
        } else if (step.downgradeOnFail && !usedProtection) {
          nextForgeLevel = Math.max(0, previousForgeLevel - 1);
          downgraded = nextForgeLevel < previousForgeLevel;
        }

        const updatedItem = await traced('pantheon.forging.updateItem', () => tx.bruteWeaponItem.update({
          where: { id: existingItem.id },
          data: { forgeLevel: nextForgeLevel },
          select: {
            weapon: true,
            rarity: true,
            forgeLevel: true,
          },
        }));

        await tx.brute.update({
          where: { id: brute.id },
          data: { lastActiveAt: new Date() },
          select: { id: true },
        });

        return {
          item: updatedItem,
          previousForgeLevel,
          succeeded,
          downgraded,
          protected: usedProtection,
          gold: goldBalance,
          diamonds: diamondBalance,
        };
      });

      res.status(200).send(response);
    } catch (error) {
      sendError(res, error);
    }
  },
};
