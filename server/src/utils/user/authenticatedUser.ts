import { type AuthenticatedUser, keys } from '@labrute/core';
import type { Prisma } from '@labrute/prisma';

export const authenticatedUserSelect = {
  id: true,
  name: true,
  lang: true,
  admin: true,
  moderator: true,
  bruteLimit: true,
  gold: true,
  diamonds: true,
  loginStreak: true,
  lastStreakClaimDate: true,
  activeCellTheme: true,
  activePanelSkin: true,
  unlockedCellThemes: true,
  fightSpeed: true,
  backgroundMusic: true,
  dinorpgDone: true,
  displayVersusPage: true,
  alwaysDisplayScrubber: true,
  displayOpponentDetails: true,
  transferedBrutesCount: true,
  termsAccepted: true,
  brutes: {
    where: { deletedAt: null },
    orderBy: [{ favorite: 'desc' }, { createdAt: 'asc' }],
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
  },
  following: { select: { id: true } },
  notifications: { where: { read: false } },
} satisfies { [Field in keyof AuthenticatedUser]-?: NonNullable<Prisma.UserSelect[Field]> };

const authenticatedUserFields = keys<keyof AuthenticatedUser, unknown>(authenticatedUserSelect);

// OAuth also reads private account state for authentication. Serialize only the response fields.
export const toAuthenticatedUser = (user: AuthenticatedUser): AuthenticatedUser => {
  const entries = authenticatedUserFields.map((field) => [field, user[field]]);

  return Object.fromEntries(entries) as AuthenticatedUser;
};
