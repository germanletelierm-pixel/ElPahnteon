import type { EquipmentSlot, ItemRarity } from '@labrute/prisma';
import type { PantheonLocalizedText } from './gods.js';
import type { PantheonGearBonusSummary } from './stats.js';

export const PANTHEON_EQUIPMENT_SLOTS: readonly EquipmentSlot[] = [
  'armor',
  'helmet',
  'amulet',
  'ring',
] as const;

export type PantheonEquipmentTemplate = {
  templateKey: string;
  slot: EquipmentSlot;
  name: PantheonLocalizedText;
  baseRarity: ItemRarity;
  baseStats: Partial<PantheonGearBonusSummary>;
};

export type PantheonCraftingMaterialDef = {
  materialKey: string;
  name: PantheonLocalizedText;
  accentColor: string;
  sourceHint: PantheonLocalizedText;
};

export type BruteEquipmentItemDTO = {
  id: string;
  slot: EquipmentSlot;
  templateKey: string;
  rarity: ItemRarity;
  forgeLevel: number;
  equipped: boolean;
  stats: Partial<PantheonGearBonusSummary>;
};

export type UserCraftingMaterialDTO = {
  materialKey: string;
  amount: number;
};

export type PantheonEquipmentStateResponse = {
  items: BruteEquipmentItemDTO[];
  materials: UserCraftingMaterialDTO[];
};

export const PANTHEON_EQUIPMENT_TEMPLATES: readonly PantheonEquipmentTemplate[] = [
  {
    templateKey: 'olympian_cuirass',
    slot: 'armor',
    name: {
      es: 'Coraza Olímpica',
      en: 'Olympian Cuirass',
    },
    baseRarity: 'legendary',
    baseStats: {
      hpPct: 6,
      armorPct: 8,
      damageResistPct: 3,
    },
  },
  {
    templateKey: 'iron_cuirass',
    slot: 'armor',
    name: {
      es: 'Petos de Hierro',
      en: 'Iron Cuirass',
    },
    baseRarity: 'rare',
    baseStats: {
      hpPct: 3,
      armorPct: 4,
    },
  },
  {
    templateKey: 'leather_cap',
    slot: 'helmet',
    name: {
      es: 'Casco de Cuero',
      en: 'Leather Cap',
    },
    baseRarity: 'normal',
    baseStats: {
      hpPct: 2,
      armorPct: 2,
    },
  },
  {
    templateKey: 'spartan_helm',
    slot: 'helmet',
    name: {
      es: 'Yelmo Espartano',
      en: 'Spartan Helm',
    },
    baseRarity: 'rare',
    baseStats: {
      hpPct: 3,
      armorPct: 4,
    },
  },
  {
    templateKey: 'valkyrie_helm',
    slot: 'helmet',
    name: {
      es: 'Yelmo de Valquiria',
      en: 'Valkyrie Helm',
    },
    baseRarity: 'epic',
    baseStats: {
      hpPct: 4,
      agilityPct: 4,
      critChancePct: 3,
    },
  },
  {
    templateKey: 'olympian_helm',
    slot: 'helmet',
    name: {
      es: 'Yelmo Olímpico',
      en: 'Olympian Helm',
    },
    baseRarity: 'legendary',
    baseStats: {
      hpPct: 6,
      armorPct: 6,
      damageResistPct: 3,
    },
  },
  {
    templateKey: 'ares_warhelm',
    slot: 'helmet',
    name: {
      es: 'Yelmo de Guerra de Ares',
      en: 'Ares Warhelm',
    },
    baseRarity: 'mythic',
    baseStats: {
      strengthPct: 7,
      damagePct: 6,
      armorPct: 5,
    },
  },
  {
    templateKey: 'zeus_pendant',
    slot: 'amulet',
    name: {
      es: 'Amuleto del Rayo',
      en: 'Lightning Amulet',
    },
    baseRarity: 'epic',
    baseStats: {
      agilityPct: 5,
      damagePct: 5,
      critChancePct: 3,
    },
  },
  {
    templateKey: 'gaia_amulet',
    slot: 'amulet',
    name: {
      es: 'Colgante de Gaia',
      en: 'Gaia Pendant',
    },
    baseRarity: 'legendary',
    baseStats: {
      hpPct: 5,
      healingPct: 5,
      damageResistPct: 3,
    },
  },
  {
    templateKey: 'ares_signet',
    slot: 'ring',
    name: {
      es: 'Sello de Ares',
      en: 'Ares Signet',
    },
    baseRarity: 'mythic',
    baseStats: {
      strengthPct: 6,
      damagePct: 6,
      critChancePct: 4,
    },
  },
  {
    templateKey: 'athena_band',
    slot: 'ring',
    name: {
      es: 'Anillo de Atenea',
      en: 'Athena Band',
    },
    baseRarity: 'rare',
    baseStats: {
      armorPct: 4,
      speedPct: 4,
    },
  },
] as const;

