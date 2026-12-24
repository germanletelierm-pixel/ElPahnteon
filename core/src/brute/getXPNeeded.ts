import { Brute } from '@labrute/prisma';
import { getPantheonXPNeeded } from '../pantheon/progression.js';

export const getXPNeeded = (level: number) => getPantheonXPNeeded(level);

export const getTotalXP = (brute: Pick<Brute, 'level' | 'xp'>) => {
  let total = brute.xp;

  for (let level = brute.level; level > 1; level--) {
    total += getXPNeeded(level);
  }

  return total;
};
