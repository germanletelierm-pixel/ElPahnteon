import type { PantheonLocalizedText } from './gods.js';

export type PantheonTitleId =
  | 'arena_initiate'
  | 'veteran_gladiator'
  | 'crit_hunter'
  | 'alpha_tamer'
  | 'silver_contender'
  | 'gold_champion'
  | 'platinum_conqueror'
  | 'diamond_lord'
  | 'master_colosseum'
  | 'pantheon_demigod'
  | 'immortal_1000'
  | 'titan_executioner';

export type PantheonTitleBonuses = {
  hpPct?: number;
  strengthPct?: number;
  agilityPct?: number;
  speedPct?: number;
  critChancePct?: number;
  armorPct?: number;
  petStatsPct?: number;
};

export type PantheonTitleDefinition = {
  id: PantheonTitleId;
  name: PantheonLocalizedText;
  requirement: PantheonLocalizedText;
  bonuses: PantheonTitleBonuses;
  bonusSummary: PantheonLocalizedText;
  badgeColor: string;
};

export type PantheonTitleUnlockSnapshot = {
  level: number;
  victories: number;
  rankedPeakRating: number;
  petsCount: number;
  maxPetLevel: number;
  maxGodLevel: number;
  hasTitanAttempt: boolean;
};

export const PANTHEON_TITLES: readonly PantheonTitleDefinition[] = [
  {
    id: 'arena_initiate',
    name: {
      es: 'Iniciado de la Arena',
      en: 'Arena Initiate',
    },
    requirement: {
      es: 'Gana 1 combate en la Arena.',
      en: 'Win 1 Arena fight.',
    },
    bonuses: { hpPct: 3 },
    bonusSummary: {
      es: '+3% PV',
      en: '+3% HP',
    },
    badgeColor: '#6D4C41',
  },
  {
    id: 'veteran_gladiator',
    name: {
      es: 'Gladiador Veterano',
      en: 'Veteran Gladiator',
    },
    requirement: {
      es: 'Gana 25 combates.',
      en: 'Win 25 fights.',
    },
    bonuses: { strengthPct: 4 },
    bonusSummary: {
      es: '+4% Fuerza',
      en: '+4% Strength',
    },
    badgeColor: '#8E2424',
  },
  {
    id: 'crit_hunter',
    name: {
      es: 'Cazador de Críticos',
      en: 'Crit Hunter',
    },
    requirement: {
      es: 'Alcanza Nv. 15 con 10+ victorias.',
      en: 'Reach Lv. 15 with 10+ wins.',
    },
    bonuses: { critChancePct: 3 },
    bonusSummary: {
      es: '+3% Crítico',
      en: '+3% Crit Chance',
    },
    badgeColor: '#C62828',
  },
  {
    id: 'alpha_tamer',
    name: {
      es: 'Domador Alfa',
      en: 'Alpha Tamer',
    },
    requirement: {
      es: 'Ten 2+ mascotas o una mascota Nv. 15+.',
      en: 'Own 2+ pets or a Lv. 15+ pet.',
    },
    bonuses: { petStatsPct: 5 },
    bonusSummary: {
      es: '+5% Stats Mascotas',
      en: '+5% Pet Stats',
    },
    badgeColor: '#2E7D32',
  },
  {
    id: 'silver_contender',
    name: {
      es: 'Contendiente de Plata',
      en: 'Silver Contender',
    },
    requirement: {
      es: 'Alcanza 1100+ ELO en Ranked.',
      en: 'Reach 1100+ Ranked rating.',
    },
    bonuses: { speedPct: 3 },
    bonusSummary: {
      es: '+3% Velocidad',
      en: '+3% Speed',
    },
    badgeColor: '#607D8B',
  },
  {
    id: 'gold_champion',
    name: {
      es: 'Campeón de Oro',
      en: 'Gold Champion',
    },
    requirement: {
      es: 'Alcanza 1300+ ELO en Ranked.',
      en: 'Reach 1300+ Ranked rating.',
    },
    bonuses: {
      strengthPct: 4,
      hpPct: 2,
    },
    bonusSummary: {
      es: '+4% Fuerza, +2% PV',
      en: '+4% Strength, +2% HP',
    },
    badgeColor: '#B8860B',
  },
  {
    id: 'platinum_conqueror',
    name: {
      es: 'Conquistador Platino',
      en: 'Platinum Conqueror',
    },
    requirement: {
      es: 'Alcanza 1550+ ELO en Ranked.',
      en: 'Reach 1550+ Ranked rating.',
    },
    bonuses: {
      agilityPct: 4,
      critChancePct: 2,
    },
    bonusSummary: {
      es: '+4% Agilidad, +2% Crítico',
      en: '+4% Agility, +2% Crit',
    },
    badgeColor: '#00838F',
  },
  {
    id: 'diamond_lord',
    name: {
      es: 'Señor de Diamante',
      en: 'Diamond Lord',
    },
    requirement: {
      es: 'Alcanza 1800+ ELO en Ranked.',
      en: 'Reach 1800+ Ranked rating.',
    },
    bonuses: {
      speedPct: 4,
      armorPct: 3,
    },
    bonusSummary: {
      es: '+4% Velocidad, +3% Armadura',
      en: '+4% Speed, +3% Armor',
    },
    badgeColor: '#1565C0',
  },
  {
    id: 'master_colosseum',
    name: {
      es: 'Maestro del Coliseo',
      en: 'Master of the Colosseum',
    },
    requirement: {
      es: 'Alcanza 2100+ ELO en Ranked.',
      en: 'Reach 2100+ Ranked rating.',
    },
    bonuses: {
      strengthPct: 4,
      agilityPct: 4,
    },
    bonusSummary: {
      es: '+4% Fuerza, +4% Agilidad',
      en: '+4% Strength, +4% Agility',
    },
    badgeColor: '#6A1B9A',
  },
  {
    id: 'pantheon_demigod',
    name: {
      es: 'Semidiós del Panteón',
      en: 'Pantheon Demigod',
    },
    requirement: {
      es: 'Completa un árbol divino (20/20).',
      en: 'Complete one divine tree (20/20).',
    },
    bonuses: {
      hpPct: 4,
      petStatsPct: 5,
    },
    bonusSummary: {
      es: '+4% PV, +5% Stats Mascotas',
      en: '+4% HP, +5% Pet Stats',
    },
    badgeColor: '#D4A017',
  },
  {
    id: 'immortal_1000',
    name: {
      es: 'Inmortal Nv. 1000',
      en: 'Immortal Lv. 1000',
    },
    requirement: {
      es: 'Alcanza el Nivel 1000.',
      en: 'Reach Level 1000.',
    },
    bonuses: {
      hpPct: 5,
      strengthPct: 3,
      critChancePct: 3,
    },
    bonusSummary: {
      es: '+5% PV, +3% Fuerza, +3% Crítico',
      en: '+5% HP, +3% Strength, +3% Crit',
    },
    badgeColor: '#B8331B',
  },
  {
    id: 'titan_executioner',
    name: {
      es: 'Verdugo del Titán',
      en: 'Titan Executioner',
    },
    requirement: {
      es: 'Enfrenta al Titán Semanal.',
      en: 'Fight the Weekly Titan.',
    },
    bonuses: {
      strengthPct: 4,
      armorPct: 3,
    },
    bonusSummary: {
      es: '+4% Fuerza, +3% Armadura',
      en: '+4% Strength, +3% Armor',
    },
    badgeColor: '#4E342E',
  },
];

