import {
  BrutePetProgress,
  CalculatedBrute,
  fightBackgrounds,
  Fighter,
  getCalculatedBrute,
  getPantheonIsoWeekKey,
  getPantheonUtcDateKey,
  InvalidAPIUseError,
  LimitError,
  Modifiers,
  NotFoundError,
  PANTHEON_FIGHT_COOLDOWN_MS,
  PANTHEON_TITAN_DEFAULT_MAX_HP,
  PANTHEON_TITAN_MAX_DAILY_ATTEMPTS,
  PANTHEON_TITAN_MILESTONES,
  PantheonFightOptions,
  PantheonTitanClaimMilestoneResponse,
  PantheonTitanFightResponse,
  PantheonTitanLeaderboardEntry,
  PantheonTitanStateResponse,
  pickWeeklyTitanTemplate,
  resolvePantheonWeekendEvent,
  SkillByName,
  SkillId,
  StepType,
  WeaponByName,
  WeaponId,
  weightedRandom,
} from '@labrute/core';
import {
  Gender, GodName, PetName, Prisma, PrismaClient,
} from '@labrute/prisma';
import type { Request, Response } from 'express';
import { auth } from '../utils/auth.js';
import { applySpy } from '../utils/fight/applySpy.js';
import { createFightRewind } from '../utils/fight/fightRewind.js';
import {
  checkDeaths,
  fighterArrives,
  orderFighters,
  playFighterTurn,
  saboteur,
  Stats,
} from '../utils/fight/fightMethods.js';
import type { DetailedFight, DetailedFighter } from '../utils/fight/generateFight.js';
import { getFighters } from '../utils/fight/getFighters.js';
import { lock } from '../utils/lock.js';
import { sendError } from '../utils/sendError.js';
import { ServerState } from '../utils/ServerState.js';
import { traced } from '../utils/trace.js';
import { translate } from '../utils/translate.js';
import { recordCurrencyDelta } from './currencyLedger.js';
import { serializeFighterDivineMeta } from './divineCombat.js';
import { claimBruteFightCooldown } from './fightCooldown.js';
import { toCombatGodProfile } from './gods.js';
import { toPetStarsMap } from './petReform.js';
import { toWeaponItemsMap } from './forging.js';
import { syncBruteUnlockedTitles } from './ranked.js';
import { getValidatedEquippedTitle } from './titleCombat.js';
import { summarizeTrainingFight } from './trainingDummy.js';

export const WEEKLY_TITAN_ID = '00000000-0000-4000-8000-00000000f701';

const TITAN_BODY_BY_GOD: Record<GodName, string> = {
  zeus: '10070011000',
  ares: '10070111200',
  gaia: '10071011300',
  apollo: '10070211400',
  hades: '10070311500',
  athena: '10070411100',
  poseidon: '10070511600',
};

const TITAN_COLORS_BY_GOD: Record<GodName, string> = {
  zeus: 'd8c3a5d8c3a5d8c3a52c6eb52c6eb52c6eb52c6eb52c6eb5'
    + 'e8f1f5e8f1f5e8f1f5ffd54f1e66c41e66c4e8f1f5e8f1f5',
  ares: 'c49a7ec49a7ec49a7e8b1e1e8b1e1e8b1e1e8b1e1e8b1e1e'
    + '4a14144a14144a1414ff6b359e2a229e2a224a14144a1414',
  gaia: '9c88669c88669c88662e7d322e7d322e7d322e7d322e7d32'
    + '5c40335c40335c4033a9d3462e7d322e7d325c40335c4033',
  apollo: 'e6c89ae6c89ae6c89ad4a017d4a017d4a017d4a017d4a017'
    + 'fff8e1fff8e1fff8e1ff9800b8860bb8860bfff8e1fff8e1',
  hades: 'b0a4b8b0a4b8b0a4b84a235a4a235a4a235a4a235a4a235a'
    + '2b174a2b174a2b174aa970ff6a1b9a6a1b9a2b174a2b174a',
  athena: 'e0ccb0e0ccb0e0ccb01565c01565c01565c01565c01565c0'
    + 'fff3e0fff3e0fff3e0ffd54f267c85267c85fff3e0fff3e0',
  poseidon: 'b4cfd8b4cfd8b4cfd80277bd0277bd0277bd0277bd0277bd'
    + '00acc100acc100acc180deea01579b01579b00acc100acc1',
};

