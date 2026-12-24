import { PantheonFightSpeed } from '@labrute/core';

export const parseStoredFightSpeed = (raw: string | null): PantheonFightSpeed => {
  if (raw === '1') {
    return 1;
  }

  if (raw === '3') {
    return 3;
  }

  return 2;
};

export const normalizeFightSpeed = (value: number): PantheonFightSpeed => {
  if (value === 1) {
    return 1;
  }

  if (value === 3) {
    return 3;
  }

  return 2;
};

export const formatFightSpeedLabel = (speed: PantheonFightSpeed): string => `x${speed}`;
