import type { PantheonLocalizedText } from './gods.js';

export type PantheonWorkJobKey =
  | 'arena_guard'
  | 'forge_smith'
  | 'colosseum_mercenary';

export type PantheonWorkJobDefinition = {
  key: PantheonWorkJobKey;
  durationMinutes: number;
  baseGold: number;
  goldPerLevel: number;
  name: PantheonLocalizedText;
  description: PantheonLocalizedText;
};

export const PANTHEON_WORK_JOBS: readonly PantheonWorkJobDefinition[] = [
  {
    key: 'arena_guard',
    durationMinutes: 60,
    baseGold: 30,
    goldPerLevel: 1.5,
    name: {
      es: 'Guardia de Arena (1h)',
      en: 'Arena Guard (1h)',
    },
    description: {
      es: 'Vigila las puertas del Coliseo durante un turno corto.',
      en: 'Guard the Colosseum gates for a short shift.',
    },
  },
  {
    key: 'forge_smith',
    durationMinutes: 240,
    baseGold: 110,
    goldPerLevel: 5,
    name: {
      es: 'Herrero de Forja (4h)',
      en: 'Forge Smith (4h)',
    },
    description: {
      es: 'Templa armas y armaduras para los gladiadores.',
      en: 'Temper weapons and armor for the gladiators.',
    },
  },
  {
    key: 'colosseum_mercenary',
    durationMinutes: 480,
    baseGold: 220,
    goldPerLevel: 9,
    name: {
      es: 'Mercenario del Coliseo (8h)',
      en: 'Colosseum Mercenary (8h)',
    },
    description: {
      es: 'Contrato largo con el mayor pago de Oro garantizado.',
      en: 'Long contract paying the largest guaranteed Gold reward.',
    },
  },
];

const JOB_MAP = new Map<string, PantheonWorkJobDefinition>(
  PANTHEON_WORK_JOBS.map((job) => [job.key, job]),
);

export const isPantheonWorkJobKey = (value: unknown): value is PantheonWorkJobKey => (
  typeof value === 'string' && JOB_MAP.has(value)
);

export const getPantheonWorkJob = (
  key: string,
): PantheonWorkJobDefinition | null => JOB_MAP.get(key) ?? null;

export const getPantheonWorkGoldReward = (
  jobKey: PantheonWorkJobKey,
  bruteLevel: number,
): number => {
  const job = JOB_MAP.get(jobKey);

  if (!job) {
    return 0;
  }

  const safeLevel = Math.max(1, Math.min(1000, Math.floor(bruteLevel)));

  return Math.round(job.baseGold + (safeLevel * job.goldPerLevel));
};

export type PantheonWorkSessionDTO = {
  id: string;
  jobKey: PantheonWorkJobKey;
  durationMinutes: number;
  startedAtIso: string;
  endsAtIso: string;
  rewardGold: number;
  claimedAtIso: string | null;
};

export type PantheonWorkStateResponse = {
  serverNowIso: string;
  activeSession: PantheonWorkSessionDTO | null;
  availableJobs: Array<{
    key: PantheonWorkJobKey;
    durationMinutes: number;
    rewardGold: number;
  }>;
  history: PantheonWorkSessionDTO[];
};

export type PantheonWorkClaimResponse = {
  sessionId: string;
  rewardGold: number;
  userGold: number;
  claimedAtIso: string;
};
