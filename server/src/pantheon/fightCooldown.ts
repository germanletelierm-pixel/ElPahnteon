import { LimitError, PANTHEON_FIGHT_COOLDOWN_MS } from '@labrute/core';
import type { Prisma, User } from '@labrute/prisma';

const PRUNE_THRESHOLD = 1000;

export const isPantheonUnlimitedFightsEnabled = (): boolean => (
  process.env.PANTHEON_UNLIMITED_FIGHTS !== 'false'
);

export const getNextFightAvailableAt = (
  lastFightAt: Date | null | undefined,
  cooldownMs = PANTHEON_FIGHT_COOLDOWN_MS,
): Date | null => {
  if (!lastFightAt) {
    return null;
  }

  return new Date(lastFightAt.getTime() + cooldownMs);
};

// Fast read-only guard executed before simulation to reject active cooldowns without writes.
export const assertBruteFightCooldownReady = (
  lastFightAt: Date | null | undefined,
  nowMs = Date.now(),
  cooldownMs = PANTHEON_FIGHT_COOLDOWN_MS,
): void => {
  if (!lastFightAt) {
    return;
  }

  const elapsedMs = nowMs - lastFightAt.getTime();

  if (elapsedMs < cooldownMs) {
    const remainingSeconds = Math.ceil((cooldownMs - elapsedMs) / 1000);

    throw new LimitError(`Please wait ${remainingSeconds}s before fighting again.`);
  }
};

// Atomic PostgreSQL cooldown claim. Call inside the fight transaction so any rollback
// restores Brute.lastFightAt automatically without penalizing the player.
export const claimBruteFightCooldown = async (
  tx: Pick<Prisma.TransactionClient, 'brute'>,
  bruteId: string,
  now = new Date(),
  cooldownMs = PANTHEON_FIGHT_COOLDOWN_MS,
): Promise<{ lastFightAt: Date; nextFightAvailableAt: string }> => {
  const cutoff = new Date(now.getTime() - cooldownMs);

  const claimed = await tx.brute.updateMany({
    where: {
      id: bruteId,
      deletedAt: null,
      OR: [
        { lastFightAt: null },
        { lastFightAt: { lte: cutoff } },
      ],
    },
    data: {
      lastFightAt: now,
    },
  });

  if (claimed.count !== 1) {
    const remainingSeconds = Math.ceil(cooldownMs / 1000);

    throw new LimitError(`Please wait ${remainingSeconds}s before fighting again.`);
  }

  return {
    lastFightAt: now,
    nextFightAvailableAt: new Date(now.getTime() + cooldownMs).toISOString(),
  };
};

// Server-authoritative cooldown guard preventing spam fights when daily limits are removed.
export class PantheonFightCooldownGuard {
  private readonly cooldownMs: number;

  private readonly lastFightByBruteId = new Map<string, number>();

  constructor(cooldownMs = PANTHEON_FIGHT_COOLDOWN_MS) {
    this.cooldownMs = cooldownMs;
  }

  private pruneExpired(now: number) {
    if (this.lastFightByBruteId.size <= PRUNE_THRESHOLD) {
      return;
    }

    for (const [bruteId, timestamp] of this.lastFightByBruteId.entries()) {
      if (now - timestamp >= this.cooldownMs) {
        this.lastFightByBruteId.delete(bruteId);
      }
    }
  }

  getRemainingCooldownMs(bruteId: string, now = Date.now()): number {
    const lastFightAt = this.lastFightByBruteId.get(bruteId);

    if (lastFightAt === undefined) {
      return 0;
    }

    const elapsed = now - lastFightAt;

    if (elapsed >= this.cooldownMs) {
      return 0;
    }

    return this.cooldownMs - elapsed;
  }

  assertAndTouch(
    bruteId: string,
    _user: Pick<User, 'id' | 'lang'>,
    now = Date.now(),
  ): void {
    const remainingMs = this.getRemainingCooldownMs(bruteId, now);

    if (remainingMs > 0) {
      const remainingSeconds = Math.ceil(remainingMs / 1000);

      throw new LimitError(`Please wait ${remainingSeconds}s before fighting again.`);
    }

    this.pruneExpired(now);
    this.lastFightByBruteId.set(bruteId, now);
  }

  reset(bruteId: string): void {
    this.lastFightByBruteId.delete(bruteId);
  }

  clear(): void {
    this.lastFightByBruteId.clear();
  }
}

export const pantheonArenaCooldown = new PantheonFightCooldownGuard();
