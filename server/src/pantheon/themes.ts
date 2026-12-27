import {
  ForbiddenError,
  getPantheonCellTheme,
  getPantheonPanelSkin,
  InvalidAPIUseError,
  isPantheonCellThemeId,
  isPantheonPanelSkinId,
  PANTHEON_FREE_CELL_THEMES,
  PantheonUpdatePanelSkinResponse,
  PantheonUpdateThemeResponse,
} from '@labrute/core';
import type { PrismaClient } from '@labrute/prisma';
import type { Request, Response } from 'express';
import { auth } from '../utils/auth.js';
import { lock } from '../utils/lock.js';
import { sendError } from '../utils/sendError.js';
import { traced } from '../utils/trace.js';
import { translate } from '../utils/translate.js';
import { recordCurrencyDelta } from './currencyLedger.js';

type ThemeRequestBody = {
  themeId?: unknown;
};

type PanelSkinRequestBody = {
  skinId?: unknown;
};

const getEffectiveUnlockedThemes = (stored: readonly string[]): string[] => {
  const merged = new Set<string>([
    ...PANTHEON_FREE_CELL_THEMES,
    ...stored,
  ]);

  return [...merged];
};

export const PantheonThemes = {
  setActive: (prisma: PrismaClient) => async (
    req: Request<never, unknown, ThemeRequestBody>,
    res: Response<PantheonUpdateThemeResponse>,
  ) => {
    try {
      const user = await auth(prisma, req);
      const { themeId } = req.body;

      if (!isPantheonCellThemeId(themeId)) {
        throw new InvalidAPIUseError(user, translate('invalidParameters', user));
      }

      const theme = getPantheonCellTheme(themeId);

      const response = await prisma.$transaction(async (tx) => {
        const lockedUser = await lock.User(tx, user.id, [
          'activeCellTheme',
          'unlockedCellThemes',
          'diamonds',
        ]);

        if (!lockedUser) {
          throw new InvalidAPIUseError(user, translate('invalidParameters', user));
        }

        const unlocked = getEffectiveUnlockedThemes(lockedUser.unlockedCellThemes);

        if (!theme.free && !unlocked.includes(theme.id)) {
          throw new ForbiddenError('Theme is locked');
        }

        await traced('pantheon.themes.setActive', () => tx.user.update({
          where: { id: lockedUser.id },
          data: { activeCellTheme: theme.id },
          select: { id: true },
        }));

        return {
          activeCellTheme: theme.id,
          unlockedCellThemes: unlocked,
          diamonds: lockedUser.diamonds,
        };
      });

      res.status(200).send(response);
    } catch (error) {
      sendError(res, error);
    }
  },

  unlock: (prisma: PrismaClient) => async (
    req: Request<never, unknown, ThemeRequestBody>,
    res: Response<PantheonUpdateThemeResponse>,
  ) => {
    try {
      const user = await auth(prisma, req);
      const { themeId } = req.body;

      if (!isPantheonCellThemeId(themeId)) {
        throw new InvalidAPIUseError(user, translate('invalidParameters', user));
      }

      const theme = getPantheonCellTheme(themeId);

      const response = await prisma.$transaction(async (tx) => {
        const lockedUser = await lock.User(tx, user.id, [
          'gold',
          'diamonds',
          'activeCellTheme',
          'unlockedCellThemes',
        ]);

        if (!lockedUser) {
          throw new InvalidAPIUseError(user, translate('invalidParameters', user));
        }

        const unlocked = getEffectiveUnlockedThemes(lockedUser.unlockedCellThemes);

        // Idempotent unlock: never double-charge an already-owned or free theme.
        if (theme.free || unlocked.includes(theme.id)) {
          await traced('pantheon.themes.activateOwned', () => tx.user.update({
            where: { id: lockedUser.id },
            data: { activeCellTheme: theme.id },
            select: { id: true },
          }));

          return {
            activeCellTheme: theme.id,
            unlockedCellThemes: unlocked,
            diamonds: lockedUser.diamonds,
          };
        }

        const ledgerResult = await recordCurrencyDelta(tx, {
          userId: lockedUser.id,
          currency: 'DIAMONDS',
          delta: -theme.priceDiamonds,
          reason: 'CELL_THEME_UNLOCK',
          metadata: { themeId: theme.id },
        });

        const nextUnlocked = [...unlocked, theme.id];

        await traced('pantheon.themes.unlockUpdate', () => tx.user.update({
          where: { id: lockedUser.id },
          data: {
            activeCellTheme: theme.id,
            unlockedCellThemes: nextUnlocked,
          },
          select: { id: true },
        }));

        return {
          activeCellTheme: theme.id,
          unlockedCellThemes: nextUnlocked,
          diamonds: ledgerResult.diamonds,
        };
      });

      res.status(200).send(response);
    } catch (error) {
      sendError(res, error);
    }
  },

  setPanelSkin: (prisma: PrismaClient) => async (
    req: Request<never, unknown, PanelSkinRequestBody>,
    res: Response<PantheonUpdatePanelSkinResponse>,
  ) => {
    try {
      const user = await auth(prisma, req);
      const { skinId } = req.body;

      if (!isPantheonPanelSkinId(skinId)) {
        throw new InvalidAPIUseError(user, translate('invalidParameters', user));
      }

      const skin = getPantheonPanelSkin(skinId);

      const response = await prisma.$transaction(async (tx) => {
        const lockedUser = await lock.User(tx, user.id, ['activePanelSkin']);

        if (!lockedUser) {
          throw new InvalidAPIUseError(user, translate('invalidParameters', user));
        }

        await traced('pantheon.themes.setPanelSkin', () => tx.user.update({
          where: { id: lockedUser.id },
          data: { activePanelSkin: skin.id },
          select: { id: true },
        }));

        return {
          activePanelSkin: skin.id,
        };
      });

      res.status(200).send(response);
    } catch (error) {
      sendError(res, error);
    }
  },
};
