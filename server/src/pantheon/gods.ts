import {
  aggregatePantheonGodBonuses,
  BruteGodProgressDTO,
  BrutePantheonCombatProfile,
  canUnlockGodNode,
  findSupremeSkillById,
  getGodProgressLevelsMap,
  getGodUnlockedNodesMap,
  getNextAutoUnlockableGodNode,
  getTotalDivinePointsForLevel,
  getUnlockedPantheonAuras,
  getValidatedEquippedAura,
  InvalidAPIUseError,
  LimitError,
  NotFoundError,
  PANTHEON_FALLEN_GOD_INACTIVITY_MS,
  PANTHEON_FALLEN_GOD_RITUAL_WINS,
  PANTHEON_GOD_MAX_TREE_LEVEL,
  PANTHEON_GOD_UNLOCK_LEVEL,
  PANTHEON_GODS_RESPEC_GOLD_COST,
  PANTHEON_MAX_GODS_PER_BRUTE,
  PANTHEON_SUPREME_LEVEL,
  PANTHEON_TOTAL_GOD_NODES,
  PantheonGodsStateResponse,
  resolveUnlockedGodNodeIds,
} from '@labrute/core';
import {
  GodName, Prisma, PrismaClient,
} from '@labrute/prisma';
import type { Request, Response } from 'express';
import { auth } from '../utils/auth.js';
import { lock } from '../utils/lock.js';
import { sendError } from '../utils/sendError.js';
import { BadRequestError } from '../utils/requestValidation.js';
import { traced } from '../utils/trace.js';
import { translate } from '../utils/translate.js';
import { recordCurrencyDelta } from './currencyLedger.js';
import { toEquipmentStatInputs } from './equipment.js';
import { incrementUserDailyMissionProgress } from './missions.js';

export const getEffectiveRespecGoldCost = (): number => {
  const rawOverride = process.env.PANTHEON_RESPEC_GOLD_COST;

  if (rawOverride !== undefined && rawOverride !== '') {
    const parsed = Number.parseInt(rawOverride, 10);

    if (Number.isSafeInteger(parsed) && parsed >= 0) {
      return parsed;
    }
  }

  if (process.env.NODE_ENV !== 'production' || process.env.PANTHEON_FREE_RESPEC === 'true') {
    return 0;
  }

  return PANTHEON_GODS_RESPEC_GOLD_COST;
};

const validGodNames = new Set<string>(Object.values(GodName));

const isGodName = (value: unknown): value is GodName => (
  typeof value === 'string' && validGodNames.has(value)
);

type GodInactivitySubject = {
  id: string;
  isGodState: boolean;
  isFallenGod: boolean;
  fallenGodRitualWins: number;
  lastActiveAt: Date;
};

type ProgressRowInput = {
  god: GodName;
  level: number;
  unlockedNodeIds: string[];
  completedAt: Date | null;
  order: number;
};

export const getBruteInactivityDays = (lastActiveAt: Date, now = new Date()): number => {
  const diffMs = Math.max(0, now.getTime() - lastActiveAt.getTime());

  return Math.floor(diffMs / (24 * 60 * 60 * 1000));
};

export const toCombatGodProfile = (brute: {
  activeGod: GodName | null;
  equippedAura?: GodName | null;
  supremeSkill: string | null;
  isGodState: boolean;
  isFallenGod: boolean;
  godProgress?: readonly Pick<BruteGodProgressDTO, 'god' | 'level' | 'unlockedNodeIds'>[];
  equipmentItems?: readonly {
    slot?: import('@labrute/prisma').EquipmentSlot;
    templateKey: string;
    rarity?: import('@labrute/prisma').ItemRarity;
    forgeLevel?: number;
    equipped: boolean;
    bonusStats: unknown;
  }[];
}): BrutePantheonCombatProfile => ({
  activeGod: brute.activeGod,
  equippedAura: brute.equippedAura ?? null,
  godLevels: getGodProgressLevelsMap(brute.godProgress),
  godUnlockedNodes: getGodUnlockedNodesMap(brute.godProgress),
  supremeSkill: brute.supremeSkill,
  isGodState: brute.isGodState,
  isFallenGod: brute.isFallenGod,
  equipmentItems: toEquipmentStatInputs(brute.equipmentItems),
});

