import { LimitError, PANTHEON_FIGHT_COOLDOWN_MS } from '@labrute/core';
import type { User } from '@labrute/prisma';

const PRUNE_THRESHOLD = 1000;

export const isPantheonUnlimitedFightsEnabled = (): boolean => (
  process.env.PANTHEON_UNLIMITED_FIGHTS !== 'false'
);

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