export const PANTHEON_CRAFTING_MATERIALS: readonly PantheonCraftingMaterialDef[] = [
  {
    materialKey: 'iron_ore',
    name: {
      es: 'Mineral de Hierro',
      en: 'Iron Ore',
    },
    accentColor: '#78909C',
    sourceHint: {
      es: 'Mazmorras y Arena',
      en: 'Dungeons & Arena',
    },
  },
  {
    materialKey: 'divine_essence',
    name: {
      es: 'Esencia Divina',
      en: 'Divine Essence',
    },
    accentColor: '#3B82F6',
    sourceHint: {
      es: 'Ruinas del Templo',
      en: 'Temple Ruins',
    },
  },
  {
    materialKey: 'titan_shard',
    name: {
      es: 'Fragmento de Titán',
      en: 'Titan Shard',
    },
    accentColor: '#EAB308',
    sourceHint: {
      es: 'Titán Semanal',
      en: 'Weekly Titan',
    },
  },
  {
    materialKey: 'mythic_ember',
    name: {
      es: 'Brasa Mítica',
      en: 'Mythic Ember',
    },
    accentColor: '#EF4444',
    sourceHint: {
      es: 'Caverna / Torre Infinita',
      en: 'Cavern / Infinite Tower',
    },
  },
] as const;

export const getEquipmentTemplateByKey = (
  templateKey: string,
): PantheonEquipmentTemplate | null => (
  PANTHEON_EQUIPMENT_TEMPLATES.find((tpl) => tpl.templateKey === templateKey) ?? null
);

export const parseEquipmentBonusStats = (
  templateKey: string,
  rawStats: unknown,
): Partial<PantheonGearBonusSummary> => {
  if (rawStats && typeof rawStats === 'object' && !Array.isArray(rawStats)) {
    return rawStats as Partial<PantheonGearBonusSummary>;
  }

  return getEquipmentTemplateByKey(templateKey)?.baseStats ?? {};
};

export const formatEquipmentStatLines = (
  stats: Partial<PantheonGearBonusSummary>,
  locale: 'es' | 'en',
): string[] => {
  const lines: string[] = [];

  if (stats.hpPct) {
    lines.push(`+${stats.hpPct}% ${locale === 'es' ? 'PV' : 'HP'}`);
  }

  if (stats.strengthPct) {
    lines.push(`+${stats.strengthPct}% ${locale === 'es' ? 'Fuerza' : 'Strength'}`);
  }

  if (stats.agilityPct) {
    lines.push(`+${stats.agilityPct}% ${locale === 'es' ? 'Agilidad' : 'Agility'}`);
  }

  if (stats.speedPct) {
    lines.push(`+${stats.speedPct}% ${locale === 'es' ? 'Velocidad' : 'Speed'}`);
  }

  if (stats.armorPct) {
    lines.push(`+${stats.armorPct}% ${locale === 'es' ? 'Armadura' : 'Armor'}`);
  }

  if (stats.damagePct) {
    lines.push(`+${stats.damagePct}% ${locale === 'es' ? 'Daño' : 'Damage'}`);
  }

  if (stats.damageResistPct) {
    lines.push(`+${stats.damageResistPct}% ${locale === 'es' ? 'Res. Daño' : 'Dmg Resist'}`);
  }

  if (stats.critChancePct) {
    lines.push(`+${stats.critChancePct}% ${locale === 'es' ? 'Crítico' : 'Crit'}`);
  }

  if (stats.healingPct) {
    lines.push(`+${stats.healingPct}% ${locale === 'es' ? 'Curaciones' : 'Healing'}`);
  }

  return lines;
};
