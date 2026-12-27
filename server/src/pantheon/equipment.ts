import {
  BruteEquipmentItemDTO,
  canBruteEquipRarity,
  ExpectedError,
  getEquipmentTemplateByKey,
  InvalidAPIUseError,
  NotFoundError,
  PANTHEON_EQUIPMENT_SLOTS,
  PantheonEquipmentStateResponse,
  PantheonEquipmentStatInput,
  parseEquipmentBonusStats,
} from '@labrute/core';
import {
  EquipmentSlot, ItemRarity, PrismaClient,
} from '@labrute/prisma';
import type { Request, Response } from 'express';
import { auth } from '../utils/auth.js';
import { lock } from '../utils/lock.js';
import { sendError } from '../utils/sendError.js';
import { traced } from '../utils/trace.js';
import { translate } from '../utils/translate.js';

const validSlots = new Set<string>(PANTHEON_EQUIPMENT_SLOTS);

const isEquipmentSlot = (value: unknown): value is EquipmentSlot => (
  typeof value === 'string' && validSlots.has(value)
);

export const toEquipmentStatInputs = (
  rows: readonly {
    slot?: EquipmentSlot;
    templateKey: string;
    rarity?: ItemRarity;
    forgeLevel?: number;
    equipped: boolean;
    bonusStats: unknown;
  }[] | undefined,
): PantheonEquipmentStatInput[] => {
  if (!rows || rows.length === 0) {
    return [];
  }

  return rows.map((row) => ({
    slot: row.slot,
    templateKey: row.templateKey,
    equipped: row.equipped,
    rarity: row.rarity,
    forgeLevel: row.forgeLevel,
    stats: parseEquipmentBonusStats(row.templateKey, row.bonusStats),
  }));
};

const toEquipmentDTO = (row: {
  id: string;
  slot: EquipmentSlot;
  templateKey: string;
  rarity: BruteEquipmentItemDTO['rarity'];
  forgeLevel: number;
  equipped: boolean;
  bonusStats: unknown;
}): BruteEquipmentItemDTO => ({
  id: row.id,
  slot: row.slot,
  templateKey: row.templateKey,
  rarity: row.rarity,
  forgeLevel: row.forgeLevel,
  equipped: row.equipped,
  stats: parseEquipmentBonusStats(row.templateKey, row.bonusStats),
});

const loadEquipmentState = async (
  prisma: PrismaClient,
  bruteId: string,
  userId: string,
): Promise<PantheonEquipmentStateResponse> => {
  const [items, materials] = await Promise.all([
    traced('pantheon.equipment.listItems', () => prisma.bruteEquipmentItem.findMany({
      where: { bruteId },
      select: {
        id: true,
        slot: true,
        templateKey: true,
        rarity: true,
        forgeLevel: true,
        equipped: true,
        bonusStats: true,
      },
      orderBy: [{ slot: 'asc' }, { equipped: 'desc' }, { createdAt: 'asc' }],
    })),
    traced('pantheon.equipment.listMaterials', () => prisma.userCraftingMaterial.findMany({
      where: { userId },
      select: {
        materialKey: true,
        amount: true,
      },
      orderBy: { materialKey: 'asc' },
    })),
  ]);

  return {
    items: items.map(toEquipmentDTO),
    materials,
  };
};

type EquipSlotBody = {
  itemId?: unknown;
};

export const PantheonEquipment = {
  get: (prisma: PrismaClient) => async (
    req: Request<{ name: string }>,
    res: Response<PantheonEquipmentStateResponse>,
  ) => {
    try {
      const authed = await auth(prisma, req);
      const bruteName = req.params.name?.trim();

      if (!bruteName) {
        throw new InvalidAPIUseError(authed, translate('missingParameters', authed));
      }

      const brute = await prisma.brute.findFirst({
        where: {
          nameLower: bruteName.toLowerCase(),
          deletedAt: null,
          userId: authed.id,
        },
        select: { id: true },
      });

      if (!brute) {
        throw new NotFoundError(translate('bruteNotFound', authed));
      }

      const response = await loadEquipmentState(prisma, brute.id, authed.id);

      res.status(200).send(response);
    } catch (error) {
      sendError(res, error);
    }
  },

  equipSlot: (prisma: PrismaClient) => async (
    req: Request<{ name: string; slot: string }, unknown, EquipSlotBody>,
    res: Response<PantheonEquipmentStateResponse>,
  ) => {
    try {
      const authed = await auth(prisma, req);
      const bruteName = req.params.name?.trim();
      const rawSlot = req.params.slot?.trim();
      const itemId = req.body?.itemId;

      if (
        !bruteName
        || !isEquipmentSlot(rawSlot)
        || (itemId !== null && typeof itemId !== 'string')
      ) {
        throw new ExpectedError('Invalid equipment update request');
      }

      await prisma.$transaction(async (tx) => {
        const brute = await lock.OwnedBrute(
          tx,
          authed.id,
          bruteName,
          ['level', 'isGodState', 'isFallenGod'],
        );

        if (!brute) {
          throw new NotFoundError(translate('bruteNotFound', authed));
        }

        if (itemId !== null) {
          const item = await tx.bruteEquipmentItem.findFirst({
            where: {
              id: itemId,
              bruteId: brute.id,
              slot: rawSlot,
            },
            select: {
              id: true,
              templateKey: true,
              rarity: true,
            },
          });

          if (!item || !getEquipmentTemplateByKey(item.templateKey)) {
            throw new NotFoundError('Equipment item not found for this slot');
          }

          const lockCheck = canBruteEquipRarity(item.rarity, brute);

          if (!lockCheck.allowed) {
            throw new InvalidAPIUseError(
              authed,
              lockCheck.requiresGodState
                ? 'Requires active God State to equip Mythic gear'
                : `Requires level ${lockCheck.requiredLevel} to equip this rarity`,
            );
          }
        }

        // Enforce strictly at most 1 equipped item per slot.
        await tx.bruteEquipmentItem.updateMany({
          where: {
            bruteId: brute.id,
            slot: rawSlot,
            equipped: true,
          },
          data: { equipped: false },
        });

        if (itemId !== null) {
          await tx.bruteEquipmentItem.update({
            where: { id: itemId },
            data: { equipped: true },
            select: { id: true },
          });
        }

        await tx.brute.update({
          where: { id: brute.id },
          data: { lastActiveAt: new Date() },
          select: { id: true },
        });
      });

      const bruteRef = await prisma.brute.findFirst({
        where: {
          nameLower: bruteName.toLowerCase(),
          deletedAt: null,
          userId: authed.id,
        },
        select: { id: true },
      });

      if (!bruteRef) {
        throw new NotFoundError(translate('bruteNotFound', authed));
      }

      const response = await loadEquipmentState(prisma, bruteRef.id, authed.id);

      res.status(200).send(response);
    } catch (error) {
      sendError(res, error);
    }
  },
};