/**
 * Transitions a God-State brute to Fallen God if >= 14 days passed since `lastActiveAt`.
 * Returns the effective status fields without touching `lastActiveAt`.
 */
export const evaluateGodInactivity = async (
  db: Pick<Prisma.TransactionClient, 'brute'>,
  brute: GodInactivitySubject,
  now = new Date(),
): Promise<{
  isFallenGod: boolean;
  fallenGodRitualWins: number;
  transitioned: boolean;
}> => {
  if (!brute.isGodState || brute.isFallenGod) {
    return {
      isFallenGod: brute.isFallenGod,
      fallenGodRitualWins: brute.fallenGodRitualWins,
      transitioned: false,
    };
  }

  const elapsedMs = now.getTime() - brute.lastActiveAt.getTime();

  if (elapsedMs < PANTHEON_FALLEN_GOD_INACTIVITY_MS) {
    return {
      isFallenGod: false,
      fallenGodRitualWins: brute.fallenGodRitualWins,
      transitioned: false,
    };
  }

  await traced('pantheon.gods.markFallenGod', () => db.brute.update({
    where: { id: brute.id },
    data: {
      isFallenGod: true,
      fallenGodRitualWins: 0,
    },
    select: { id: true },
  }));

  return {
    isFallenGod: true,
    fallenGodRitualWins: 0,
    transitioned: true,
  };
};

/**
 * Batch inactivity sweep executed by the daily cron job.
 */
export const enforcePantheonFallenGodInactivity = async (
  prisma: PrismaClient,
  now = new Date(),
): Promise<number> => {
  const cutoff = new Date(now.getTime() - PANTHEON_FALLEN_GOD_INACTIVITY_MS);

  const result = await prisma.brute.updateMany({
    where: {
      deletedAt: null,
      isGodState: true,
      isFallenGod: false,
      lastActiveAt: {
        lte: cutoff,
      },
    },
    data: {
      isFallenGod: true,
      fallenGodRitualWins: 0,
    },
  });

  return result.count;
};

/**
 * Computes the post-fight Fallen God recovery ritual update (5 Arena wins restores God State).
 */
export const getFallenGodVictoryUpdate = (brute: {
  isGodState: boolean;
  isFallenGod: boolean;
  fallenGodRitualWins: number;
}): { isFallenGod?: boolean; fallenGodRitualWins?: number } => {
  if (!brute.isGodState || !brute.isFallenGod) {
    return {};
  }

  const nextWins = brute.fallenGodRitualWins + 1;

  if (nextWins >= PANTHEON_FALLEN_GOD_RITUAL_WINS) {
    return {
      isFallenGod: false,
      fallenGodRitualWins: 0,
    };
  }

  return {
    fallenGodRitualWins: nextWins,
  };
};