const toPetLevelsMap = (
  rows: readonly BrutePetProgress[] | undefined,
): Partial<Record<PetName, number>> => {
  const levels: Partial<Record<PetName, number>> = {};

  if (!rows) {
    return levels;
  }

  for (const row of rows) {
    levels[row.pet] = row.level;
  }

  return levels;
};

type TitanRow = {
  id: string;
  weekKey: string;
  name: string;
  themeGod: GodName;
  maxHp: bigint;
  currentHp: bigint;
  defeatedAt: Date | null;
};

export const ensureCurrentWeeklyTitan = async (
  db: PrismaClient | Prisma.TransactionClient,
  now = new Date(),
): Promise<TitanRow> => {
  const weekKey = getPantheonIsoWeekKey(now);
  const template = pickWeeklyTitanTemplate(weekKey);

  await traced('pantheon.titan.ensure', () => db.weeklyTitan.createMany({
    data: [{
      weekKey,
      name: template.name,
      themeGod: template.themeGod,
      maxHp: PANTHEON_TITAN_DEFAULT_MAX_HP,
      currentHp: PANTHEON_TITAN_DEFAULT_MAX_HP,
    }],
    skipDuplicates: true,
  }));

  const row = await traced('pantheon.titan.findWeek', () => db.weeklyTitan.findUnique({
    where: { weekKey },
    select: {
      id: true,
      weekKey: true,
      name: true,
      themeGod: true,
      maxHp: true,
      currentHp: true,
      defeatedAt: true,
    },
  }));

  if (!row) {
    throw new Error('Failed to load current weekly titan');
  }

  return row;
};

const computeHpPercent = (currentHp: bigint, maxHp: bigint): number => {
  if (maxHp <= 0n) {
    return 0;
  }

  const scaled = Number((currentHp * 10_000n) / maxHp) / 100;

  return Math.max(0, Math.min(100, scaled));
};

