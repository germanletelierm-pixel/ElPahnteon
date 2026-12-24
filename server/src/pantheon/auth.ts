import { randomUUID } from 'node:crypto';
import {
  checkPredictableHeaders,
  ExpectedError,
  ForbiddenError,
  isValidPantheonEmail,
  isValidPantheonUsername,
  LANGUAGE_HEADER,
  normalizePantheonEmail,
  normalizePantheonUsername,
  PANTHEON_MAX_PASSWORD_LENGTH,
  PANTHEON_MIN_PASSWORD_LENGTH,
  PantheonAuthLogoutResponse,
  UsersAuthenticateResponse,
  Version,
} from '@labrute/core';
import {
  InventoryItemType, Lang, Prisma, PrismaClient, UserLogType,
} from '@labrute/prisma';
import type { Request, Response } from 'express';
import { LOGGER } from '../context.js';
import { recordAccountObservation } from '../utils/accountObservations.js';
import { getBrowserId } from '../utils/browserId.js';
import { getClientIp } from '../utils/clientIp.js';
import { createUserLog } from '../utils/createUserLog.js';
import { registerFingerprintIdentity, verifyFingerprintEvent } from '../utils/fingerprintEvent.js';
import { getIdentifierRestrictions } from '../utils/identifierSanctions.js';
import {
  isAppealReferenceCollision, retryAppealReferenceCollision,
} from '../utils/retryAppealReferenceCollision.js';
import { sendError } from '../utils/sendError.js';
import { ServerState } from '../utils/ServerState.js';
import { issueSession, revokeSession } from '../utils/session.js';
import { traced } from '../utils/trace.js';
import { translate } from '../utils/translate.js';
import { authenticatedUserSelect, toAuthenticatedUser } from '../utils/user/authenticatedUser.js';
import { bannedAccountMessage } from '../utils/user/bannedAccountMessage.js';

import { hashPassword, verifyPassword } from './password.js';

export { hashPassword, verifyPassword };

const authUserSelect = {
  ...authenticatedUserSelect,
  fingerprints: true,
  bannedAt: true,
  banReason: true,
  banAppealCode: true,
  appealReference: true,
  passwordHash: true,
} satisfies Prisma.UserSelect;

type AuthRequestBody = {
  username?: unknown;
  email?: unknown;
  identifier?: unknown;
  password?: unknown;
  eventId?: unknown;
};

const verifyClientSecurityContext = async (
  prisma: PrismaClient,
  req: Request<never, unknown, AuthRequestBody>,
) => {
  const { fingerprint } = verifyFingerprintEvent(req.body?.eventId, req);
  const browserId = getBrowserId(req);

  if (!browserId) {
    throw new ForbiddenError('Missing or invalid browser ID. Reload the page.');
  }

  try {
    checkPredictableHeaders(req.headers);
  } catch {
    throw new ForbiddenError('Invalid predictable headers');
  }

  const ip = getClientIp(req);

  if (ip) {
    const bannedIp = await ServerState.isIpBanned(prisma, ip);

    if (bannedIp) {
      throw new ForbiddenError(translate('ipBanned', null));
    }
  }

  return {
    browserId,
    fingerprint,
  };
};

const assertIdentifierAllowed = async (
  prisma: PrismaClient,
  userId: string,
  browserId: string,
  fingerprint: string,
) => {
  const restrictions = await traced(
    'pantheon.auth.getIdentifierRestrictions',
    () => getIdentifierRestrictions(prisma, userId, browserId, fingerprint),
  );

  if (restrictions.browserRestricted) {
    throw new ForbiddenError(translate('banned', null));
  }

  if (restrictions.fingerprintRestricted) {
    throw new ForbiddenError(translate('fingerprintBanned', null));
  }
};

const getUniqueViolationTarget = (error: Prisma.PrismaClientKnownRequestError): string => {
  const target = error.meta?.target;

  if (Array.isArray(target)) {
    return target.join(',');
  }

  return typeof target === 'string' ? target : '';
};

