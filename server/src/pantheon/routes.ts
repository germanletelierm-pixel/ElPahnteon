import {
  BrutePetProgress,
  canBruteEquipRarity,
  clampPetLevel,
  getCalculatedBrute,
  getPantheonRankedDivision,
  getPantheonWeaponRarityId,
  InvalidAPIUseError,
  NotFoundError,
  PANTHEON_FIGHT_COOLDOWN_MS,
  PantheonColosseumSummaryResponse,
  PantheonUpdateWeaponBeltResponse,
  PantheonWorkJobKey,
  weapons,
  pets,
} from '@labrute/core';
import {
  PetName, PrismaClient, WeaponName,
} from '@labrute/prisma';
import type { Request, Response } from 'express';
import { auth } from '../utils/auth.js';
import { lock } from '../utils/lock.js';
import type { routesWithRequestLocks } from '../utils/middlewares/locks.js';
import { sendError } from '../utils/sendError.js';
import { ServerState } from '../utils/ServerState.js';
import { traced } from '../utils/trace.js';
import { translate } from '../utils/translate.js';
import { PantheonAppearance } from './appearance.js';
import { PantheonAuth } from './auth.js';
import { PantheonEquipment } from './equipment.js';
import { pantheonArenaCooldown } from './fightCooldown.js';
import { PantheonForging, toWeaponItemsMap } from './forging.js';
import { PantheonGods, toCombatGodProfile } from './gods.js';
import { PantheonPets } from './pets.js';
import { PantheonSkills } from './skills.js';
import { toPetStarsMap } from './petReform.js';
import { PantheonLevelUp } from './levelUp.js';
import {
  ensureUserDailyMissions,
  getStreakClaimStatus,
  incrementUserDailyMissionProgress,
  PantheonMissions,
} from './missions.js';
import { PantheonRanked } from './ranked.js';
import { PantheonThemes } from './themes.js';
import { buildTitanStateResponse, PantheonTitan } from './titan.js';
import { PantheonWork } from './work.js';
import { getValidatedEquippedTitle } from './titleCombat.js';
import { simulateTrainingDummyFight, TrainingDummyResult } from './trainingDummy.js';
import { normalizeWeaponBelt } from './weaponBelt.js';

type TrainingDummyRequestBody = {
  bruteName?: unknown;
  weaponBelt?: unknown;
  beltWeapons?: unknown;
  petLevels?: unknown;
};

type WeaponBeltRequestBody = {
  weaponBelt?: unknown;
  weapons?: unknown;
};

const validWeaponNames = new Set<string>(Object.keys(weapons));
const validPetNames = new Set<string>(Object.keys(pets));

const toPetLevelsMap = (
  rows: readonly BrutePetProgress[] | undefined,
): Partial<Record<PetName, number>> | undefined => {
  if (!rows || rows.length === 0) {
    return undefined;
  }

  const levels: Partial<Record<PetName, number>> = {};

  for (const row of rows) {
    levels[row.pet] = clampPetLevel(row.level);
  }

  return levels;
};

const sanitizeBeltWeapons = (value: unknown): WeaponName[] | undefined => {
  if (!Array.isArray(value)) {
    return undefined;
  }

  return value.filter(
    (entry): entry is WeaponName => typeof entry === 'string' && validWeaponNames.has(entry),
  );
};

