import {
  ARENA_OPPONENTS_COUNT, ARENA_OPPONENTS_MAX_GAP, BrutesGetOpponentsResponse,
} from '@labrute/core';
import {
  Brute, Prisma,
} from '@labrute/prisma';
import { randomUUID } from 'node:crypto';
import { traced } from '../trace.js';

const sampleLevels = (
  levels: Prisma.Sql,
  excludedNames: [string, ...string[]],
  count: Prisma.Sql,
  limit = count,
) => {
  const pivot = randomUUID();

  // Each level has its own ordered index range. Merge the capped results in UUID
  // order so both lower levels can contribute to the same pool.
  return Prisma.sql`
    SELECT candidate.id
    FROM (${levels}) AS levels
    CROSS JOIN LATERAL (
      (
        SELECT id, false AS wrapped
        FROM "Brute"
        WHERE "deletedAt" IS NULL
          AND level = levels.level
          AND name NOT IN (${Prisma.join(excludedNames)})
          AND id >= ${pivot}::uuid
        ORDER BY id
        LIMIT ${count}
      )
      UNION ALL
      (
        SELECT id, true AS wrapped
        FROM "Brute"
        WHERE "deletedAt" IS NULL
          AND level = levels.level
          AND name NOT IN (${Prisma.join(excludedNames)})
          AND id < ${pivot}::uuid
        ORDER BY id
        LIMIT ${count}
      )
    ) AS candidate
    ORDER BY candidate.wrapped, candidate.id
    LIMIT ${limit}
  `;
};

const sampleOpponentIds = (
  level: number,
  fallbackLevel: number,
  excludedNames: [string, ...string[]],
  count: number,
) => {
  // Expose the server's slot cap and the number of fallback levels to the
  // planner so a generic prepared plan can still cost the final lookup.
  const maxSlots = Prisma.raw(String(count));
  const sameLevel = sampleLevels(Prisma.sql`SELECT ${level}::integer AS level`, excludedNames, maxSlots);

  const fallbackLevels = Array.from({ length: ARENA_OPPONENTS_MAX_GAP }, (_, offset) => (
    Prisma.sql`(${fallbackLevel - offset - 1}::integer)`
  ));

  const lowerLevels = Prisma.sql`
    SELECT level
    FROM (VALUES ${Prisma.join(fallbackLevels)}) AS lower_levels(level)
    WHERE level <> ${level}
  `;

  const remaining = Prisma.sql`(${maxSlots} - (SELECT count(*) FROM same_level))`;

  // A zero limit skips the fallback entirely. Keeping both pools in one
  // statement prevents a concurrent level change from returning a brute twice.
  if (level >= 50) {
    // High-level brutes (Lv 50..1000) broaden by nearest level proximity to always fill 6 slots.
    return Prisma.sql`
      WITH same_level AS (${sameLevel}),
      lower_band AS (${sampleLevels(lowerLevels, excludedNames, maxSlots, remaining)}),
      primary_pool AS (
        SELECT id FROM same_level
        UNION ALL
        SELECT id FROM lower_band
      ),
      proximity_pool AS (
        SELECT b.id
        FROM "Brute" AS b
        WHERE b."deletedAt" IS NULL
          AND b.name NOT IN (${Prisma.join(excludedNames)})
          AND b.id NOT IN (SELECT id FROM primary_pool)
        ORDER BY ABS(b.level - ${level}) ASC, b.id ASC
        LIMIT (${maxSlots} - (SELECT count(*) FROM primary_pool))
      )
      SELECT id FROM primary_pool
      UNION ALL
      SELECT id FROM proximity_pool
      LIMIT ${maxSlots}
    `;
  }

  return Prisma.sql`
    WITH same_level AS (${sameLevel})
    SELECT id FROM same_level
    UNION ALL
    (${sampleLevels(lowerLevels, excludedNames, maxSlots, remaining)})
    LIMIT ${maxSlots}
  `;
};

export const getOpponents = async (
  prisma: Prisma.TransactionClient,
  brute: Pick<Brute, 'name' | 'level'>,
): Promise<BrutesGetOpponentsResponse> => {
  const ids = sampleOpponentIds(brute.level, brute.level, [brute.name], ARENA_OPPONENTS_COUNT);

  const opponents = await traced('getOpponents.sample', () => prisma.$queryRaw<BrutesGetOpponentsResponse>`
    SELECT
      b.id,
      b.xp,
      b.name,
      b.ranking,
      b.gender::text AS gender,
      b.level,
      b."pupilsCount",
      b."hpStat",
      b."hpModifier",
      b."hpValue",
      b."strengthStat",
      b."strengthModifier",
      b."strengthValue",
      b."speedStat",
      b."speedModifier",
      b."speedValue",
      b."agilityStat",
      b."agilityModifier",
      b."agilityValue",
      b."deletedAt",
      b.body,
      b.colors,
      b."heroAppearance",
      (
        SELECT COALESCE(
          json_agg(
            json_build_object(
              'slot', ei.slot::text,
              'templateKey', ei."templateKey",
              'rarity', ei.rarity::text,
              'forgeLevel', ei."forgeLevel",
              'equipped', ei.equipped
            )
          ),
          '[]'::json
        )
        FROM "BruteEquipmentItem" AS ei
        WHERE ei."bruteId" = b.id
          AND ei.equipped = true
      ) AS "equipmentItems",
      b.skills::text[] AS skills,
      b.weapons::text[] AS weapons,
      b.pets::text[] AS pets,
      b."eventId",
      b."rankedRating",
      b."activeGod"::text AS "activeGod",
      b."equippedAura"::text AS "equippedAura",
      b."equippedTitle",
      b."isGodState",
      b."isFallenGod",
      b."supremeSkill"
    FROM (${ids}) AS opponent_ids
    JOIN "Brute" AS b USING (id)
  `);

  return opponents.sort((a, b) => a.name.localeCompare(b.name));
};

export const getReplacementOpponentId = async (
  prisma: Prisma.TransactionClient,
  currentBrute: Pick<Brute, 'name' | 'level'> & { opponents: Pick<Brute, 'name'>[] },
  fallbackLevel: number,
) => {
  const ids = sampleOpponentIds(
    currentBrute.level,
    fallbackLevel,
    [currentBrute.name, ...currentBrute.opponents.map((opponent) => opponent.name)],
    1,
  );

  const [opponent] = await traced('resetBrute.sampleReplacementOpponent', () => prisma.$queryRaw<{ id: string }[]>(ids));

  return opponent?.id;
};
