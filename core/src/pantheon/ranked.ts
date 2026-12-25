import type { PantheonLocalizedText } from './gods.js';

export type PantheonRankedDivision =
  | 'bronze'
  | 'silver'
  | 'gold'
  | 'platinum'
  | 'diamond'
  | 'master'
  | 'god';

export type PantheonRankedDivisionDefinition = {
  id: PantheonRankedDivision;
  name: PantheonLocalizedText;
  minRating: number;
  maxRating: number | null;
  color: string;
  bgColor: string;
  borderColor: string;
  winGold: number;
};

export const PANTHEON_RANKED_BASE_RATING = 1000;

export const PANTHEON_RANKED_MIN_RATING = 100;

export const PANTHEON_RANKED_DIVISIONS: readonly PantheonRankedDivisionDefinition[] = [
  {
    id: 'bronze',
    name: {
      es: 'Bronce',
      en: 'Bronze',
    },
    minRating: 0,
    maxRating: 1099,
    color: '#FFF3E0',
    bgColor: '#8D5524',
    borderColor: '#5C3312',
    winGold: 15,
  },
  {
    id: 'silver',
    name: {
      es: 'Plata',
      en: 'Silver',
    },
    minRating: 1100,
    maxRating: 1299,
    color: '#212529',
    bgColor: '#B8C2CC',
    borderColor: '#6C757D',
    winGold: 20,
  },
  {
    id: 'gold',
    name: {
      es: 'Oro',
      en: 'Gold',
    },
    minRating: 1300,
    maxRating: 1549,
    color: '#3B2306',
    bgColor: '#F4C542',
    borderColor: '#A6780E',
    winGold: 25,
  },
  {
    id: 'platinum',
    name: {
      es: 'Platino',
      en: 'Platinum',
    },
    minRating: 1550,
    maxRating: 1799,
    color: '#E0F7FA',
    bgColor: '#267C85',
    borderColor: '#134D54',
    winGold: 30,
  },
  {
    id: 'diamond',
    name: {
      es: 'Diamante',
      en: 'Diamond',
    },
    minRating: 1800,
    maxRating: 2099,
    color: '#E3F2FD',
    bgColor: '#1E66C4',
    borderColor: '#0E3E82',
    winGold: 35,
  },
  {
    id: 'master',
    name: {
      es: 'Maestro',
      en: 'Master',
    },
    minRating: 2100,
    maxRating: 2399,
    color: '#F3E5F5',
    bgColor: '#6A1B9A',
    borderColor: '#3E0E5C',
    winGold: 40,
  },
  {
    id: 'god',
    name: {
      es: 'Dios',
      en: 'God',
    },
    minRating: 2400,
    maxRating: null,
    color: '#3B2002',
    bgColor: '#FFD54F',
    borderColor: '#B8331B',
    winGold: 45,
  },
];

const DIVISION_SET = new Set<string>(PANTHEON_RANKED_DIVISIONS.map((div) => div.id));

export const isPantheonRankedDivision = (value: unknown): value is PantheonRankedDivision => (
  typeof value === 'string' && DIVISION_SET.has(value)
);

export const getPantheonRankedDivision = (rating: number): PantheonRankedDivisionDefinition => {
  const safeRating = Number.isFinite(rating) ? Math.floor(rating) : PANTHEON_RANKED_BASE_RATING;

  for (let i = PANTHEON_RANKED_DIVISIONS.length - 1; i >= 0; i--) {
    const div = PANTHEON_RANKED_DIVISIONS[i];

    if (div && safeRating >= div.minRating) {
      return div;
    }
  }

  return PANTHEON_RANKED_DIVISIONS[0] as PantheonRankedDivisionDefinition;
};

export const calculatePantheonRankedElo = (
  playerRating: number,
  opponentRating: number,
  won: boolean,
): number => {
  const safePlayer = Number.isFinite(playerRating) ? playerRating : PANTHEON_RANKED_BASE_RATING;

  const safeOpponent = Number.isFinite(opponentRating)
    ? opponentRating
    : PANTHEON_RANKED_BASE_RATING;

  const expected = 1 / (1 + (10 ** ((safeOpponent - safePlayer) / 400)));
  const kFactor = safePlayer >= 1800 ? 24 : 32;
  const score = won ? 1 : 0;
  const nextRating = Math.round(safePlayer + (kFactor * (score - expected)));

  return Math.max(PANTHEON_RANKED_MIN_RATING, nextRating);
};

export const getPantheonRankedWinGoldReward = (rating: number): number => (
  getPantheonRankedDivision(rating).winGold
);

export type PantheonRankedEntryDTO = {
  bruteId: string;
  name: string;
  level: number;
  gender: string;
  body: string;
  colors: string;
  rankedRating: number;
  rankedWins: number;
  rankedLosses: number;
  rankedPeakRating: number;
  division: PantheonRankedDivision;
  equippedTitle: string | null;
  isBot: boolean;
};

export type PantheonRankedLeaderboardResponse = {
  divisionFilter: PantheonRankedDivision | null;
  entries: PantheonRankedEntryDTO[];
};

export type PantheonRankedOpponentsResponse = {
  brute: PantheonRankedEntryDTO & {
    unlockedTitles: string[];
  };
  opponents: PantheonRankedEntryDTO[];
};

export type PantheonRankedFightResponse = {
  fightId: string;
  won: boolean;
  ratingBefore: number;
  ratingAfter: number;
  ratingDelta: number;
  division: PantheonRankedDivision;
  goldReward: number;
  xpWon: number;
  newlyUnlockedTitles: string[];
  nextFightAvailableAt: string;
};

export type PantheonUpdateTitleResponse = {
  equippedTitle: string | null;
  unlockedTitles: string[];
};
