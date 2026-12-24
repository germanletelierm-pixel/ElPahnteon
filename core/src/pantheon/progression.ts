export const PANTHEON_MAX_BRUTE_LEVEL = 1000;

/**
 * Returns the XP required to reach `level` from `level - 1`.
 * Levels 1..80 preserve the classic formula verbatim; levels 81..1000 scale smoothly
 * so unlimited arena fights stay rewarding and cumulative XP fits safely in 32-bit Int.
 */
export const getPantheonXPNeeded = (level: number): number => {
  if (!Number.isFinite(level) || level <= 1) {
    return 0;
  }

  const normalizedLevel = Math.floor(level);

  if (normalizedLevel > PANTHEON_MAX_BRUTE_LEVEL) {
    return Number.MAX_SAFE_INTEGER;
  }

  if (normalizedLevel <= 80) {
    return Math.floor(1.2 * normalizedLevel + 3);
  }

  return Math.floor(99 + ((normalizedLevel - 80) * 0.55));
};