export const buildTitanStateResponse = async (
  db: PrismaClient | Prisma.TransactionClient,
  options: {
    userId?: string | null;
    bruteId?: string | null;
    now?: Date;
  } = {},
): Promise<PantheonTitanStateResponse> => {
  const now = options.now ?? new Date();
  const titan = await ensureCurrentWeeklyTitan(db, now);

  const rawTop = await traced('pantheon.titan.leaderboard', () => (
    db.$queryRaw<Array<{
      bruteId: string;
      name: string;
      level: number;
      totalDamage: bigint;
      attempts: bigint;
    }>>`
      SELECT
        a."bruteId",
        b.name,
        b.level,
        SUM(a.damage)::bigint AS "totalDamage",
        COUNT(*)::bigint AS attempts
      FROM "WeeklyTitanAttempt" a
      INNER JOIN "Brute" b ON b.id = a."bruteId"
      WHERE a."titanId" = ${titan.id}::uuid
        AND b."deletedAt" IS NULL
      GROUP BY a."bruteId", b.name, b.level
      ORDER BY "totalDamage" DESC
      LIMIT 15
    `
  ));

  const leaderboard: PantheonTitanLeaderboardEntry[] = rawTop.map((entry) => ({
    bruteId: entry.bruteId,
    name: entry.name,
    level: entry.level,
    totalDamage: Number(entry.totalDamage),
    attempts: Number(entry.attempts),
  }));

  let userTotalDamage = 0;
  let claimedMilestones: number[] = [];

  if (options.userId) {
    const dmgRows = await db.$queryRaw<Array<{ total: bigint }>>`
      SELECT COALESCE(SUM(a.damage), 0)::bigint AS total
      FROM "WeeklyTitanAttempt" a
      INNER JOIN "Brute" b ON b.id = a."bruteId"
      WHERE a."titanId" = ${titan.id}::uuid
        AND b."userId" = ${options.userId}::uuid
    `;

    userTotalDamage = Number(dmgRows[0]?.total ?? 0n);

    const claims = await db.weeklyTitanMilestoneClaim.findMany({
      where: {
        titanId: titan.id,
        userId: options.userId,
      },
      select: { milestone: true },
      orderBy: { milestone: 'asc' },
    });

    claimedMilestones = claims.map((c) => c.milestone);
  }

  let bruteAttemptsUsedToday = 0;

  if (options.bruteId) {
    const todayKey = getPantheonUtcDateKey(now);
    const dayStart = new Date(`${todayKey}T00:00:00.000Z`);
    const dayEnd = new Date(`${todayKey}T23:59:59.999Z`);

    bruteAttemptsUsedToday = await db.weeklyTitanAttempt.count({
      where: {
        titanId: titan.id,
        bruteId: options.bruteId,
        createdAt: {
          gte: dayStart,
          lte: dayEnd,
        },
      },
    });
  }

  return {
    titan: {
      id: titan.id,
      weekKey: titan.weekKey,
      name: titan.name,
      themeGod: titan.themeGod,
      maxHp: titan.maxHp.toString(),
      currentHp: titan.currentHp.toString(),
      hpPercent: computeHpPercent(titan.currentHp, titan.maxHp),
      defeated: titan.currentHp <= 0n,
      defeatedAt: titan.defeatedAt ? titan.defeatedAt.toISOString() : null,
    },
    leaderboard,
    userTotalDamage,
    claimedMilestones,
    milestones: PANTHEON_TITAN_MILESTONES,
    bruteAttemptsUsedToday,
    maxDailyAttempts: PANTHEON_TITAN_MAX_DAILY_ATTEMPTS,
    weekendEvent: resolvePantheonWeekendEvent(now, process.env.PANTHEON_FORCE_WEEKEND_EVENT),
  };
};

// Creates a PixiJS-compatible armored Titan brute fighter (type: 'brute', never unknown 'boss').
const createTitanCombatBrute = (
  titan: TitanRow,
  referenceLevel: number,
): CalculatedBrute => {
  const safeLevel = Math.max(10, Math.min(1000, Math.floor(referenceLevel)));
  const maxHp = Math.max(900, safeLevel * 12);
  const strength = Math.max(12, Math.round(safeLevel * 0.72));
  const agility = Math.max(8, Math.round(safeLevel * 0.55));
  const speed = Math.max(8, Math.round(safeLevel * 0.6));

  return {
    id: WEEKLY_TITAN_ID,
    name: titan.name,
    nameLower: titan.name.toLowerCase(),
    deletedAt: null,
    createdAt: new Date(0),
    willBeDeletedAt: null,
    deletionReason: null,
    destinyPath: [],
    previousDestinyPath: [],
    level: safeLevel,
    xp: 0,
    hpStat: maxHp,
    hpModifier: 1,
    hpValue: maxHp,
    strengthStat: strength,
    strengthModifier: 1,
    strengthValue: strength,
    agilityStat: agility,
    agilityModifier: 1,
    agilityValue: agility,
    speedStat: speed,
    speedModifier: 1,
    speedValue: speed,
    ranking: 0,
    gender: Gender.male,
    userId: null,
    body: TITAN_BODY_BY_GOD[titan.themeGod],
    colors: TITAN_COLORS_BY_GOD[titan.themeGod],
    weapons: {},
    weaponBelt: [],
    skills: {},
    pets: {},
    ascensions: 0,
    ascendedWeapons: [],
    ascendedSkills: [],
    ascendedPets: [],
    masterId: null,
    pupilsCount: 0,
    clanId: null,
    registeredForTournament: false,
    nextTournamentDate: null,
    currentTournamentDate: null,
    currentTournamentStepWatched: 0,
    globalTournamentWatchedDate: null,
    globalTournamentRoundWatched: null,
    eventTournamentWatchedDate: null,
    eventTournamentRoundWatched: null,
    lastFight: null,
    lastFightAt: null,
    fightsLeft: 0,
    victories: 0,
    losses: 0,
    rankedRating: 2400,
    rankedWins: 0,
    rankedLosses: 0,
    rankedPeakRating: 2400,
    equippedTitle: null,
    unlockedTitles: [],
    opponentsGeneratedAt: null,
    canRankUpSince: null,
    favorite: false,
    wantToJoinClanId: null,
    tournamentWins: 0,
    eventId: null,
    resets: 0,
    clanRoleId: null,
    activeGod: titan.themeGod,
    equippedAura: null,
    supremeSkill: null,
    isGodState: true,
    isFallenGod: false,
    fallenGodRitualWins: 0,
    lastActiveAt: new Date(0),
    heroAppearance: null,
  };
};

