import { ExpectedError, PantheonCurrency } from '@labrute/core';
import { CurrencyType, Prisma } from '@labrute/prisma';
import { lock } from '../utils/lock.js';
import { traced } from '../utils/trace.js';

export type RecordCurrencyDeltaParams = {
  userId: string;
  currency: PantheonCurrency;
  delta: number;
  reason: string;
  metadata?: Prisma.InputJsonValue;
};

/**
 * Immutable append-only currency ledger mutation.
 * Always locks the User row inside the active transaction before reading/updating balance.
 */
export const recordCurrencyDelta = async (
  tx: Prisma.TransactionClient,
  {
    userId,
    currency,
    delta,
    reason,
    metadata,
  }: RecordCurrencyDeltaParams,
) => {
  if (!Number.isSafeInteger(delta) || delta === 0) {
    throw new ExpectedError('Invalid currency transaction amount');
  }

  const lockedUser = await lock.User(tx, userId, ['gold', 'diamonds']);

  if (!lockedUser) {
    throw new ExpectedError('User account not found');
  }

  const currentBalance = currency === 'GOLD'
    ? lockedUser.gold
    : lockedUser.diamonds;

  const balanceAfter = currentBalance + delta;

  if (balanceAfter < 0) {
    throw new ExpectedError(
      currency === 'GOLD'
        ? 'Not enough gold'
        : 'Not enough diamonds',
    );
  }

  const updatedUser = await traced('pantheon.ledger.updateBalance', () => tx.user.update({
    where: { id: lockedUser.id },
    data: currency === 'GOLD'
      ? { gold: balanceAfter }
      : { diamonds: balanceAfter },
    select: {
      gold: true,
      diamonds: true,
    },
  }));

  const transaction = await traced('pantheon.ledger.createEntry', () => tx.currencyTransaction.create({
    data: {
      userId: lockedUser.id,
      currency: currency === 'GOLD' ? CurrencyType.GOLD : CurrencyType.DIAMONDS,
      amount: delta,
      balanceAfter,
      reason,
      metadata,
    },
  }));

  return {
    gold: updatedUser.gold,
    diamonds: updatedUser.diamonds,
    transaction,
  };
};