const TITLE_MAP = new Map<string, PantheonTitleDefinition>(
  PANTHEON_TITLES.map((title) => [title.id, title]),
);

export const getPantheonTitleById = (
  id: string | null | undefined,
): PantheonTitleDefinition | null => {
  if (!id) {
    return null;
  }

  return TITLE_MAP.get(id) ?? null;
};

export const isPantheonTitleId = (value: unknown): value is PantheonTitleId => (
  typeof value === 'string' && TITLE_MAP.has(value)
);

/**
 * Evaluates all 12 title unlock predicates while preserving previously earned titles.
 */
export const evaluateUnlockedPantheonTitles = (
  snapshot: PantheonTitleUnlockSnapshot,
  existingUnlocked: readonly string[] = [],
): PantheonTitleId[] => {
  const unlocked = new Set<string>(existingUnlocked.filter((id) => TITLE_MAP.has(id)));

  if (snapshot.victories >= 1) {
    unlocked.add('arena_initiate');
  }

  if (snapshot.victories >= 25) {
    unlocked.add('veteran_gladiator');
  }

  if (snapshot.level >= 15 && snapshot.victories >= 10) {
    unlocked.add('crit_hunter');
  }

  if (snapshot.petsCount >= 2 || snapshot.maxPetLevel >= 15) {
    unlocked.add('alpha_tamer');
  }

  if (snapshot.rankedPeakRating >= 1100) {
    unlocked.add('silver_contender');
  }

  if (snapshot.rankedPeakRating >= 1300) {
    unlocked.add('gold_champion');
  }

  if (snapshot.rankedPeakRating >= 1550) {
    unlocked.add('platinum_conqueror');
  }

  if (snapshot.rankedPeakRating >= 1800) {
    unlocked.add('diamond_lord');
  }

  if (snapshot.rankedPeakRating >= 2100) {
    unlocked.add('master_colosseum');
  }

  if (snapshot.maxGodLevel >= 20) {
    unlocked.add('pantheon_demigod');
  }

  if (snapshot.level >= 1000) {
    unlocked.add('immortal_1000');
  }

  if (snapshot.hasTitanAttempt) {
    unlocked.add('titan_executioner');
  }

  return [...unlocked] as PantheonTitleId[];
};