const serializeFighter = (fighter: DetailedFighter): Fighter => {
  const serialized: Fighter = {
    id: fighter.id,
    index: fighter.index,
    team: fighter.team,
    name: fighter.name,
    gender: fighter.gender,
    body: fighter.body,
    colors: fighter.colors,
    rank: fighter.rank,
    level: fighter.level,
    pupilsCount: fighter.pupilsCount,
    agility: fighter.agility,
    strength: fighter.strength,
    speed: fighter.speed,
    type: fighter.type,
    master: fighter.master,
    maxHp: fighter.maxHp,
    hp: fighter.hp,
    weapons: Object.values(fighter.weapons).reduce<Partial<Record<WeaponId, number>>>(
      (acc, weapon) => {
        acc[WeaponByName[weapon.name]] = weapon.tier;

        return acc;
      },
      {},
    ),
    skills: Object.values(fighter.skills).reduce<Partial<Record<SkillId, number>>>(
      (acc, skill) => {
        acc[SkillByName[skill.name]] = skill.tier;

        return acc;
      },
      {},
    ),
    shield: fighter.shield,
  };

  if (fighter.id === WEEKLY_TITAN_ID) {
    serialized.size = 1.48;
  } else if (fighter.size !== 1) {
    serialized.size = fighter.size;
  }

  const divine = serializeFighterDivineMeta(fighter);

  if (divine) {
    serialized.divine = divine;
  }

  return serialized;
};

const simulateTitanFight = ({
  brute,
  titanBrute,
  modifiers,
  pantheon,
}: {
  brute: CalculatedBrute;
  titanBrute: CalculatedBrute;
  modifiers: Modifiers;
  pantheon: PantheonFightOptions;
}) => {
  const background = weightedRandom(fightBackgrounds);

  const fightDataFighters = getFighters({
    team1: {
      brutes: [brute],
      backups: [],
      bosses: [],
    },
    team2: {
      brutes: [titanBrute],
      backups: [],
      bosses: [],
    },
    modifiers,
    pantheon,
  });

  const fightData: DetailedFight = {
    modifiers,
    fighters: fightDataFighters,
    initialFighters: JSON.parse(JSON.stringify(fightDataFighters)) as DetailedFighter[],
    steps: [],
    initiative: 0,
    winner: null,
    loser: null,
    overtime: false,
    rewind: createFightRewind(fightDataFighters),
    pantheon,
  };

  const achievementsStore = {
    [brute.id]: {
      userId: brute.userId,
      eventId: brute.eventId,
      achievements: {},
    },
    [titanBrute.id]: {
      userId: null,
      eventId: null,
      achievements: {},
    },
  };

  const stats: Stats = {
    [brute.id]: { userId: brute.userId },
    [titanBrute.id]: { userId: null },
  };

  for (const fighter of fightData.fighters) {
    fighterArrives(fightData, fighter);
  }

  orderFighters(fightData);

  const leftMain = fightData.fighters.find((f) => f.id === brute.id);
  const rightMain = fightData.fighters.find((f) => f.id === titanBrute.id);

  if (leftMain && rightMain) {
    applySpy(fightData, leftMain, rightMain);
    applySpy(fightData, rightMain, leftMain);
  }

  saboteur(fightData, achievementsStore);

  let turn = 0;

  while (!fightData.loser && turn < 200) {
    orderFighters(fightData);

    const firstFighter = fightData.fighters[0];

    if (!firstFighter) {
      break;
    }

    fightData.initiative = firstFighter.initiative;

    if (turn > 120) {
      fightData.overtime = true;
    }

    playFighterTurn(fightData, stats, achievementsStore);
    checkDeaths(fightData, stats);

    turn += 1;
  }

  const loser = fightData.fighters.find((f) => f.id === fightData.loser) ?? leftMain;
  const winner = loser && leftMain && loser.team === leftMain.team ? rightMain : leftMain;

  if (winner && loser) {
    fightData.winner = winner.id;
    fightData.loser = loser.id;
    fightData.steps.push({
      a: StepType.End,
      w: winner.index,
      l: loser.index,
    });
  }

  const serializedFighters = fightData.initialFighters.map(serializeFighter);

  const teamIndexes = new Set(
    serializedFighters
      .filter((fighter) => fighter.team === 'L')
      .map((fighter) => fighter.index),
  );

  const summary = summarizeTrainingFight(fightData.steps, teamIndexes);

  return {
    fight: {
      winnerId: winner?.id ?? null,
      loserId: loser?.id ?? null,
      winner: winner?.name ?? titanBrute.name,
      loser: loser?.name ?? brute.name,
      fighters: JSON.stringify(serializedFighters),
      steps: JSON.stringify(fightData.steps),
      background: background.name,
    },
    damageDealt: Math.max(1, summary.totalDamage),
  };
};

