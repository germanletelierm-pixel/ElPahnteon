import type { PantheonLocalizedText } from './gods.js';

export type PantheonWeekendEventId =
  | 'gold_fever'
  | 'pet_fury'
  | 'xp_storm'
  | 'divine_mastery';

export type PantheonWeekendEventDefinition = {
  id: PantheonWeekendEventId;
  name: PantheonLocalizedText;
  description: PantheonLocalizedText;
  badgeColor: string;
  goldMultiplier: number;
  petXpMultiplier: number;
  bruteXpMultiplier: number;
  goldRerollDiscountPct: number;
};

export const PANTHEON_WEEKEND_EVENTS: readonly PantheonWeekendEventDefinition[] = [
  {
    id: 'gold_fever',
    name: {
      es: 'Fiebre de Oro',
      en: 'Gold Fever',
    },
    description: {
      es: '+50% Oro en victorias de Arena y Ranked.',
      en: '+50% Gold from Arena and Ranked wins.',
    },
    badgeColor: '#B8860B',
    goldMultiplier: 1.5,
    petXpMultiplier: 1,
    bruteXpMultiplier: 1,
    goldRerollDiscountPct: 0,
  },
  {
    id: 'pet_fury',
    name: {
      es: 'Furia de Mascotas',
      en: 'Pet Fury',
    },
    description: {
      es: '+100% XP para todas tus mascotas activas.',
      en: '+100% XP for all active pets.',
    },
    badgeColor: '#2E7D32',
    goldMultiplier: 1,
    petXpMultiplier: 2,
    bruteXpMultiplier: 1,
    goldRerollDiscountPct: 0,
  },
  {
    id: 'xp_storm',
    name: {
      es: 'Tormenta de XP',
      en: 'XP Storm',
    },
    description: {
      es: '+35% XP de Bruto en combates de Arena y Ranked.',
      en: '+35% Brute XP in Arena and Ranked fights.',
    },
    badgeColor: '#1565C0',
    goldMultiplier: 1,
    petXpMultiplier: 1,
    bruteXpMultiplier: 1.35,
    goldRerollDiscountPct: 0,
  },
  {
    id: 'divine_mastery',
    name: {
      es: 'Maestría Divina',
      en: 'Divine Mastery',
    },
    description: {
      es: '-40% costo en Oro al cambiar opciones de nivel.',
      en: '-40% Gold cost when rerolling level-up options.',
    },
    badgeColor: '#6A1B9A',
    goldMultiplier: 1,
    petXpMultiplier: 1,
    bruteXpMultiplier: 1,
    goldRerollDiscountPct: 40,
  },
];

const EVENT_MAP = new Map<string, PantheonWeekendEventDefinition>(
  PANTHEON_WEEKEND_EVENTS.map((event) => [event.id, event]),
);

const getUtcWeekNumber = (date: Date): number => {
  const startOfYear = Date.UTC(date.getUTCFullYear(), 0, 1);
  const diffDays = Math.floor((date.getTime() - startOfYear) / (24 * 60 * 60 * 1000));

  return Math.floor(diffDays / 7);
};

export type PantheonWeekendEventState = {
  active: boolean;
  event: PantheonWeekendEventDefinition;
  startsAtIso: string;
  endsAtIso: string;
};

/**
 * Resolves the active or upcoming rotating weekend event (Fri–Sun UTC).
 * Supports `PANTHEON_FORCE_WEEKEND_EVENT` (`'true'` or event ID) for testing.
 */
export const resolvePantheonWeekendEvent = (
  now = new Date(),
  forceEnv?: string,
): PantheonWeekendEventState => {
  const normalizedForce = forceEnv?.trim().toLowerCase() ?? '';
  const day = now.getUTCDay(); // 0=Sun, 5=Fri, 6=Sat
  const isNaturalWeekend = day === 0 || day === 5 || day === 6;

  const weekNumber = getUtcWeekNumber(now);
  const rotationIndex = Math.abs(weekNumber) % PANTHEON_WEEKEND_EVENTS.length;
  let chosen = PANTHEON_WEEKEND_EVENTS[rotationIndex] as PantheonWeekendEventDefinition;

  const forcedOff = normalizedForce === 'none'
    || normalizedForce === 'false'
    || normalizedForce === 'off';

  const forcedMatch = normalizedForce ? EVENT_MAP.get(normalizedForce) : undefined;
  const isForced = normalizedForce === 'true' || Boolean(forcedMatch);

  if (forcedMatch) {
    chosen = forcedMatch;
  }

  const active = forcedOff ? false : (isNaturalWeekend || isForced);

  // Compute current or next Friday 00:00 UTC -> Sunday 23:59:59 UTC window.
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  if (day === 5) {
    // Already Friday
  } else if (day === 6) {
    start.setUTCDate(start.getUTCDate() - 1);
  } else if (day === 0) {
    start.setUTCDate(start.getUTCDate() - 2);
  } else {
    const daysUntilFriday = 5 - day;

    start.setUTCDate(start.getUTCDate() + daysUntilFriday);
  }

  const end = new Date(start.getTime());

  end.setUTCDate(end.getUTCDate() + 3);
  end.setUTCMilliseconds(end.getUTCMilliseconds() - 1);

  return {
    active,
    event: chosen,
    startsAtIso: start.toISOString(),
    endsAtIso: end.toISOString(),
  };
};
