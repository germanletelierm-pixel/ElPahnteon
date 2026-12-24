import { Brute } from '@labrute/prisma';
import { PANTHEON_MAX_BRUTE_LEVEL } from '../pantheon/progression.js';
import { getXPNeeded } from './getXPNeeded.js';

export const canLevelUp = (brute: Pick<Brute, 'level' | 'xp'>): boolean => (
  brute.level < PANTHEON_MAX_BRUTE_LEVEL
  && brute.xp >= getXPNeeded(brute.level + 1)
);
