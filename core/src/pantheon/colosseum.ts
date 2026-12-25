import type { GodName } from '@labrute/prisma';
import type { PantheonRankedDivision } from './ranked.js';
import type { PantheonWeekendEventState } from './weekendEvents.js';
import type { PantheonWorkJobKey } from './work.js';

export type PantheonColosseumSummaryResponse = {
  ranked: {
    rating: number;
    division: PantheonRankedDivision;
    wins: number;
    losses: number;
    equippedTitle: string | null;
  };
  titan: {
    name: string;
    weekKey: string;
    themeGod: GodName;
    currentHp: string;
    maxHp: string;
    hpPercent: number;
    defeated: boolean;
  };
  weekendEvent: PantheonWeekendEventState;
  ownerActivities: {
    missionsCompleted: number;
    missionsTotal: number;
    hasClaimableMission: boolean;
    canClaimStreak: boolean;
    loginStreak: number;
    hasClaimableTitanMilestone: boolean;
    titanAttemptsLeft: number;
    activeWork: {
      jobKey: PantheonWorkJobKey;
      endsAtIso: string;
      rewardGold: number;
      readyToClaim: boolean;
    } | null;
  } | null;
};
