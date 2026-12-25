import type { PantheonLocalizedText } from './gods.js';

export type PantheonMissionKey =
  | 'arena_fights_3'
  | 'win_fights_2'
  | 'training_dummy_1'
  | 'ranked_fight_1'
  | 'progress_step_1';

export type PantheonMissionTemplate = {
  key: PantheonMissionKey;
  title: PantheonLocalizedText;
  description: PantheonLocalizedText;
  target: number;
  rewardGold: number;
  rewardDiamonds: number;
};

export const PANTHEON_MISSION_TEMPLATES: readonly PantheonMissionTemplate[] = [
  {
    key: 'arena_fights_3',
    title: {
      es: 'Calentamiento de Arena',
      en: 'Arena Warmup',
    },
    description: {
      es: 'Pelea 3 combates en la Arena.',
      en: 'Fight 3 Arena battles.',
    },
    target: 3,
    rewardGold: 80,
    rewardDiamonds: 0,
  },
  {
    key: 'win_fights_2',
    title: {
      es: 'Racha Victoriosa',
      en: 'Winning Streak',
    },
    description: {
      es: 'Gana 2 combates en Arena o Ranked.',
      en: 'Win 2 Arena or Ranked fights.',
    },
    target: 2,
    rewardGold: 120,
    rewardDiamonds: 2,
  },
  {
    key: 'training_dummy_1',
    title: {
      es: 'Práctica con el Muñeco',
      en: 'Dummy Sparring',
    },
    description: {
      es: 'Entrena 1 vez con el Muñeco de Entrenamiento.',
      en: 'Spar once against the Training Dummy.',
    },
    target: 1,
    rewardGold: 50,
    rewardDiamonds: 0,
  },
  {
    key: 'ranked_fight_1',
    title: {
      es: 'Duelo de Honor',
      en: 'Duel of Honor',
    },
    description: {
      es: 'Disputa 1 combate Ranked 1v1.',
      en: 'Play 1 Ranked 1v1 match.',
    },
    target: 1,
    rewardGold: 100,
    rewardDiamonds: 2,
  },
  {
    key: 'progress_step_1',
    title: {
      es: 'Camino al Olimpo',
      en: 'Path to Olympus',
    },
    description: {
      es: 'Sube 1 nivel o mejora 1 nodo divino.',
      en: 'Level up once or upgrade 1 divine node.',
    },
    target: 1,
    rewardGold: 90,
    rewardDiamonds: 1,
  },
];

const MISSION_MAP = new Map<string, PantheonMissionTemplate>(
  PANTHEON_MISSION_TEMPLATES.map((template) => [template.key, template]),
);

export const getPantheonMissionTemplate = (
  key: string,
): PantheonMissionTemplate | null => MISSION_MAP.get(key) ?? null;

export const getPantheonUtcDateKey = (now = new Date()): string => (
  now.toISOString().slice(0, 10)
);

export const getPreviousPantheonUtcDateKey = (dateKey: string): string => {
  const date = new Date(`${dateKey}T00:00:00.000Z`);

  date.setUTCDate(date.getUTCDate() - 1);

  return getPantheonUtcDateKey(date);
};

/**
 * Deterministically picks 3 distinct daily missions for the given UTC YYYY-MM-DD key.
 */
export const pickDailyMissionsForDate = (dateKey: string): PantheonMissionTemplate[] => {
  let seed = 0;

  for (let i = 0; i < dateKey.length; i++) {
    seed = ((seed * 31) + dateKey.charCodeAt(i)) >>> 0;
  }

  const total = PANTHEON_MISSION_TEMPLATES.length;
  const startIndex = seed % total;
  const picked: PantheonMissionTemplate[] = [];

  for (let offset = 0; offset < 3; offset++) {
    const idx = (startIndex + offset) % total;
    const item = PANTHEON_MISSION_TEMPLATES[idx];

    if (item) {
      picked.push(item);
    }
  }

  return picked;
};

export type PantheonStreakReward = {
  day: number;
  gold: number;
  diamonds: number;
};

export const PANTHEON_LOGIN_STREAK_REWARDS: readonly PantheonStreakReward[] = [
  {
    day: 1,
    gold: 50,
    diamonds: 0,
  },
  {
    day: 2,
    gold: 75,
    diamonds: 0,
  },
  {
    day: 3,
    gold: 100,
    diamonds: 0,
  },
  {
    day: 4,
    gold: 125,
    diamonds: 0,
  },
  {
    day: 5,
    gold: 150,
    diamonds: 0,
  },
  {
    day: 6,
    gold: 200,
    diamonds: 0,
  },
  {
    day: 7,
    gold: 300,
    diamonds: 15,
  },
];

export const getPantheonStreakRewardForDay = (day: number): PantheonStreakReward => {
  const safeDay = Math.max(1, Math.min(7, Math.floor(day)));

  return PANTHEON_LOGIN_STREAK_REWARDS[safeDay - 1] as PantheonStreakReward;
};

export type PantheonDailyMissionDTO = {
  id: string;
  dateKey: string;
  missionKey: PantheonMissionKey;
  target: number;
  progress: number;
  rewardGold: number;
  rewardDiamonds: number;
  claimedAt: string | null;
};

export type PantheonMissionsResponse = {
  dateKey: string;
  missions: PantheonDailyMissionDTO[];
  streak: {
    loginStreak: number;
    lastStreakClaimDate: string | null;
    canClaimStreakToday: boolean;
    claimableDay: number;
    rewards: readonly PantheonStreakReward[];
  };
  userGold: number;
  userDiamonds: number;
};

export type PantheonClaimMissionResponse = {
  missionId: string;
  claimedAt: string;
  rewardGold: number;
  rewardDiamonds: number;
  userGold: number;
  userDiamonds: number;
};

export type PantheonClaimStreakResponse = {
  loginStreak: number;
  claimedDateKey: string;
  rewardGold: number;
  rewardDiamonds: number;
  userGold: number;
  userDiamonds: number;
};