const buildGodsStateResponse = (
  brute: {
    name: string;
    level: number;
    activeGod: GodName | null;
    equippedAura?: GodName | null;
    supremeSkill: string | null;
    isGodState: boolean;
    isFallenGod: boolean;
    fallenGodRitualWins: number;
    lastActiveAt: Date;
  },
  progressRows: ProgressRowInput[],
  now = new Date(),
): PantheonGodsStateResponse => {
  const totalDivinePoints = getTotalDivinePointsForLevel(brute.level);
  const spentDivinePoints = progressRows.reduce((sum, row) => sum + row.level, 0);
  const availableDivinePoints = Math.max(0, totalDivinePoints - spentDivinePoints);

  const completedGodsCount = progressRows.filter(
    (row) => row.level >= PANTHEON_GOD_MAX_TREE_LEVEL,
  ).length;

  const activeGodLevel = brute.activeGod
    ? (progressRows.find((r) => r.god === brute.activeGod)?.level ?? 0)
    : PANTHEON_GOD_MAX_TREE_LEVEL;

  const hasIncompleteActiveGod = progressRows.some(
    (row) => row.level > 0 && row.level < PANTHEON_GOD_MAX_TREE_LEVEL,
  ) || Boolean(brute.activeGod && activeGodLevel < PANTHEON_GOD_MAX_TREE_LEVEL);

  const godLevels = getGodProgressLevelsMap(progressRows);
  const godUnlockedNodes = getGodUnlockedNodesMap(progressRows);
  const unlockedAuras = getUnlockedPantheonAuras(godLevels);
  const equippedAura = getValidatedEquippedAura(brute.equippedAura, godLevels);

  const bonuses = aggregatePantheonGodBonuses(godLevels, {
    isGodState: brute.isGodState,
    isFallenGod: brute.isFallenGod,
    supremeSkill: brute.supremeSkill,
    godUnlockedNodes,
  });

  const canChooseSupreme = brute.level >= PANTHEON_SUPREME_LEVEL
    && completedGodsCount >= PANTHEON_MAX_GODS_PER_BRUTE;

  return {
    bruteName: brute.name,
    bruteLevel: brute.level,
    unlocked: brute.level >= PANTHEON_GOD_UNLOCK_LEVEL,
    unlockLevel: PANTHEON_GOD_UNLOCK_LEVEL,
    totalDivinePoints,
    spentDivinePoints,
    availableDivinePoints,
    activeGod: brute.activeGod,
    equippedAura,
    unlockedAuras,
    hasIncompleteActiveGod,
    progress: progressRows.map((row) => ({
      god: row.god,
      level: row.level,
      unlockedNodeIds: resolveUnlockedGodNodeIds(row.god, row.level, row.unlockedNodeIds),
      completedAt: row.completedAt ? row.completedAt.toISOString() : null,
      order: row.order,
    })),
    completedGodsCount,
    totalNodesCompleted: spentDivinePoints,
    maxTotalNodes: PANTHEON_TOTAL_GOD_NODES,
    isGodState: brute.isGodState,
    isFallenGod: brute.isFallenGod,
    fallenGodRitualWins: brute.fallenGodRitualWins,
    fallenGodRitualRequired: PANTHEON_FALLEN_GOD_RITUAL_WINS,
    inactivityDays: getBruteInactivityDays(brute.lastActiveAt, now),
    lastActiveAt: brute.lastActiveAt.toISOString(),
    supremeSkill: brute.supremeSkill,
    canChooseSupreme,
    respecCostGold: getEffectiveRespecGoldCost(),
    bonuses,
  };
};

type SelectGodBody = {
  god?: unknown;
};

type SupremeSkillBody = {
  supremeSkill?: unknown;
};

type UpgradeGodBody = {
  nodeId?: unknown;
};

type SetAuraBody = {
  aura?: unknown;
};

const loadProgressRows = (
  tx: Prisma.TransactionClient,
  bruteId: string,
) => traced('pantheon.gods.listProgress', () => tx.bruteGodProgress.findMany({
  where: { bruteId },
  select: {
    god: true,
    level: true,
    unlockedNodeIds: true,
    completedAt: true,
    order: true,
  },
  orderBy: { order: 'asc' },
}));

