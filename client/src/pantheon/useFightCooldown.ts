import { PANTHEON_FIGHT_COOLDOWN_MS } from '@labrute/core';
import {
  useCallback, useEffect, useState,
} from 'react';

const toEpochMs = (value: Date | string | number | null | undefined): number => {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }

  if (value instanceof Date) {
    const ms = value.getTime();

    return Number.isFinite(ms) ? ms : 0;
  }

  if (typeof value === 'string' && value.length > 0) {
    const ms = new Date(value).getTime();

    return Number.isFinite(ms) ? ms : 0;
  }

  return 0;
};

export const useFightCooldown = (
  lastFightAt?: Date | string | null,
  cooldownMs = PANTHEON_FIGHT_COOLDOWN_MS,
) => {
  const [availableAtMs, setAvailableAtMs] = useState<number>(() => {
    const lastMs = toEpochMs(lastFightAt);

    return lastMs > 0 ? lastMs + cooldownMs : 0;
  });

  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const lastMs = toEpochMs(lastFightAt);
    const nextAvailable = lastMs > 0 ? lastMs + cooldownMs : 0;

    setAvailableAtMs((prev) => Math.max(prev, nextAvailable));
    setNowMs(Date.now());
  }, [cooldownMs, lastFightAt]);

  const remainingMs = Math.max(0, availableAtMs - nowMs);
  const isCoolingDown = remainingMs > 0;
  const remainingSeconds = Math.ceil(remainingMs / 1000);

  useEffect(() => {
    if (!isCoolingDown) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 100);

    return () => {
      window.clearInterval(timer);
    };
  }, [isCoolingDown]);

  const syncAvailableAt = useCallback((value?: Date | string | number | null) => {
    const targetMs = value !== undefined && value !== null
      ? toEpochMs(value)
      : Date.now() + cooldownMs;

    setAvailableAtMs(targetMs);
    setNowMs(Date.now());
  }, [cooldownMs]);

  return {
    remainingMs,
    remainingSeconds,
    isCoolingDown,
    syncAvailableAt,
  };
};