const parseStrictWeaponBelt = (value: unknown): WeaponName[] | null => {
  if (!Array.isArray(value)) {
    return null;
  }

  const parsed: WeaponName[] = [];

  for (const entry of value) {
    if (typeof entry !== 'string' || !validWeaponNames.has(entry)) {
      return null;
    }

    parsed.push(entry as WeaponName);
  }

  return parsed;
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
  app: Pick<ReturnType<typeof routesWithRequestLocks>, 'get' | 'post' | 'put'>,
  prisma: PrismaClient,
): void => {
  // Native authentication (scrypt + existing __Host-labrute-session cookie).
  app.post('/api/pantheon/auth/register', PantheonAuth.register(prisma));
  app.post('/api/pantheon/auth/login', PantheonAuth.login(prisma));
  app.post('/api/pantheon/auth/logout', PantheonAuth.logout(prisma));

  // Pantheon modular hero appearance & helmet visibility toggle.
  app.put('/api/pantheon/brute/:name/appearance', PantheonAppearance.update(prisma));

  // Level-up 2.0 (3 persistent choices, no repeated weapons, gold/diamond rerolls).
  app.get('/api/pantheon/brute/:name/level-up', PantheonLevelUp.getOffer(prisma));
  app.post('/api/pantheon/brute/:name/level-up/reroll', PantheonLevelUp.reroll(prisma));
  app.post('/api/pantheon/brute/:name/level-up/choose', PantheonLevelUp.choose(prisma));

  // Pantheon 7 Gods progression & Level 1000 God State.
  app.get('/api/pantheon/brute/:name/gods', PantheonGods.get(prisma));
  app.post('/api/pantheon/brute/:name/gods/select', PantheonGods.select(prisma));
  app.post('/api/pantheon/brute/:name/gods/upgrade', PantheonGods.upgrade(prisma));
  app.post('/api/pantheon/brute/:name/gods/supreme', PantheonGods.chooseSupreme(prisma));
  app.post('/api/pantheon/brute/:name/gods/reset', PantheonGods.reset(prisma));
  app.put('/api/pantheon/brute/:name/aura', PantheonGods.setAura(prisma));

  // Weapons rarity & +1..+10 Forging anvil.
  app.get('/api/pantheon/brute/:name/weapons/forge', PantheonForging.list(prisma));
  app.post('/api/pantheon/brute/:name/weapons/:weapon/forge', PantheonForging.forge(prisma));

  // Equipment slots (armor, amulet, ring) & crafting materials foundation.
  app.get('/api/pantheon/brute/:name/equipment', PantheonEquipment.get(prisma));
  app.put('/api/pantheon/brute/:name/equipment/:slot', PantheonEquipment.equipSlot(prisma));

  // Direct pet star ascension (1★ -> 20★) using Gold.
  app.post('/api/pantheon/brute/:name/pets/:pet/ascend', PantheonPets.ascend(prisma));

  // Direct skill level upgrade (Lv 1 -> 3) & reset (Lv 2/3 -> Lv 1) using Gold.
  app.post('/api/pantheon/brute/:name/skills/:skill/upgrade', PantheonSkills.upgrade(prisma));
  app.post('/api/pantheon/brute/:name/skills/reset', PantheonSkills.reset(prisma));

  // Interchangeable Cell backdrop themes (free & Diamond unlocks) and UI panel skins.
  app.put('/api/pantheon/user/theme', PantheonThemes.setActive(prisma));
  app.post('/api/pantheon/user/theme/unlock', PantheonThemes.unlock(prisma));
  app.put('/api/pantheon/user/panel-skin', PantheonThemes.setPanelSkin(prisma));

  // Ranked 1v1 matchmaking, leaderboard, and stat-boosting Titles.
  app.get('/api/pantheon/ranked/leaderboard', PantheonRanked.leaderboard(prisma));
  app.get('/api/pantheon/brute/:name/ranked/opponents', PantheonRanked.opponents(prisma));
  app.post('/api/pantheon/brute/:name/ranked/fight', PantheonRanked.fight(prisma));
  app.put('/api/pantheon/brute/:name/title', PantheonRanked.setTitle(prisma));

  // Daily missions & 7-day login streak (atomic claims).
  app.get('/api/pantheon/missions', PantheonMissions.get(prisma));
  app.post('/api/pantheon/missions/:id/claim', PantheonMissions.claimMission(prisma));
  app.post('/api/pantheon/streak/claim', PantheonMissions.claimStreak(prisma));

  // Weekly community Titan boss & milestone claims.
  app.get('/api/pantheon/titan', PantheonTitan.get(prisma));
  app.post('/api/pantheon/brute/:name/titan/fight', PantheonTitan.fight(prisma));
  app.post('/api/pantheon/titan/claim-milestone', PantheonTitan.claimMilestone(prisma));

  // Gladiatus-style AFK work shifts (1h / 4h / 8h).
  app.get('/api/pantheon/brute/:name/work', PantheonWork.get(prisma));
  app.post('/api/pantheon/brute/:name/work/start', PantheonWork.start(prisma));
  app.post('/api/pantheon/brute/:name/work/claim', PantheonWork.claim(prisma));
  app.post('/api/pantheon/brute/:name/work/cancel', PantheonWork.cancel(prisma));

  // Public + owner-enriched summary powering the Cell right-column activities panel.
  app.get(
    '/api/pantheon/brute/:name/colosseum-summary',
    async (
      req: Request<{ name: string }>,
      res: Response<PantheonColosseumSummaryResponse>,
    ) => {
      try {
        const bruteName = req.params.name?.trim();

        if (!bruteName) {
          throw new NotFoundError('Brute not found');
        }

        const user = await auth(prisma, req).catch(() => null);

        const brute = await prisma.brute.findFirst({
          where: {
            nameLower: bruteName.toLowerCase(),
            deletedAt: null,
          },
          select: {
            id: true,
            userId: true,
            rankedRating: true,
            rankedWins: true,
            rankedLosses: true,
            equippedTitle: true,
          },
        });

        if (!brute) {
          throw new NotFoundError('Brute not found');
        }

        const now = new Date();
        const isOwner = Boolean(user && brute.userId === user.id);

        const titanState = await buildTitanStateResponse(prisma, {
          userId: isOwner && user ? user.id : null,
          bruteId: isOwner ? brute.id : null,
          now,
        });

        let ownerActivities: PantheonColosseumSummaryResponse['ownerActivities'] = null;

        if (isOwner && user) {
          const [missions, account, activeWork] = await Promise.all([
            ensureUserDailyMissions(prisma, user.id),
            prisma.user.findUnique({
              where: { id: user.id },
              select: {
                loginStreak: true,
                lastStreakClaimDate: true,
              },
            }),
            prisma.bruteWorkSession.findFirst({
              where: {
                bruteId: brute.id,
                claimedAt: null,
              },
              orderBy: { createdAt: 'desc' },
            }),
          ]);

          const streakStatus = getStreakClaimStatus(
            account?.loginStreak ?? 0,
            account?.lastStreakClaimDate ?? null,
            now,
          );

          const hasClaimableTitanMilestone = titanState.milestones.some((m) => (
            !titanState.claimedMilestones.includes(m.milestone)
            && titanState.userTotalDamage >= m.damageRequired
            && (!m.requiresDefeat || titanState.titan.defeated)
          ));

          ownerActivities = {
            missionsCompleted: missions.filter((m) => m.progress >= m.target).length,
            missionsTotal: missions.length || 3,
            hasClaimableMission: missions.some(
              (m) => m.progress >= m.target && m.claimedAt === null,
            ),
            canClaimStreak: streakStatus.canClaimStreakToday,
            loginStreak: account?.loginStreak ?? 0,
            hasClaimableTitanMilestone,
            titanAttemptsLeft: Math.max(
              0,
              titanState.maxDailyAttempts - titanState.bruteAttemptsUsedToday,
            ),
            activeWork: activeWork
              ? {
                jobKey: activeWork.jobKey as PantheonWorkJobKey,
                endsAtIso: activeWork.endsAt.toISOString(),
                rewardGold: activeWork.rewardGold,
                readyToClaim: now.getTime() >= activeWork.endsAt.getTime(),
              }
              : null,
          };
        }

        res.status(200).send({
          ranked: {
            rating: brute.rankedRating,
            division: getPantheonRankedDivision(brute.rankedRating).id,
            wins: brute.rankedWins,
            losses: brute.rankedLosses,
            equippedTitle: brute.equippedTitle,
          },
          titan: {
            name: titanState.titan.name,
            weekKey: titanState.titan.weekKey,
            themeGod: titanState.titan.themeGod,
            currentHp: titanState.titan.currentHp,
            maxHp: titanState.titan.maxHp,
            hpPercent: titanState.titan.hpPercent,
            defeated: titanState.titan.defeated,
          },
          weekendEvent: titanState.weekendEvent,
          ownerActivities,
        });
      } catch (error) {
        sendError(res, error);
      }
    },
  );

  // Persists the owner's tactical weapon belt (strict order, max 12 owned weapons).
  app.put(
    '/api/pantheon/brute/:name/weapon-belt',
    async (
      req: Request<{ name: string }, unknown, WeaponBeltRequestBody>,
      res: Response<PantheonUpdateWeaponBeltResponse>,
    ) => {
      try {
        const user = await auth(prisma, req);
        const bruteName = req.params.name?.trim();

        if (!bruteName) {
          throw new InvalidAPIUseError(user, translate('invalidParameters', user));
        }

        const rawBelt = req.body.weaponBelt !== undefined
          ? req.body.weaponBelt
          : req.body.weapons;

        const parsedBelt = parseStrictWeaponBelt(rawBelt);

        if (parsedBelt === null) {
          throw new InvalidAPIUseError(user, translate('invalidParameters', user));
        }

        const savedBelt = await prisma.$transaction(async (tx) => {
          const lockedBrute = await lock.OwnedBrute(
            tx,
            user.id,
            bruteName,
            ['weapons', 'weaponBelt', 'level', 'isGodState', 'isFallenGod'],
          );

          if (!lockedBrute) {
            throw new NotFoundError(translate('bruteNotFound', user));
          }

          // Allow explicitly saving an empty array to reset back to default weapon order.
          const normalizedBelt = parsedBelt.length === 0
            ? []
            : normalizeWeaponBelt(lockedBrute.weapons, parsedBelt);

          if (normalizedBelt.length > 0) {
            const itemRows = await tx.bruteWeaponItem.findMany({
              where: {
                bruteId: lockedBrute.id,
                weapon: { in: normalizedBelt },
              },
              select: {
                weapon: true,
                rarity: true,
              },
            });

            const rarityByWeapon = new Map(itemRows.map((row) => [row.weapon, row.rarity]));

            for (const weaponName of normalizedBelt) {
              const effectiveRarity = rarityByWeapon.get(weaponName)
                ?? getPantheonWeaponRarityId(weaponName);

              const check = canBruteEquipRarity(effectiveRarity, lockedBrute);

              if (!check.allowed) {
                throw new InvalidAPIUseError(
                  user,
                  check.requiresGodState
                    ? `Weapon ${weaponName} requires active God State`
                    : `Weapon ${weaponName} requires level ${check.requiredLevel}`,
                );
              }
            }
          }

          await traced('pantheon.weaponBelt.update', () => tx.brute.update({
            where: { id: lockedBrute.id },
            data: {
              weaponBelt: normalizedBelt,
              lastActiveAt: new Date(),
            },
            select: { id: true },
          }));

          return normalizedBelt;
        });

        res.status(200).send({ weaponBelt: savedBelt });
      } catch (error) {
        sendError(res, error);
      }
    },
  );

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
          bruteName, weaponBelt, beltWeapons, petLevels,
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
            include: {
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
          }),
        );

        if (!baseBrute) {
          throw new NotFoundError(translate('bruteNotFound', user));
        }

        const nowMs = Date.now();

        pantheonArenaCooldown.assertAndTouch(baseBrute.id, user, nowMs);

        const modifiers = await ServerState.getModifiers(prisma);
        const brute = getCalculatedBrute(baseBrute, modifiers);

        const requestedBelt = weaponBelt !== undefined ? weaponBelt : beltWeapons;
        const sanitizedBelt = sanitizeBeltWeapons(requestedBelt);

        let effectiveBelt = sanitizedBelt;

        if (effectiveBelt === undefined && baseBrute.weaponBelt.length > 0) {
          effectiveBelt = baseBrute.weaponBelt;
        }

        const sanitizedPets = sanitizePetLevels(petLevels)
          ?? toPetLevelsMap(baseBrute.brutePets);

        const result = simulateTrainingDummyFight({
          brute,
          modifiers,
          pantheon: {
            enabled: true,
            mode: '1v1',
            trainingDummy: true,
            beltByBruteId: effectiveBelt ? {
              [brute.id]: effectiveBelt,
            } : undefined,
            petLevelsByBruteId: sanitizedPets ? {
              [brute.id]: sanitizedPets,
            } : undefined,
            petStarsByBruteId: {
              [brute.id]: toPetStarsMap(baseBrute.brutePets),
            },
            weaponItemsByBruteId: {
              [brute.id]: toWeaponItemsMap(baseBrute.weaponItems),
            },
            godsByBruteId: {
              [brute.id]: toCombatGodProfile(baseBrute),
            },
            titlesByBruteId: {
              [brute.id]: getValidatedEquippedTitle(baseBrute),
            },
          },
        });

        await incrementUserDailyMissionProgress(
          prisma,
          user.id,
          ['training_dummy_1'],
          1,
          new Date(nowMs),
        );

        res.send({
          ...result,
          nextFightAvailableAt: new Date(nowMs + PANTHEON_FIGHT_COOLDOWN_MS).toISOString(),
        });
      } catch (error) {
        sendError(res, error);
      }
    },
  );
};