export const PantheonTitan = {
  get: (prisma: PrismaClient) => async (
    req: Request,
    res: Response<PantheonTitanStateResponse>,
  ) => {
    try {
      const user = await auth(prisma, req).catch(() => null);

      const bruteName = typeof req.query.bruteName === 'string'
        ? req.query.bruteName.trim()
        : '';

      let bruteId: string | null = null;

      if (user && bruteName) {
        const owned = await prisma.brute.findFirst({
          where: {
            nameLower: bruteName.toLowerCase(),
            deletedAt: null,
            userId: user.id,
          },
          select: { id: true },
        });

        bruteId = owned?.id ?? null;
      }

      const state = await buildTitanStateResponse(prisma, {
        userId: user?.id ?? null,
        bruteId,
      });

      res.status(200).send(state);
    } catch (error) {
      sendError(res, error);
    }
  },

  fight: (prisma: PrismaClient) => async (
    req: Request<{ name: string }>,
    res: Response<PantheonTitanFightResponse>,
  ) => {
    try {
      const user = await auth(prisma, req);
      const bruteName = req.params.name?.trim();

      if (!bruteName) {
        throw new InvalidAPIUseError(user, translate('invalidParameters', user));
      }

      const baseBrute = await prisma.brute.findFirst({
        where: {
          nameLower: bruteName.toLowerCase(),
          deletedAt: null,
          userId: user.id,
        },
        include: {
          brutePets: {
            select: {
              pet: true,
              level: true,
              xp: true,
              stars: true,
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
      });

      if (!baseBrute) {
        throw new NotFoundError(translate('bruteNotFound', user));
      }

      const modifiers = await ServerState.getModifiers(prisma);
      const brute = getCalculatedBrute(baseBrute, modifiers);
      const currentTitan = await ensureCurrentWeeklyTitan(prisma);

      if (currentTitan.currentHp <= 0n) {
        throw new LimitError('This week\'s Titan has already been defeated');
      }

      const titanBrute = createTitanCombatBrute(currentTitan, brute.level);

      const pantheonConfig: PantheonFightOptions = {
        enabled: true,
        mode: '1v1',
        beltByBruteId: baseBrute.weaponBelt.length > 0
          ? { [brute.id]: baseBrute.weaponBelt }
          : undefined,
        petLevelsByBruteId: {
          [brute.id]: toPetLevelsMap(baseBrute.brutePets),
        },
        petStarsByBruteId: {
          [brute.id]: toPetStarsMap(baseBrute.brutePets),
        },
        weaponItemsByBruteId: {
          [brute.id]: toWeaponItemsMap(baseBrute.weaponItems),
        },
        godsByBruteId: {
          [brute.id]: toCombatGodProfile(baseBrute),
          [titanBrute.id]: {
            activeGod: currentTitan.themeGod,
            godLevels: {},
            supremeSkill: null,
            isGodState: true,
            isFallenGod: false,
          },
        },
        titlesByBruteId: {
          [brute.id]: getValidatedEquippedTitle(baseBrute),
        },
      };

      const simulated = simulateTitanFight({
        brute,
        titanBrute,
        modifiers,
        pantheon: pantheonConfig,
      });

      const txResult = await prisma.$transaction(async (tx) => {
        const now = new Date();
        const cooldown = await claimBruteFightCooldown(tx, brute.id, now);

        const lockedTitanRows = await traced('pantheon.titan.lockRow', () => (
          tx.$queryRaw<TitanRow[]>`
            SELECT id, "weekKey", name, "themeGod", "maxHp", "currentHp", "defeatedAt"
            FROM "WeeklyTitan"
            WHERE id = ${currentTitan.id}::uuid
            FOR UPDATE
          `
        ));

        const lockedTitan = lockedTitanRows[0];

        if (!lockedTitan || lockedTitan.currentHp <= 0n) {
          throw new LimitError('This week\'s Titan has already been defeated');
        }

        const todayKey = getPantheonUtcDateKey(now);
        const dayStart = new Date(`${todayKey}T00:00:00.000Z`);
        const dayEnd = new Date(`${todayKey}T23:59:59.999Z`);

        const usedToday = await tx.weeklyTitanAttempt.count({
          where: {
            titanId: lockedTitan.id,
            bruteId: brute.id,
            createdAt: {
              gte: dayStart,
              lte: dayEnd,
            },
          },
        });

        if (usedToday >= PANTHEON_TITAN_MAX_DAILY_ATTEMPTS) {
          throw new LimitError('Maximum daily Titan attempts reached');
        }

        const damageBig = BigInt(simulated.damageDealt);

        const nextHp = lockedTitan.currentHp > damageBig
          ? lockedTitan.currentHp - damageBig
          : 0n;

        await tx.weeklyTitan.update({
          where: { id: lockedTitan.id },
          data: {
            currentHp: nextHp,
            ...(nextHp === 0n ? { defeatedAt: now } : {}),
          },
          select: { id: true },
        });

        const savedFight = await tx.fight.create({
          data: {
            brute1Id: brute.id,
            winnerId: simulated.fight.winnerId,
            loserId: simulated.fight.loserId,
            winner: simulated.fight.winner,
            loser: simulated.fight.loser,
            fighters: simulated.fight.fighters,
            steps: simulated.fight.steps,
            background: simulated.fight.background,
          },
          select: { id: true },
        });

        await tx.weeklyTitanAttempt.create({
          data: {
            titanId: lockedTitan.id,
            bruteId: brute.id,
            damage: simulated.damageDealt,
            fightId: savedFight.id,
            createdAt: now,
          },
          select: { id: true },
        });

        const titleSync = await syncBruteUnlockedTitles(tx, {
          id: brute.id,
          level: baseBrute.level,
          victories: baseBrute.victories,
          rankedPeakRating: baseBrute.rankedPeakRating,
          pets: baseBrute.pets,
          unlockedTitles: baseBrute.unlockedTitles,
          brutePets: baseBrute.brutePets,
          godProgress: baseBrute.godProgress,
        }, true);

        const titanState = await buildTitanStateResponse(tx, {
          userId: user.id,
          bruteId: brute.id,
          now,
        });

        return {
          fight: simulated.fight,
          damageDealt: simulated.damageDealt,
          newlyUnlockedTitles: titleSync.newlyUnlocked,
          titanState,
          nextFightAvailableAt: cooldown.nextFightAvailableAt
            ?? new Date(now.getTime() + PANTHEON_FIGHT_COOLDOWN_MS).toISOString(),
        };
      });

      res.status(200).send(txResult);
    } catch (error) {
      sendError(res, error);
    }
  },

  claimMilestone: (prisma: PrismaClient) => async (
    req: Request<never, unknown, { milestone?: unknown }>,
    res: Response<PantheonTitanClaimMilestoneResponse>,
  ) => {
    try {
      const user = await auth(prisma, req);
      const rawMilestone = req.body.milestone;

      if (typeof rawMilestone !== 'number' || !Number.isInteger(rawMilestone)) {
        throw new InvalidAPIUseError(user, translate('invalidParameters', user));
      }

      const milestoneDef = PANTHEON_TITAN_MILESTONES.find((m) => m.milestone === rawMilestone);

      if (!milestoneDef) {
        throw new InvalidAPIUseError(user, translate('invalidParameters', user));
      }

      const response = await prisma.$transaction(async (tx) => {
        const lockedUser = await lock.User(tx, user.id, ['gold', 'diamonds']);

        if (!lockedUser) {
          throw new NotFoundError('User account not found');
        }

        const titan = await ensureCurrentWeeklyTitan(tx);

        const dmgRows = await tx.$queryRaw<Array<{ total: bigint }>>`
          SELECT COALESCE(SUM(a.damage), 0)::bigint AS total
          FROM "WeeklyTitanAttempt" a
          INNER JOIN "Brute" b ON b.id = a."bruteId"
          WHERE a."titanId" = ${titan.id}::uuid
            AND b."userId" = ${lockedUser.id}::uuid
        `;

        const userTotalDamage = Number(dmgRows[0]?.total ?? 0n);

        if (userTotalDamage < milestoneDef.damageRequired) {
          throw new LimitError('Damage milestone not reached yet');
        }

        if (milestoneDef.requiresDefeat && titan.currentHp > 0n) {
          throw new LimitError('Titan has not been defeated yet');
        }

        const existingClaim = await tx.weeklyTitanMilestoneClaim.findUnique({
          where: {
            titanId_userId_milestone: {
              titanId: titan.id,
              userId: lockedUser.id,
              milestone: milestoneDef.milestone,
            },
          },
          select: { milestone: true },
        });

        if (existingClaim) {
          throw new LimitError('Titan milestone already claimed');
        }

        await tx.weeklyTitanMilestoneClaim.create({
          data: {
            titanId: titan.id,
            userId: lockedUser.id,
            milestone: milestoneDef.milestone,
          },
          select: { milestone: true },
        });

        let userGold = lockedUser.gold;
        let userDiamonds = lockedUser.diamonds;

        if (milestoneDef.rewardGold > 0) {
          const goldEntry = await recordCurrencyDelta(tx, {
            userId: lockedUser.id,
            currency: 'GOLD',
            delta: milestoneDef.rewardGold,
            reason: 'WEEKLY_TITAN_MILESTONE',
            metadata: {
              titanId: titan.id,
              weekKey: titan.weekKey,
              milestone: milestoneDef.milestone,
            },
          });

          userGold = goldEntry.gold;
          userDiamonds = goldEntry.diamonds;
        }

        if (milestoneDef.rewardDiamonds > 0) {
          const diamondEntry = await recordCurrencyDelta(tx, {
            userId: lockedUser.id,
            currency: 'DIAMONDS',
            delta: milestoneDef.rewardDiamonds,
            reason: 'WEEKLY_TITAN_MILESTONE',
            metadata: {
              titanId: titan.id,
              weekKey: titan.weekKey,
              milestone: milestoneDef.milestone,
            },
          });

          userGold = diamondEntry.gold;
          userDiamonds = diamondEntry.diamonds;
        }

        const claims = await tx.weeklyTitanMilestoneClaim.findMany({
          where: {
            titanId: titan.id,
            userId: lockedUser.id,
          },
          select: { milestone: true },
          orderBy: { milestone: 'asc' },
        });

        return {
          milestone: milestoneDef.milestone,
          rewardGold: milestoneDef.rewardGold,
          rewardDiamonds: milestoneDef.rewardDiamonds,
          userGold,
          userDiamonds,
          claimedMilestones: claims.map((c) => c.milestone),
        };
      });

      res.status(200).send(response);
    } catch (error) {
      sendError(res, error);
    }
  },
};