const validatePasswordForRegister = (password: unknown): string => {
  if (typeof password !== 'string') {
    throw new ExpectedError('Invalid password');
  }

  if (password.length < PANTHEON_MIN_PASSWORD_LENGTH) {
    throw new ExpectedError(
      `Password must be at least ${PANTHEON_MIN_PASSWORD_LENGTH} characters long`,
    );
  }

  if (password.length > PANTHEON_MAX_PASSWORD_LENGTH) {
    throw new ExpectedError('Password is too long');
  }

  return password;
};

export const PantheonAuth = {
  register: (prisma: PrismaClient) => async (
    req: Request<never, unknown, AuthRequestBody>,
    res: Response<UsersAuthenticateResponse>,
  ) => {
    try {
      const { browserId, fingerprint } = await verifyClientSecurityContext(prisma, req);

      const rawUsername = typeof req.body?.username === 'string'
        ? normalizePantheonUsername(req.body.username)
        : '';

      if (!isValidPantheonUsername(rawUsername)) {
        throw new ExpectedError(
          'Username must be 3-24 characters (letters, numbers, _ or -)',
        );
      }

      const rawEmail = typeof req.body?.email === 'string'
        ? normalizePantheonEmail(req.body.email)
        : '';

      let normalizedEmail: string | null = null;

      if (rawEmail.length > 0) {
        if (!isValidPantheonEmail(rawEmail)) {
          throw new ExpectedError('Invalid email address');
        }

        normalizedEmail = rawEmail;
      }

      const password = validatePasswordForRegister(req.body?.password);
      const normalizedUsername = rawUsername.toLowerCase();
      const newUserId = randomUUID();

      await assertIdentifierAllowed(prisma, newUserId, browserId, fingerprint);

      const existing = await traced('pantheon.auth.findExisting', () => prisma.user.findFirst({
        where: {
          OR: [
            {
              username: {
                equals: normalizedUsername,
                mode: 'insensitive',
              },
            },
            ...(normalizedEmail
              ? [{
                email: {
                  equals: normalizedEmail,
                  mode: 'insensitive' as const,
                },
              }]
              : []),
          ],
        },
        select: {
          username: true,
          email: true,
        },
      }));

      if (existing?.username?.toLowerCase() === normalizedUsername) {
        throw new ExpectedError('Username already taken');
      }

      if (normalizedEmail && existing?.email?.toLowerCase() === normalizedEmail) {
        throw new ExpectedError('Email already registered');
      }

      const passwordHash = await hashPassword(password);

      const rawLangHeader = req.headers[LANGUAGE_HEADER];

      const requestedLang = typeof rawLangHeader === 'string' && rawLangHeader in Lang
        ? rawLangHeader as Lang
        : Lang.es;

      let user;

      try {
        user = await retryAppealReferenceCollision(() => traced(
          'pantheon.auth.createUser',
          () => prisma.user.create({
            data: {
              id: newUserId,
              name: rawUsername,
              username: normalizedUsername,
              email: normalizedEmail,
              passwordHash,
              lang: requestedLang,
              termsAccepted: true,
              fingerprints: [fingerprint],
              // 5 free favorite fights matching legacy account creation.
              inventory: {
                create: {
                  type: InventoryItemType.favoriteFight,
                  count: 5,
                },
              },
            },
            select: authUserSelect,
          }),
        ));

        const account = JSON.stringify({
          id: user.id,
          name: user.name,
        }).replace(/`/g, '\\u0060');

        LOGGER.info(`Pantheon native user account created ${account}`);
      } catch (createError) {
        if (
          createError instanceof Prisma.PrismaClientKnownRequestError
          && createError.code === 'P2002'
          && !isAppealReferenceCollision(createError)
        ) {
          const target = getUniqueViolationTarget(createError);

          if (target.includes('email')) {
            throw new ExpectedError('Email already registered');
          }

          throw new ExpectedError('Username already taken');
        }

        throw createError;
      }

      await recordAccountObservation(prisma, user.id, req);

      const modifiers = await ServerState.getModifiers(prisma);
      const currentEvent = await ServerState.getCurrentEvent(prisma);

      await issueSession(prisma, req, res, user.id, browserId);

      createUserLog(prisma, {
        type: UserLogType.CONNECT,
        userId: user.id,
      });

      res.status(201).send({
        user: toAuthenticatedUser(user),
        modifiers,
        currentEvent,
        version: Version,
      });
    } catch (error: unknown) {
      sendError(res, error);
    }
  },

  login: (prisma: PrismaClient) => async (
    req: Request<never, unknown, AuthRequestBody>,
    res: Response<UsersAuthenticateResponse>,
  ) => {
    try {
      const { browserId, fingerprint } = await verifyClientSecurityContext(prisma, req);

      const rawIdentifier = typeof req.body?.identifier === 'string'
        ? req.body.identifier.trim()
        : '';

      const password = typeof req.body?.password === 'string'
        ? req.body.password
        : '';

      if (
        rawIdentifier.length === 0
        || rawIdentifier.length > 255
        || password.length === 0
        || password.length > PANTHEON_MAX_PASSWORD_LENGTH
      ) {
        throw new ExpectedError('Invalid credentials');
      }

      const normalizedIdentifier = rawIdentifier.toLowerCase();

      let user = await traced('pantheon.auth.findLoginUser', () => prisma.user.findFirst({
        where: {
          OR: [
            {
              username: {
                equals: normalizedIdentifier,
                mode: 'insensitive',
              },
            },
            {
              email: {
                equals: normalizedIdentifier,
                mode: 'insensitive',
              },
            },
          ],
        },
        select: authUserSelect,
      }));

      // Fallback by display name only for accounts that already have a native password.
      if (!user) {
        user = await traced('pantheon.auth.findLoginUserByName', () => prisma.user.findFirst({
          where: {
            name: {
              equals: rawIdentifier,
              mode: 'insensitive',
            },
            passwordHash: { not: null },
          },
          select: authUserSelect,
        }));
      }

      const passwordValid = await verifyPassword(password, user?.passwordHash);

      if (!user || !passwordValid) {
        throw new ExpectedError('Invalid credentials');
      }

      if (user.bannedAt) {
        if (user.banReason === 'account_deleted') {
          throw new ForbiddenError(translate('deletedAccount', user));
        }

        throw new ForbiddenError(bannedAccountMessage(user));
      }

      await assertIdentifierAllowed(prisma, user.id, browserId, fingerprint);

      if (!user.fingerprints.includes(fingerprint)) {
        await registerFingerprintIdentity(prisma, user.id, fingerprint);
      }

      await recordAccountObservation(prisma, user.id, req);

      const modifiers = await ServerState.getModifiers(prisma);
      const currentEvent = await ServerState.getCurrentEvent(prisma);

      await issueSession(prisma, req, res, user.id, browserId);

      createUserLog(prisma, {
        type: UserLogType.CONNECT,
        userId: user.id,
      });

      res.status(200).send({
        user: toAuthenticatedUser(user),
        modifiers,
        currentEvent,
        version: Version,
      });
    } catch (error: unknown) {
      sendError(res, error);
    }
  },

  logout: (prisma: PrismaClient) => async (
    req: Request,
    res: Response<PantheonAuthLogoutResponse>,
  ) => {
    try {
      const userId = await revokeSession(prisma, req, res);

      if (userId) {
        createUserLog(prisma, {
          type: UserLogType.DISCONNECT,
          userId,
        });
      }

      res.status(200).send({ message: 'Disconnected' });
    } catch (error: unknown) {
      sendError(res, error);
    }
  },
};
