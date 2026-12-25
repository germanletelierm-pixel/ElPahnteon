import type { GodName } from '@labrute/prisma';
import type { PantheonLocalizedText } from './gods.js';
import type { PantheonWeekendEventState } from './weekendEvents.js';

export const PANTHEON_TITAN_MAX_DAILY_ATTEMPTS = 3;

export const PANTHEON_TITAN_DEFAULT_MAX_HP = 500_000n;

export type PantheonTitanTemplate = {
  id: string;
  name: string;
  themeGod: GodName;
  description: PantheonLocalizedText;
};

export const PANTHEON_TITAN_TEMPLATES: readonly PantheonTitanTemplate[] = [
  {
    id: 'storm_colossus',
    name: 'Coloso de la Tormenta',
    themeGod: 'zeus',
    description: {
      es: 'Gigante de bronce cargado con la furia eléctrica del Olimpo.',
      en: 'Bronze giant crackling with Olympus lightning.',
    },
  },
  {
    id: 'obsidian_golem',
    name: 'Gólem de Obsidiana',
    themeGod: 'ares',
    description: {
      es: 'Coloso forjado en magma que arde con sed de batalla.',
      en: 'Magma-forged colossus burning with battle lust.',
    },
  },
  {
    id: 'primordial_behemoth',
    name: 'Behemot Primordial',
    themeGod: 'gaia',
    description: {
      es: 'Guardián ancestral con piel de roca y raíces vivas.',
      en: 'Ancient guardian armored in stone and living roots.',
    },
  },
  {
    id: 'eclipse_titan',
    name: 'Titán del Eclipse Solar',
    themeGod: 'apollo',
    description: {
      es: 'Emisario del sol cuyo fulgor prueba a los más valientes.',
      en: 'Solar emissary whose radiance tests the bravest.',
    },
  },
  {
    id: 'styx_reaper',
    name: 'Segador del Estigia',
    themeGod: 'hades',
    description: {
      es: 'Espectro acorazado surgido de las profundidades del inframundo.',
      en: 'Armored wraith risen from the depths of the underworld.',
    },
  },
  {
    id: 'aegis_automaton',
    name: 'Autómata de la Égida',
    themeGod: 'athena',
    description: {
      es: 'Centinela impenetrable diseñado para la defensa perfecta.',
      en: 'Impenetrable sentinel built for flawless defense.',
    },
  },
  {
    id: 'abyssal_hydra',
    name: 'Hidra Abisal',
    themeGod: 'poseidon',
    description: {
      es: 'Bestia colosal de las mareas oscuras del mar profundo.',
      en: 'Colossal beast of the dark abyssal tides.',
    },
  },
];

export type PantheonTitanMilestone = {
  milestone: number;
  damageRequired: number;
  requiresDefeat: boolean;
  rewardGold: number;
  rewardDiamonds: number;
  label: PantheonLocalizedText;
};

export const PANTHEON_TITAN_MILESTONES: readonly PantheonTitanMilestone[] = [
  {
    milestone: 1,
    damageRequired: 250,
    requiresDefeat: false,
    rewardGold: 100,
    rewardDiamonds: 0,
    label: {
      es: '250 de daño total',
      en: '250 total damage',
    },
  },
  {
    milestone: 2,
    damageRequired: 1500,
    requiresDefeat: false,
    rewardGold: 250,
    rewardDiamonds: 5,
    label: {
      es: '1.500 de daño total',
      en: '1,500 total damage',
    },
  },
  {
    milestone: 3,
    damageRequired: 5000,
    requiresDefeat: false,
    rewardGold: 500,
    rewardDiamonds: 10,
    label: {
      es: '5.000 de daño total',
      en: '5,000 total damage',
    },
  },
  {
    milestone: 4,
    damageRequired: 1,
    requiresDefeat: true,
    rewardGold: 600,
    rewardDiamonds: 20,
    label: {
      es: 'Titán derrotado (con daño)',
      en: 'Titan defeated (with damage)',
    },
  },
];

export const getPantheonIsoWeekKey = (now = new Date()): string => {
  const target = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dayNr = (target.getUTCDay() + 6) % 7;

  target.setUTCDate(target.getUTCDate() - dayNr + 3);
  const firstThursday = target.valueOf();

  target.setUTCMonth(0, 1);

  if (target.getUTCDay() !== 4) {
    target.setUTCMonth(0, 1 + (((4 - target.getUTCDay()) + 7) % 7));
  }

  const weekNo = 1 + Math.ceil((firstThursday - target.valueOf()) / 604_800_000);
  const year = new Date(firstThursday).getUTCFullYear();

  return `${year}-W${String(weekNo).padStart(2, '0')}`;
};

export const pickWeeklyTitanTemplate = (weekKey: string): PantheonTitanTemplate => {
  let seed = 0;

  for (let i = 0; i < weekKey.length; i++) {
    seed = ((seed * 31) + weekKey.charCodeAt(i)) >>> 0;
  }

  const idx = seed % PANTHEON_TITAN_TEMPLATES.length;

  return PANTHEON_TITAN_TEMPLATES[idx] as PantheonTitanTemplate;
};

export type PantheonTitanLeaderboardEntry = {
  bruteId: string;
  name: string;
  level: number;
  totalDamage: number;
  attempts: number;
};

export type PantheonTitanStateResponse = {
  titan: {
    id: string;
    weekKey: string;
    name: string;
    themeGod: GodName;
    maxHp: string;
    currentHp: string;
    hpPercent: number;
    defeated: boolean;
    defeatedAt: string | null;
  };
  leaderboard: PantheonTitanLeaderboardEntry[];
  userTotalDamage: number;
  claimedMilestones: number[];
  milestones: readonly PantheonTitanMilestone[];
  bruteAttemptsUsedToday: number;
  maxDailyAttempts: number;
  weekendEvent: PantheonWeekendEventState;
};

export type PantheonTitanFightResponse = {
  fight: {
    winnerId: string | null;
    loserId: string | null;
    winner: string;
    loser: string;
    fighters: string;
    steps: string;
    background: string;
  };
  damageDealt: number;
  newlyUnlockedTitles: string[];
  titanState: PantheonTitanStateResponse;
  nextFightAvailableAt: string;
};

export type PantheonTitanClaimMilestoneResponse = {
  milestone: number;
  rewardGold: number;
  rewardDiamonds: number;
  userGold: number;
  userDiamonds: number;
  claimedMilestones: number[];
};