export const PantheonGods = {
  get: (prisma: PrismaClient) => async (
    req: Request<{ name: string }>,
    res: Response<PantheonGodsStateResponse>,
  ) => {
    try {
      const authed = await auth(prisma, req);
      const bruteName = req.params.name?.trim();

      if (!bruteName) {
        throw new BadRequestError(translate('invalidParameters', authed));
      }

      const now = new Date();

      const brute = await traced('pantheon.gods.findBrute', () => prisma.brute.findFirst({
        where: {
          nameLower: bruteName.toLowerCase(),
          deletedAt: null,
        },
        select: {
          id: true,
          name: true,
          level: true,
          activeGod: true,
          equippedAura: true,
          supremeSkill: true,
          isGodState: true,
          isFallenGod: true,
          fallenGodRitualWins: true,
          lastActiveAt: true,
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
        },
      }));

      if (!brute) {
        throw new NotFoundError(translate('bruteNotFound'));
      }

      const inactivity = await evaluateGodInactivity(prisma, brute, now);

      const response = buildGodsStateResponse(
        {
          ...brute,
          isFallenGod: inactivity.isFallenGod,
          fallenGodRitualWins: inactivity.fallenGodRitualWins,
        },
        brute.godProgress,
        now,
      );

      res.status(200).send(response);
    } catch (error) {
      sendError(res, error);
    }
  },

  select: (prisma: PrismaClient) => async (
    req: Request<{ name: string }, unknown, SelectGodBody>,
    res: Response<PantheonGodsStateResponse>,
  ) => {
    try {
      const authed = await auth(prisma, req);
      const bruteName = req.params.name?.trim();
      const requestedGod = req.body?.god;

      if (!bruteName || !isGodName(requestedGod)) {
        throw new InvalidAPIUseError(authed, translate('invalidParameters', authed));
      }

      const now = new Date();

      const response = await prisma.$transaction(async (tx) => {
        const brute = await lock.OwnedBrute(tx, authed.id, bruteName, [
          'name',
          'level',
          'activeGod',
          'equippedAura',
          'supremeSkill',
          'isGodState',
          'isFallenGod',
          'fallenGodRitualWins',
          'lastActiveAt',
        ]);

        if (!brute) {
          throw new NotFoundError(translate('bruteNotFound', authed));
        }

        if (brute.level < PANTHEON_GOD_UNLOCK_LEVEL) {
          throw new LimitError(`Pantheon unlocks at level ${PANTHEON_GOD_UNLOCK_LEVEL}`);
        }

        const inactivity = await evaluateGodInactivity(tx, brute, now);
        const progressRows = await loadProgressRows(tx, brute.id);

        // Strict 2-God cap: a Brute can unlock at most 2 Gods out of 7.
        const otherStartedGods = progressRows.filter(
          (row) => row.god !== requestedGod && row.level > 0,
        );

        if (otherStartedGods.length >= PANTHEON_MAX_GODS_PER_BRUTE) {
          throw new BadRequestError(
            `A Brute can unlock at most ${PANTHEON_MAX_GODS_PER_BRUTE} Gods`,
          );
        }

        // Strict sequential lock: any started God must reach 20/20 before switching to another.
        const incompleteOther = otherStartedGods.find(
          (row) => row.level < PANTHEON_GOD_MAX_TREE_LEVEL,
        );

        if (incompleteOther) {
          throw new LimitError(
            `Must complete ${incompleteOther.god} (${incompleteOther.level}/${PANTHEON_GOD_MAX_TREE_LEVEL}) before switching Gods`,
          );
        }

        if (brute.activeGod && brute.activeGod !== requestedGod) {
          const activeRow = progressRows.find((row) => row.god === brute.activeGod);

          const activeLevel = activeRow?.level ?? 0;

          if (activeLevel > 0 && activeLevel < PANTHEON_GOD_MAX_TREE_LEVEL) {
            throw new LimitError(
              `Must complete ${brute.activeGod} (${activeLevel}/${PANTHEON_GOD_MAX_TREE_LEVEL}) before switching Gods`,
            );
          }
        }

        // Remove unspent level-0 rows so changing mind before spending works cleanly.
        await traced('pantheon.gods.pruneZeroRows', () => tx.bruteGodProgress.deleteMany({
          where: {
            bruteId: brute.id,
            god: { not: requestedGod },
            level: 0,
          },
        }));

        const existingTarget = progressRows.find((row) => row.god === requestedGod);

        if (!existingTarget) {
          await traced('pantheon.gods.createProgress', () => tx.bruteGodProgress.create({
            data: {
              bruteId: brute.id,
              god: requestedGod,
              level: 0,
              order: otherStartedGods.length + 1,
            },
            select: { id: true },
          }));
        }

        await traced('pantheon.gods.setActiveGod', () => tx.brute.update({
          where: { id: brute.id },
          data: {
            activeGod: requestedGod,
            lastActiveAt: now,
          },
          select: { id: true },
        }));

        const updatedRows = await loadProgressRows(tx, brute.id);

        return buildGodsStateResponse(
          {
            ...brute,
            activeGod: requestedGod,
            isFallenGod: inactivity.isFallenGod,
            fallenGodRitualWins: inactivity.fallenGodRitualWins,
            lastActiveAt: now,
          },
          updatedRows,
          now,
        );
      });

      res.status(200).send(response);
    } catch (error) {
      sendError(res, error);
    }
  },

  upgrade: (prisma: PrismaClient) => async (
    req: Request<{ name: string }, unknown, UpgradeGodBody>,
    res: Response<PantheonGodsStateResponse>,
  ) => {
    try {
      const authed = await auth(prisma, req);
      const bruteName = req.params.name?.trim();
      const rawNodeId = req.body?.nodeId;

      if (!bruteName) {
        throw new InvalidAPIUseError(authed, translate('invalidParameters', authed));
      }

      if (rawNodeId !== undefined && typeof rawNodeId !== 'string') {
        throw new InvalidAPIUseError(authed, translate('invalidParameters', authed));
      }

      const now = new Date();

      const response = await prisma.$transaction(async (tx) => {
        const brute = await lock.OwnedBrute(tx, authed.id, bruteName, [
          'name',
          'level',
          'activeGod',
          'equippedAura',
          'supremeSkill',
          'isGodState',
          'isFallenGod',
          'fallenGodRitualWins',
          'lastActiveAt',
        ]);

        if (!brute) {
          throw new NotFoundError(translate('bruteNotFound', authed));
        }

        if (brute.level < PANTHEON_GOD_UNLOCK_LEVEL) {
          throw new LimitError(`Pantheon unlocks at level ${PANTHEON_GOD_UNLOCK_LEVEL}`);
        }

        if (!brute.activeGod) {
          throw new LimitError('Select an active God before upgrading');
        }

        const inactivity = await evaluateGodInactivity(tx, brute, now);
        const progressRows = await loadProgressRows(tx, brute.id);

        const totalPoints = getTotalDivinePointsForLevel(brute.level);
        const spentPoints = progressRows.reduce((sum, row) => sum + row.level, 0);

        if (spentPoints >= totalPoints) {
          throw new LimitError('No divine points available');
        }

        const activeGod = brute.activeGod;
        const currentRow = progressRows.find((row) => row.god === activeGod);
        const currentLevel = currentRow?.level ?? 0;

        if (currentLevel === 0) {
          const otherStartedCount = progressRows.filter(
            (row) => row.god !== activeGod && row.level > 0,
          ).length;

          if (otherStartedCount >= PANTHEON_MAX_GODS_PER_BRUTE) {
            throw new BadRequestError(
              `A Brute can unlock at most ${PANTHEON_MAX_GODS_PER_BRUTE} Gods`,
            );
          }
        }

        if (currentLevel >= PANTHEON_GOD_MAX_TREE_LEVEL) {
          throw new LimitError(`${activeGod} is already completed (20/20)`);
        }

        const currentUnlocked = resolveUnlockedGodNodeIds(
          activeGod,
          currentLevel,
          currentRow?.unlockedNodeIds,
        );

        let targetNodeId: string;

        if (rawNodeId) {
          const check = canUnlockGodNode(activeGod, currentUnlocked, rawNodeId);

          if (!check.ok) {
            throw new LimitError(check.reason ?? 'Node cannot be unlocked yet');
          }

          targetNodeId = rawNodeId;
        } else {
          const nextNode = getNextAutoUnlockableGodNode(activeGod, currentUnlocked);

          if (!nextNode) {
            throw new LimitError(`${activeGod} has no remaining unlockable nodes`);
          }

          targetNodeId = nextNode.id;
        }

        const nextUnlocked = [...currentUnlocked, targetNodeId];
        const nextLevel = nextUnlocked.length;
        const completedAt = nextLevel >= PANTHEON_GOD_MAX_TREE_LEVEL ? now : null;

        await traced('pantheon.gods.upgradeProgress', () => tx.bruteGodProgress.upsert({
          where: {
            bruteId_god: {
              bruteId: brute.id,
              god: activeGod,
            },
          },
          create: {
            bruteId: brute.id,
            god: activeGod,
            level: nextLevel,
            unlockedNodeIds: nextUnlocked,
            completedAt,
            order: progressRows.length + 1,
          },
          update: {
            level: nextLevel,
            unlockedNodeIds: nextUnlocked,
            ...(completedAt ? { completedAt } : {}),
          },
          select: { id: true },
        }));

        const autoEquipAura = completedAt && !brute.equippedAura ? activeGod : undefined;

        await traced('pantheon.gods.touchActivity', () => tx.brute.update({
          where: { id: brute.id },
          data: {
            lastActiveAt: now,
            ...(autoEquipAura ? { equippedAura: autoEquipAura } : {}),
          },
          select: { id: true },
        }));

        await incrementUserDailyMissionProgress(tx, authed.id, ['progress_step_1'], 1, now);

        const updatedRows = await loadProgressRows(tx, brute.id);

        return buildGodsStateResponse(
          {
            ...brute,
            equippedAura: autoEquipAura ?? brute.equippedAura,
            isFallenGod: inactivity.isFallenGod,
            fallenGodRitualWins: inactivity.fallenGodRitualWins,
            lastActiveAt: now,
          },
          updatedRows,
          now,
        );
      });

      res.status(200).send(response);
    } catch (error) {
      sendError(res, error);
    }
  },

  chooseSupreme: (prisma: PrismaClient) => async (
    req: Request<{ name: string }, unknown, SupremeSkillBody>,
    res: Response<PantheonGodsStateResponse>,
  ) => {
    try {
      const authed = await auth(prisma, req);
      const bruteName = req.params.name?.trim();
      const rawSkill = req.body?.supremeSkill;

      if (!bruteName || typeof rawSkill !== 'string') {
        throw new InvalidAPIUseError(authed, translate('invalidParameters', authed));
      }

      const supreme = findSupremeSkillById(rawSkill);

      if (!supreme) {
        throw new InvalidAPIUseError(authed, translate('invalidParameters', authed));
      }

      const now = new Date();

      const response = await prisma.$transaction(async (tx) => {
        const brute = await lock.OwnedBrute(tx, authed.id, bruteName, [
          'name',
          'level',
          'activeGod',
          'equippedAura',
          'supremeSkill',
          'isGodState',
          'isFallenGod',
          'fallenGodRitualWins',
          'lastActiveAt',
        ]);

        if (!brute) {
          throw new NotFoundError(translate('bruteNotFound', authed));
        }

        if (brute.level < PANTHEON_SUPREME_LEVEL) {
          throw new LimitError(`Supreme skill requires level ${PANTHEON_SUPREME_LEVEL}`);
        }

        const progressRows = await loadProgressRows(tx, brute.id);

        const completedRows = progressRows.filter(
          (row) => row.level >= PANTHEON_GOD_MAX_TREE_LEVEL,
        );

        if (completedRows.length < PANTHEON_MAX_GODS_PER_BRUTE) {
          throw new LimitError(
            `Must complete ${PANTHEON_MAX_GODS_PER_BRUTE} Gods at 20/20 before ascending`,
          );
        }

        if (!completedRows.some((row) => row.god === supreme.god)) {
          throw new BadRequestError(
            'Supreme skill must belong to one of your completed Gods',
          );
        }

        await traced('pantheon.gods.activateSupreme', () => tx.brute.update({
          where: { id: brute.id },
          data: {
            supremeSkill: supreme.id,
            isGodState: true,
            isFallenGod: false,
            fallenGodRitualWins: 0,
            lastActiveAt: now,
          },
          select: { id: true },
        }));

        return buildGodsStateResponse(
          {
            ...brute,
            supremeSkill: supreme.id,
            isGodState: true,
            isFallenGod: false,
            fallenGodRitualWins: 0,
            lastActiveAt: now,
          },
          progressRows,
          now,
        );
      });

      res.status(200).send(response);
    } catch (error) {
      sendError(res, error);
    }
  },

  setAura: (prisma: PrismaClient) => async (
    req: Request<{ name: string }, unknown, SetAuraBody>,
    res: Response<PantheonGodsStateResponse>,
  ) => {
    try {
      const authed = await auth(prisma, req);
      const bruteName = req.params.name?.trim();
      const rawAura = req.body?.aura;

      if (!bruteName || (rawAura !== null && !isGodName(rawAura))) {
        throw new BadRequestError(translate('invalidParameters', authed));
      }

      const now = new Date();

      const response = await prisma.$transaction(async (tx) => {
        const brute = await lock.OwnedBrute(tx, authed.id, bruteName, [
          'name',
          'level',
          'activeGod',
          'equippedAura',
          'supremeSkill',
          'isGodState',
          'isFallenGod',
          'fallenGodRitualWins',
          'lastActiveAt',
        ]);

        if (!brute) {
          throw new NotFoundError(translate('bruteNotFound', authed));
        }

        const inactivity = await evaluateGodInactivity(tx, brute, now);
        const progressRows = await loadProgressRows(tx, brute.id);

        if (rawAura !== null) {
          const targetRow = progressRows.find((row) => row.god === rawAura);

          if (!targetRow || targetRow.level < PANTHEON_GOD_MAX_TREE_LEVEL) {
            throw new BadRequestError(
              `Must complete ${rawAura} (${PANTHEON_GOD_MAX_TREE_LEVEL}/${PANTHEON_GOD_MAX_TREE_LEVEL}) before equipping its Aura`,
            );
          }
        }

        await traced('pantheon.gods.setAura', () => tx.brute.update({
          where: { id: brute.id },
          data: {
            equippedAura: rawAura,
            lastActiveAt: now,
          },
          select: { id: true },
        }));

        return buildGodsStateResponse(
          {
            ...brute,
            equippedAura: rawAura,
            isFallenGod: inactivity.isFallenGod,
            fallenGodRitualWins: inactivity.fallenGodRitualWins,
            lastActiveAt: now,
          },
          progressRows,
          now,
        );
      });

      res.status(200).send(response);
    } catch (error) {
      sendError(res, error);
    }
  },

  reset: (prisma: PrismaClient) => async (
    req: Request<{ name: string }>,
    res: Response<PantheonGodsStateResponse>,
  ) => {
    try {
      const authed = await auth(prisma, req);
      const bruteName = req.params.name?.trim();

      if (!bruteName) {
        throw new BadRequestError(translate('invalidParameters', authed));
      }

      const now = new Date();
      const respecCost = getEffectiveRespecGoldCost();

      const response = await prisma.$transaction(async (tx) => {
        const brute = await lock.OwnedBrute(tx, authed.id, bruteName, [
          'name',
          'level',
          'activeGod',
          'equippedAura',
          'supremeSkill',
          'isGodState',
          'isFallenGod',
          'fallenGodRitualWins',
          'lastActiveAt',
        ]);

        if (!brute) {
          throw new NotFoundError(translate('bruteNotFound', authed));
        }

        let updatedGold: number | undefined;

        if (respecCost > 0) {
          const ledger = await recordCurrencyDelta(tx, {
            userId: authed.id,
            currency: 'GOLD',
            delta: -respecCost,
            reason: 'PANTHEON_GODS_RESPEC',
            metadata: {
              bruteId: brute.id,
              bruteName: brute.name,
            },
          });

          updatedGold = ledger.gold;
        }

        await traced('pantheon.gods.resetProgress', () => tx.bruteGodProgress.deleteMany({
          where: { bruteId: brute.id },
        }));

        await traced('pantheon.gods.resetBruteFields', () => tx.brute.update({
          where: { id: brute.id },
          data: {
            activeGod: null,
            equippedAura: null,
            supremeSkill: null,
            isGodState: false,
            isFallenGod: false,
            fallenGodRitualWins: 0,
            lastActiveAt: now,
          },
          select: { id: true },
        }));

        const nextState = buildGodsStateResponse(
          {
            ...brute,
            activeGod: null,
            equippedAura: null,
            supremeSkill: null,
            isGodState: false,
            isFallenGod: false,
            fallenGodRitualWins: 0,
            lastActiveAt: now,
          },
          [],
          now,
        );

        return updatedGold !== undefined
          ? {
            ...nextState,
            gold: updatedGold,
          }
          : nextState;
      });

      res.status(200).send(response);
    } catch (error) {
      sendError(res, error);
    }
  },
};
