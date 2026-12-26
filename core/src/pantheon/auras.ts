import type { GodName } from '@labrute/prisma';
import {
  PANTHEON_GOD_MAX_TREE_LEVEL,
  PANTHEON_GOD_ORDER,
  type PantheonLocalizedText,
} from './gods.js';

export type PantheonAuraBonusesPct = {
  hpPct?: number;
  agilityPct?: number;
  armorPct?: number;
  evasionPct?: number;
  damagePct?: number;
  damageResistPct?: number;
  healingPct?: number;
  damageTakenHealPct?: number;
};

export type PantheonDivineAuraDefinition = {
  god: GodName;
  name: PantheonLocalizedText;
  description: PantheonLocalizedText;
  bonusesPct: PantheonAuraBonusesPct;
  accentColor: string;
  secondaryColor: string;
};

export const PANTHEON_DIVINE_AURAS: Record<GodName, PantheonDivineAuraDefinition> = {
  zeus: {
    god: 'zeus',
    name: {
      es: 'Aura de Zeus',
      en: 'Aura of Zeus',
    },
    description: {
      es: '+5% Armadura, +5% Agilidad, +5% Daño',
      en: '+5% Armor, +5% Agility, +5% Damage',
    },
    bonusesPct: {
      armorPct: 5,
      agilityPct: 5,
      damagePct: 5,
    },
    accentColor: '#29B6F6',
    secondaryColor: '#FFF59D',
  },
  ares: {
    god: 'ares',
    name: {
      es: 'Aura de Ares',
      en: 'Aura of Ares',
    },
    description: {
      es: '+10% Daño, +7% Agilidad, +2% Esquiva, +3% Curación por daño recibido',
      en: '+10% Damage, +7% Agility, +2% Evasion, +3% Healing from damage taken',
    },
    bonusesPct: {
      damagePct: 10,
      agilityPct: 7,
      evasionPct: 2,
      damageTakenHealPct: 3,
    },
    accentColor: '#E53935',
    secondaryColor: '#FF6D00',
  },
  poseidon: {
    god: 'poseidon',
    name: {
      es: 'Aura de Poseidón',
      en: 'Aura of Poseidon',
    },
    description: {
      es: '+7% Daño, +5% Resistencia al daño, +10% Agilidad',
      en: '+7% Damage, +5% Damage Resistance, +10% Agility',
    },
    bonusesPct: {
      damagePct: 7,
      damageResistPct: 5,
      agilityPct: 10,
    },
    accentColor: '#00E5FF',
    secondaryColor: '#0288D1',
  },
  hades: {
    god: 'hades',
    name: {
      es: 'Aura de Hades',
      en: 'Aura of Hades',
    },
    description: {
      es: '+10% Agilidad, +4% Resistencia al daño, +6% Daño',
      en: '+10% Agility, +4% Damage Resistance, +6% Damage',
    },
    bonusesPct: {
      agilityPct: 10,
      damageResistPct: 4,
      damagePct: 6,
    },
    accentColor: '#AB47BC',
    secondaryColor: '#2B1033',
  },
  athena: {
    god: 'athena',
    name: {
      es: 'Aura de Atenea',
      en: 'Aura of Athena',
    },
    description: {
      es: '+10% Armadura, +3% Daño, +10% Puntos de vida',
      en: '+10% Armor, +3% Damage, +10% Health Points',
    },
    bonusesPct: {
      armorPct: 10,
      damagePct: 3,
      hpPct: 10,
    },
    accentColor: '#26C6DA',
    secondaryColor: '#FFD54F',
  },
  apollo: {
    god: 'apollo',
    name: {
      es: 'Aura de Apolo',
      en: 'Aura of Apollo',
    },
    description: {
      es: '+10% Agilidad, +9% Esquiva, +7% Daño',
      en: '+10% Agility, +9% Evasion, +7% Damage',
    },
    bonusesPct: {
      agilityPct: 10,
      evasionPct: 9,
      damagePct: 7,
    },
    accentColor: '#FFD54F',
    secondaryColor: '#FFA726',
  },
  gaia: {
    god: 'gaia',
    name: {
      es: 'Aura de Gaia',
      en: 'Aura of Gaia',
    },
    description: {
      es: '+5% Curaciones (Bruto y Mascotas), +10% Daño, +10% Puntos de vida',
      en: '+5% Healing (Brute & Pets), +10% Damage, +10% Health Points',
    },
    bonusesPct: {
      healingPct: 5,
      damagePct: 10,
      hpPct: 10,
    },
    accentColor: '#43A047',
    secondaryColor: '#A5D6A7',
  },
};

export const getUnlockedPantheonAuras = (
  godLevels: Partial<Record<GodName, number>> | undefined,
): GodName[] => {
  if (!godLevels) {
    return [];
  }

  return PANTHEON_GOD_ORDER.filter(
    (god) => (godLevels[god] ?? 0) >= PANTHEON_GOD_MAX_TREE_LEVEL,
  );
};

export const getValidatedEquippedAura = (
  equippedAura: GodName | null | undefined,
  godLevels: Partial<Record<GodName, number>> | undefined,
): GodName | null => {
  if (!equippedAura) {
    return null;
  }

  if ((godLevels?.[equippedAura] ?? 0) < PANTHEON_GOD_MAX_TREE_LEVEL) {
    return null;
  }

  return equippedAura;
};

export const getAuraStatLines = (
  god: GodName,
  locale: 'es' | 'en',
): string[] => {
  const { bonusesPct } = PANTHEON_DIVINE_AURAS[god];
  const lines: string[] = [];

  if (bonusesPct.hpPct) {
    lines.push(locale === 'es'
      ? `+${bonusesPct.hpPct}% Puntos de vida`
      : `+${bonusesPct.hpPct}% Health Points`);
  }

  if (bonusesPct.damagePct) {
    lines.push(locale === 'es'
      ? `+${bonusesPct.damagePct}% Daño`
      : `+${bonusesPct.damagePct}% Damage`);
  }

  if (bonusesPct.damageResistPct) {
    lines.push(locale === 'es'
      ? `+${bonusesPct.damageResistPct}% Resistencia al daño`
      : `+${bonusesPct.damageResistPct}% Damage Resistance`);
  }

  if (bonusesPct.armorPct) {
    lines.push(locale === 'es'
      ? `+${bonusesPct.armorPct}% Armadura`
      : `+${bonusesPct.armorPct}% Armor`);
  }

  if (bonusesPct.agilityPct) {
    lines.push(locale === 'es'
      ? `+${bonusesPct.agilityPct}% Agilidad`
      : `+${bonusesPct.agilityPct}% Agility`);
  }

  if (bonusesPct.evasionPct) {
    lines.push(locale === 'es'
      ? `+${bonusesPct.evasionPct}% Esquiva`
      : `+${bonusesPct.evasionPct}% Evasion`);
  }

  if (bonusesPct.healingPct) {
    lines.push(locale === 'es'
      ? `+${bonusesPct.healingPct}% Curaciones (Bruto y Mascotas)`
      : `+${bonusesPct.healingPct}% Healing (Brute & Pets)`);
  }

  if (bonusesPct.damageTakenHealPct) {
    lines.push(locale === 'es'
      ? `+${bonusesPct.damageTakenHealPct}% Curación por daño recibido`
      : `+${bonusesPct.damageTakenHealPct}% Healing from damage taken`);
  }

  return lines;
};
