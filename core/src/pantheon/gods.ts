import type { GodName } from '@labrute/prisma';

export const PANTHEON_GOD_UNLOCK_LEVEL = 50;

export const PANTHEON_GOD_MAX_TREE_LEVEL = 20;

export const PANTHEON_GODS_COUNT = 7;

export const PANTHEON_MAX_GODS_PER_BRUTE = 2;

export const PANTHEON_MAX_DIVINE_POINTS = (
  PANTHEON_MAX_GODS_PER_BRUTE * PANTHEON_GOD_MAX_TREE_LEVEL
);

export const PANTHEON_TOTAL_GOD_NODES = PANTHEON_MAX_DIVINE_POINTS;

export const PANTHEON_SUPREME_LEVEL = 1000;

export const PANTHEON_FALLEN_GOD_INACTIVITY_DAYS = 14;

export const PANTHEON_FALLEN_GOD_INACTIVITY_MS = (
  PANTHEON_FALLEN_GOD_INACTIVITY_DAYS * 24 * 60 * 60 * 1000
);

export const PANTHEON_FALLEN_GOD_RITUAL_WINS = 5;

export const PANTHEON_GODS_RESPEC_GOLD_COST = 2500;

// Hard combat balance caps enforced exclusively under `pantheon?.enabled`.
export const PANTHEON_MAX_EVASION_CAP = 0.55;

export const PANTHEON_MAX_BLOCK_CAP = 0.55;

export const PANTHEON_MAX_ARMOR_CAP = 0.65;

export const PANTHEON_PARALYSIS_IMMUNITY_TURNS = 2;

/**
 * Multiplier applied to direct divine attacks while in active God State
 * (Lv. 1000 + 2 Gods 20/20, not Fallen God).
 */
export const PANTHEON_DIVINE_ASCENSION_ATTACK_MULT = 1.25;

export const PANTHEON_APOLLO_SOLAR_BEAM_DAMAGE_MULT = 1.02;

export const PANTHEON_GOD_ORDER: readonly GodName[] = [
  'zeus',
  'ares',
  'gaia',
  'apollo',
  'hades',
  'athena',
  'poseidon',
] as const;

export const PANTHEON_GOD_SECTOR_ANGLES_DEG: Record<GodName, number> = {
  zeus: -90,
  ares: -38.57,
  gaia: 12.86,
  apollo: 64.29,
  athena: 115.71,
  hades: 167.14,
  poseidon: -141.43,
};

export const PANTHEON_GOD_PORTRAIT_PATHS: Record<GodName, string> = {
  zeus: '/images/pantheon/zeus.png',
  ares: '/images/pantheon/ares.png',
  gaia: '/images/pantheon/gaia.png',
  apollo: '/images/pantheon/apolo.png',
  hades: '/images/pantheon/hades.png',
  athena: '/images/pantheon/atenea.png',
  poseidon: '/images/pantheon/poseidon.png',
};

export type PantheonDivineSkillTier = 'blue' | 'red' | 'gold';

export type PantheonGodNodeKind = 'minor' | 'notable' | 'blue' | 'red' | 'gold';

export type PantheonGodNodeBranch = 'A' | 'B' | 'core';

export type PantheonLocalizedText = {
  es: string;
  en: string;
};

export type PantheonStatBonusPct = {
  hpPct?: number;
  strengthPct?: number;
  agilityPct?: number;
  speedPct?: number;
  armorPct?: number;
  critChancePct?: number;
  critDamagePct?: number;
  evasionPct?: number;
  blockPct?: number;
  counterPct?: number;
  comboPct?: number;
  accuracyPct?: number;
  healingPct?: number;
};

export type PantheonPetBonusPct = {
  hpPct?: number;
  damagePct?: number;
  speedPct?: number;
  agilityPct?: number;
};

export type PantheonDivineSkillDefinition = {
  id: string;
  god: GodName;
  tier: PantheonDivineSkillTier;
  unlockLevel: 7 | 14 | 20;
  name: PantheonLocalizedText;
  description: PantheonLocalizedText;
};

export type PantheonSupremeSkillDefinition = {
  id: string;
  god: GodName;
  name: PantheonLocalizedText;
  description: PantheonLocalizedText;
  bruteBonusesPct: PantheonStatBonusPct;
  petBonusesPct: PantheonPetBonusPct;
};

export type PantheonGodNodeDefinition = {
  id: string;
  level: number;
  kind: PantheonGodNodeKind;
  branch: PantheonGodNodeBranch;
  branchLabel: PantheonLocalizedText;
  angleOffsetDeg: number;
  radiusNorm: number;
  edges: readonly string[];
  milestoneRequiredCount?: number;
  name: PantheonLocalizedText;
  description: PantheonLocalizedText;
  bruteBonusesPct: PantheonStatBonusPct;
  petBonusesPct: PantheonPetBonusPct;
  divineSkill?: PantheonDivineSkillDefinition;
};

export type PantheonGodDefinition = {
  id: GodName;
  name: PantheonLocalizedText;
  title: PantheonLocalizedText;
  lore: PantheonLocalizedText;
  color: string;
  accentColor: string;
  branchALabel: PantheonLocalizedText;
  branchBLabel: PantheonLocalizedText;
  nodes: readonly PantheonGodNodeDefinition[];
  divineSkills: readonly [
    PantheonDivineSkillDefinition,
    PantheonDivineSkillDefinition,
    PantheonDivineSkillDefinition,
  ];
  supremeSkill: PantheonSupremeSkillDefinition;
};

export type BruteGodProgressDTO = {
  god: GodName;
  level: number;
  unlockedNodeIds?: string[];
  completedAt: string | Date | null;
  order: number;
};

export type PantheonAggregatedBonuses = {
  bruteBonusesPct: Required<PantheonStatBonusPct>;
  petBonusesPct: Required<PantheonPetBonusPct>;
  unlockedSkills: PantheonDivineSkillDefinition[];
  unlockedSkillIds: string[];
  shiningArmorActive: boolean;
  activeSupreme: PantheonSupremeSkillDefinition | null;
};

export type PantheonGodsStateResponse = {
  bruteName: string;
  bruteLevel: number;
  unlocked: boolean;
  unlockLevel: number;
  totalDivinePoints: number;
  spentDivinePoints: number;
  availableDivinePoints: number;
  activeGod: GodName | null;
  equippedAura: GodName | null;
  unlockedAuras: GodName[];
  hasIncompleteActiveGod: boolean;
  progress: BruteGodProgressDTO[];
  completedGodsCount: number;
  totalNodesCompleted: number;
  maxTotalNodes: number;
  isGodState: boolean;
  isFallenGod: boolean;
  fallenGodRitualWins: number;
  fallenGodRitualRequired: number;
  inactivityDays: number;
  lastActiveAt: string;
  supremeSkill: string | null;
  canChooseSupreme: boolean;
  respecCostGold: number;
  gold?: number;
  bonuses: PantheonAggregatedBonuses;
};

export type PantheonDivineVfx =
  | 'zeusLightning'
  | 'zeus_lightning_strike'
  | 'zeus_lightning_counter'
  | 'poison'
  | 'aresBleed'
  | 'aresFury'
  | 'poseidonWave'
  | 'poseidon_tidal_wave'
  | 'apolloFlare'
  | 'apollo_solar_beam'
  | 'athenaShield'
  | 'athena_aegis_block'
  | 'apolloSun'
  | 'bloodlust'
  | 'gaiaRoots'
  | 'gaia_roots'
  | 'gaia_heal'
  | 'hadesSiphon'
  | 'hades_hellfire'
  | 'paralysisEnd';

export type BrutePantheonCombatProfile = {
  activeGod: GodName | null;
  equippedAura?: GodName | null;
  godLevels: Partial<Record<GodName, number>>;
  godUnlockedNodes?: Partial<Record<GodName, string[]>>;
  supremeSkill: string | null;
  isGodState: boolean;
  isFallenGod: boolean;
  equipmentItems?: readonly {
    equipped?: boolean;
    rarity?: import('@labrute/prisma').ItemRarity;
    stats?: {
      hpFlat?: number;
      strengthFlat?: number;
      agilityFlat?: number;
      speedFlat?: number;
      hpPct?: number;
      strengthPct?: number;
      agilityPct?: number;
      speedPct?: number;
      armorPct?: number;
      damagePct?: number;
      damageResistPct?: number;
      critChancePct?: number;
      evasionPct?: number;
      healingPct?: number;
    } | null;
  }[];
};

const emptyBruteBonuses = (): Required<PantheonStatBonusPct> => ({
  hpPct: 0,
  strengthPct: 0,
  agilityPct: 0,
  speedPct: 0,
  armorPct: 0,
  critChancePct: 0,
  critDamagePct: 0,
  evasionPct: 0,
  blockPct: 0,
  counterPct: 0,
  comboPct: 0,
  accuracyPct: 0,
  healingPct: 0,
});

const emptyPetBonuses = (): Required<PantheonPetBonusPct> => ({
  hpPct: 0,
  damagePct: 0,
  speedPct: 0,
  agilityPct: 0,
});

const addBruteBonuses = (
  target: Required<PantheonStatBonusPct>,
  source: PantheonStatBonusPct,
): void => {
  target.hpPct += source.hpPct ?? 0;
  target.strengthPct += source.strengthPct ?? 0;
  target.agilityPct += source.agilityPct ?? 0;
  target.speedPct += source.speedPct ?? 0;
  target.armorPct += source.armorPct ?? 0;
  target.critChancePct += source.critChancePct ?? 0;
  target.critDamagePct += source.critDamagePct ?? 0;
  target.evasionPct += source.evasionPct ?? 0;
  target.blockPct += source.blockPct ?? 0;
  target.counterPct += source.counterPct ?? 0;
  target.comboPct += source.comboPct ?? 0;
  target.accuracyPct += source.accuracyPct ?? 0;
  target.healingPct += source.healingPct ?? 0;
};

const addPetBonuses = (
  target: Required<PantheonPetBonusPct>,
  source: PantheonPetBonusPct,
): void => {
  target.hpPct += source.hpPct ?? 0;
  target.damagePct += source.damagePct ?? 0;
  target.speedPct += source.speedPct ?? 0;
  target.agilityPct += source.agilityPct ?? 0;
};

const formatNodeDesc = (
  bruteBonusesPct: PantheonStatBonusPct,
  petBonusesPct: PantheonPetBonusPct,
): PantheonLocalizedText => {
  const esParts: string[] = [];
  const enParts: string[] = [];

  const pushStat = (val: number | undefined, esLabel: string, enLabel: string) => {
    if (!val) {
      return;
    }

    esParts.push(`+${val}% ${esLabel}`);
    enParts.push(`+${val}% ${enLabel}`);
  };

  pushStat(bruteBonusesPct.hpPct, 'PV', 'HP');
  pushStat(bruteBonusesPct.strengthPct, 'Fuerza', 'Strength');
  pushStat(bruteBonusesPct.agilityPct, 'Agilidad', 'Agility');
  pushStat(bruteBonusesPct.speedPct, 'Velocidad', 'Speed');
  pushStat(bruteBonusesPct.armorPct, 'Armadura', 'Armor');
  pushStat(bruteBonusesPct.critChancePct, 'Crítico', 'Crit Chance');
  pushStat(bruteBonusesPct.critDamagePct, 'Daño crítico', 'Crit Damage');
  pushStat(bruteBonusesPct.evasionPct, 'Evasión', 'Evasion');
  pushStat(bruteBonusesPct.blockPct, 'Bloqueo', 'Block');
  pushStat(bruteBonusesPct.counterPct, 'Contraataque', 'Counter');
  pushStat(bruteBonusesPct.comboPct, 'Combo', 'Combo');
  pushStat(bruteBonusesPct.accuracyPct, 'Precisión', 'Accuracy');
  pushStat(bruteBonusesPct.healingPct, 'Curaciones', 'Healing');

  const petEs: string[] = [];
  const petEn: string[] = [];

  if (petBonusesPct.hpPct) {
    petEs.push(`+${petBonusesPct.hpPct}% PV`);
    petEn.push(`+${petBonusesPct.hpPct}% HP`);
  }

  if (petBonusesPct.damagePct) {
    petEs.push(`+${petBonusesPct.damagePct}% daño`);
    petEn.push(`+${petBonusesPct.damagePct}% DMG`);
  }

  if (petBonusesPct.speedPct) {
    petEs.push(`+${petBonusesPct.speedPct}% vel.`);
    petEn.push(`+${petBonusesPct.speedPct}% SPD`);
  }

  if (petBonusesPct.agilityPct) {
    petEs.push(`+${petBonusesPct.agilityPct}% agi.`);
    petEn.push(`+${petBonusesPct.agilityPct}% AGI`);
  }

  return {
    es: petEs.length > 0 ? `${esParts.join(', ')} | Mascotas: ${petEs.join(', ')}` : esParts.join(', '),
    en: petEn.length > 0 ? `${enParts.join(', ')} | Pets: ${petEn.join(', ')}` : enParts.join(', '),
  };
};

type NodeLayoutSpec = {
  suffix: string;
  level: number;
  kind: PantheonGodNodeKind;
  branch: PantheonGodNodeBranch;
  angleOffsetDeg: number;
  radiusNorm: number;
  edges: readonly string[];
  milestoneRequiredCount?: number;
};

// Symmetrical 20-node radial layout: 2 well-spaced tactical branches (A vs B) converging at Lv 7, 14, and 20.
const NODE_LAYOUT_SPECS: readonly NodeLayoutSpec[] = [
  {
    suffix: 'a1',
    level: 1,
    kind: 'minor',
    branch: 'A',
    angleOffsetDeg: -13.0,
    radiusNorm: 0.30,
    edges: [],
  },
  {
    suffix: 'a2',
    level: 2,
    kind: 'minor',
    branch: 'A',
    angleOffsetDeg: -16.8,
    radiusNorm: 0.39,
    edges: ['a1'],
  },
  {
    suffix: 'a3',
    level: 3,
    kind: 'notable',
    branch: 'A',
    angleOffsetDeg: -13.5,
    radiusNorm: 0.48,
    edges: ['a2'],
  },
  {
    suffix: 'b1',
    level: 4,
    kind: 'minor',
    branch: 'B',
    angleOffsetDeg: 13.0,
    radiusNorm: 0.30,
    edges: [],
  },
  {
    suffix: 'b2',
    level: 5,
    kind: 'minor',
    branch: 'B',
    angleOffsetDeg: 16.8,
    radiusNorm: 0.39,
    edges: ['b1'],
  },
  {
    suffix: 'b3',
    level: 6,
    kind: 'notable',
    branch: 'B',
    angleOffsetDeg: 13.5,
    radiusNorm: 0.48,
    edges: ['b2'],
  },
  {
    suffix: 'm7',
    level: 7,
    kind: 'blue',
    branch: 'core',
    angleOffsetDeg: 0,
    radiusNorm: 0.50,
    edges: ['a3', 'b3'],
    milestoneRequiredCount: 6,
  },
  {
    suffix: 'a4',
    level: 8,
    kind: 'minor',
    branch: 'A',
    angleOffsetDeg: -12.8,
    radiusNorm: 0.57,
    edges: ['m7'],
  },
  {
    suffix: 'a5',
    level: 9,
    kind: 'minor',
    branch: 'A',
    angleOffsetDeg: -16.8,
    radiusNorm: 0.65,
    edges: ['a4'],
  },
  {
    suffix: 'a6',
    level: 10,
    kind: 'notable',
    branch: 'A',
    angleOffsetDeg: -12.8,
    radiusNorm: 0.73,
    edges: ['a5'],
  },
  {
    suffix: 'b4',
    level: 11,
    kind: 'minor',
    branch: 'B',
    angleOffsetDeg: 12.8,
    radiusNorm: 0.57,
    edges: ['m7'],
  },
  {
    suffix: 'b5',
    level: 12,
    kind: 'minor',
    branch: 'B',
    angleOffsetDeg: 16.8,
    radiusNorm: 0.65,
    edges: ['b4'],
  },
  {
    suffix: 'b6',
    level: 13,
    kind: 'notable',
    branch: 'B',
    angleOffsetDeg: 12.8,
    radiusNorm: 0.73,
    edges: ['b5'],
  },
  {
    suffix: 'm14',
    level: 14,
    kind: 'red',
    branch: 'core',
    angleOffsetDeg: 0,
    radiusNorm: 0.74,
    edges: ['a6', 'b6'],
    milestoneRequiredCount: 13,
  },
  {
    suffix: 'a7',
    level: 15,
    kind: 'minor',
    branch: 'A',
    angleOffsetDeg: -11.0,
    radiusNorm: 0.80,
    edges: ['m14'],
  },
  {
    suffix: 'a8',
    level: 16,
    kind: 'notable',
    branch: 'A',
    angleOffsetDeg: -10.2,
    radiusNorm: 0.87,
    edges: ['a7'],
  },
  {
    suffix: 'b7',
    level: 17,
    kind: 'minor',
    branch: 'B',
    angleOffsetDeg: 11.0,
    radiusNorm: 0.80,
    edges: ['m14'],
  },
  {
    suffix: 'b8',
    level: 18,
    kind: 'notable',
    branch: 'B',
    angleOffsetDeg: 10.2,
    radiusNorm: 0.87,
    edges: ['b7'],
  },
  {
    suffix: 'c19',
    level: 19,
    kind: 'notable',
    branch: 'core',
    angleOffsetDeg: 0,
    radiusNorm: 0.87,
    edges: ['a8', 'b8'],
  },
  {
    suffix: 'm20',
    level: 20,
    kind: 'gold',
    branch: 'core',
    angleOffsetDeg: 0,
    radiusNorm: 0.96,
    edges: ['c19'],
    milestoneRequiredCount: 19,
  },
];

type GodBlueprint = {
  id: GodName;
  name: PantheonLocalizedText;
  title: PantheonLocalizedText;
  lore: PantheonLocalizedText;
  color: string;
  accentColor: string;
  branchALabel: PantheonLocalizedText;
  branchBLabel: PantheonLocalizedText;
  branchABrute: (notable: boolean) => PantheonStatBonusPct;
  branchBBrute: (notable: boolean) => PantheonStatBonusPct;
  coreBrute: (tier: PantheonGodNodeKind) => PantheonStatBonusPct;
  nodeExtraBrute?: Partial<Record<string, PantheonStatBonusPct>>;
  stepPet: (branch: PantheonGodNodeBranch, notable: boolean) => PantheonPetBonusPct;
  skills: [
    PantheonDivineSkillDefinition,
    PantheonDivineSkillDefinition,
    PantheonDivineSkillDefinition,
  ];
  supreme: PantheonSupremeSkillDefinition;
};

const CORE_LABEL: PantheonLocalizedText = {
  es: 'Convergencia Divina',
  en: 'Divine Convergence',
};

const buildGodNodes = (blueprint: GodBlueprint): PantheonGodNodeDefinition[] => {
  const skillByLevel = new Map<number, PantheonDivineSkillDefinition>([
    [7, blueprint.skills[0]],
    [14, blueprint.skills[1]],
    [20, blueprint.skills[2]],
  ]);

  return NODE_LAYOUT_SPECS.map((spec) => {
    const id = `${blueprint.id}_${spec.suffix}`;
    const edges = spec.edges.map((parentSuffix) => `${blueprint.id}_${parentSuffix}`);
    const divineSkill = skillByLevel.get(spec.level);
    const isNotable = spec.kind !== 'minor';

    let bruteBonusesPct: PantheonStatBonusPct;
    let branchLabel: PantheonLocalizedText = CORE_LABEL;

    if (spec.branch === 'A') {
      bruteBonusesPct = { ...blueprint.branchABrute(isNotable) };
      branchLabel = blueprint.branchALabel;
    } else if (spec.branch === 'B') {
      bruteBonusesPct = { ...blueprint.branchBBrute(isNotable) };
      branchLabel = blueprint.branchBLabel;
    } else {
      bruteBonusesPct = { ...blueprint.coreBrute(spec.kind) };
    }

    const extraBrute = blueprint.nodeExtraBrute?.[spec.suffix];

    if (extraBrute) {
      const merged = emptyBruteBonuses();

      addBruteBonuses(merged, bruteBonusesPct);
      addBruteBonuses(merged, extraBrute);

      const cleaned: PantheonStatBonusPct = {};

      for (const key of Object.keys(merged) as (keyof PantheonStatBonusPct)[]) {
        if (merged[key] !== 0) {
          cleaned[key] = merged[key];
        }
      }

      bruteBonusesPct = cleaned;
    }

    const petBonusesPct = blueprint.stepPet(spec.branch, isNotable);
    const statSummary = formatNodeDesc(bruteBonusesPct, petBonusesPct);

    let name: PantheonLocalizedText;

    if (divineSkill) {
      name = divineSkill.name;
    } else if (spec.branch === 'A') {
      name = isNotable
        ? {
          es: `Maestría: ${blueprint.branchALabel.es}`,
          en: `${blueprint.branchALabel.en} Mastery`,
        }
        : {
          es: blueprint.branchALabel.es,
          en: blueprint.branchALabel.en,
        };
    } else if (spec.branch === 'B') {
      name = isNotable
        ? {
          es: `Maestría: ${blueprint.branchBLabel.es}`,
          en: `${blueprint.branchBLabel.en} Mastery`,
        }
        : {
          es: blueprint.branchBLabel.es,
          en: blueprint.branchBLabel.en,
        };
    } else {
      name = {
        es: `Sello de ${blueprint.name.es}`,
        en: `Seal of ${blueprint.name.en}`,
      };
    }

    return {
      id,
      level: spec.level,
      kind: spec.kind,
      branch: spec.branch,
      branchLabel,
      angleOffsetDeg: spec.angleOffsetDeg,
      radiusNorm: spec.radiusNorm,
      edges,
      ...(spec.milestoneRequiredCount !== undefined
        ? { milestoneRequiredCount: spec.milestoneRequiredCount }
        : {}),
      name,
      description: divineSkill
        ? {
          es: `${statSummary.es} · ${divineSkill.description.es}`,
          en: `${statSummary.en} · ${divineSkill.description.en}`,
        }
        : statSummary,
      bruteBonusesPct,
      petBonusesPct,
      ...(divineSkill ? { divineSkill } : {}),
    };
  });
};

const createGodDefinition = (blueprint: GodBlueprint): PantheonGodDefinition => ({
  id: blueprint.id,
  name: blueprint.name,
  title: blueprint.title,
  lore: blueprint.lore,
  color: blueprint.color,
  accentColor: blueprint.accentColor,
  branchALabel: blueprint.branchALabel,
  branchBLabel: blueprint.branchBLabel,
  nodes: buildGodNodes(blueprint),
  divineSkills: blueprint.skills,
  supremeSkill: blueprint.supreme,
});

export const PANTHEON_GODS_CATALOG: Record<GodName, PantheonGodDefinition> = {
  zeus: createGodDefinition({
    id: 'zeus',
    name: {
      es: 'Zeus',
      en: 'Zeus',
    },
    title: {
      es: 'Señor del Rayo',
      en: 'Lord of Thunder',
    },
    lore: {
      es: 'Sus truenos castigan al rival y paralizan sus reflejos por un turno.',
      en: 'His thunderbolts strike foes and paralyze their reflexes for a turn.',
    },
    color: '#1976D2',
    accentColor: '#64B5F6',
    branchALabel: {
      es: 'Tormenta Crítica',
      en: 'Critical Storm',
    },
    branchBLabel: {
      es: 'Control Eléctrico',
      en: 'Electric Control',
    },
    branchABrute: (notable) => ({
      critChancePct: notable ? 2 : 1,
      critDamagePct: notable ? 6 : 3,
    }),
    branchBBrute: (notable) => ({
      speedPct: notable ? 3 : 2,
      accuracyPct: notable ? 2 : 1,
    }),
    coreBrute: (kind) => ({
      speedPct: kind === 'gold' ? 5 : 3,
      critChancePct: kind === 'gold' ? 3 : 2,
      critDamagePct: kind === 'gold' ? 10 : 5,
    }),
    stepPet: (_branch, notable) => ({
      speedPct: notable ? 3 : 1,
      damagePct: notable ? 2 : 1,
    }),
    skills: [
      {
        id: 'zeus_storm_spark',
        god: 'zeus',
        tier: 'blue',
        unlockLevel: 7,
        name: {
          es: 'Chispa de Tormenta',
          en: 'Storm Spark',
        },
        description: {
          es: 'En cada ataque puedes descargar un rayo eléctrico adicional.',
          en: 'Every attack has a chance to call down a bonus lightning bolt.',
        },
      },
      {
        id: 'zeus_thunder_judgment',
        god: 'zeus',
        tier: 'red',
        unlockLevel: 14,
        name: {
          es: 'Juicio del Trueno',
          en: 'Thunder Judgment',
        },
        description: {
          es: 'Los rayos paralizan al rival durante 1 turno completo.',
          en: 'Lightning strikes paralyze the enemy for 1 full turn.',
        },
      },
      {
        id: 'zeus_olympus_avatar',
        god: 'zeus',
        tier: 'gold',
        unlockLevel: 20,
        name: {
          es: 'Avatar del Olimpo',
          en: 'Avatar of Olympus',
        },
        description: {
          es: 'Contraataque eléctrico al recibir golpes y sinergia total con mascotas.',
          en: 'Counter-lightning when struck and amplified pet lightning synergy.',
        },
      },
    ],
    supreme: {
      id: 'supreme_zeus_wrath',
      god: 'zeus',
      name: {
        es: 'Ira del Cielo Eterno',
        en: 'Wrath of the Eternal Sky',
      },
      description: {
        es: 'Rayos frecuentes con parálisis, +20% velocidad y +25% daño crítico.',
        en: 'Frequent paralyzing lightning bolts, +20% speed, and +25% crit damage.',
      },
      bruteBonusesPct: {
        speedPct: 20,
        critChancePct: 10,
        critDamagePct: 25,
      },
      petBonusesPct: {
        speedPct: 20,
        damagePct: 15,
      },
    },
  }),

  ares: createGodDefinition({
    id: 'ares',
    name: {
      es: 'Ares',
      en: 'Ares',
    },
    title: {
      es: 'Dios de la Guerra',
      en: 'God of War',
    },
    lore: {
      es: 'Cuanto más cerca de caer estás, más feroz se vuelve tu espada.',
      en: 'The closer you are to falling, the fiercer your blade becomes.',
    },
    color: '#C62828',
    accentColor: '#EF5350',
    branchALabel: {
      es: 'Carnicero',
      en: 'Butcher',
    },
    branchBLabel: {
      es: 'Desangrador',
      en: 'Bleeder',
    },
    branchABrute: (notable) => ({
      strengthPct: notable ? 4 : 2,
      critDamagePct: notable ? 4 : 2,
    }),
    branchBBrute: (notable) => ({
      comboPct: notable ? 2 : 1,
      strengthPct: notable ? 2 : 1,
    }),
    coreBrute: (kind) => ({
      strengthPct: kind === 'gold' ? 6 : 3,
      comboPct: kind === 'gold' ? 3 : 1,
    }),
    // Exactly +5% Agility and +5% Evasion across Ares's 20/20 path.
    nodeExtraBrute: {
      a3: { agilityPct: 1 },
      a6: { agilityPct: 1 },
      a8: { agilityPct: 1 },
      c19: { agilityPct: 1 },
      m20: { agilityPct: 1 },
      b3: { evasionPct: 1 },
      b6: { evasionPct: 1 },
      b8: { evasionPct: 1 },
      m7: { evasionPct: 1 },
      m14: { evasionPct: 1 },
    },
    stepPet: (_branch, notable) => ({
      damagePct: notable ? 4 : 2,
      hpPct: notable ? 2 : 1,
    }),
    skills: [
      {
        id: 'ares_blood_edge',
        god: 'ares',
        tier: 'blue',
        unlockLevel: 7,
        name: {
          es: 'Filo Sangriento',
          en: 'Blood Edge',
        },
        description: {
          es: 'Tus golpes aplican sangrado acumulable por turno.',
          en: 'Your strikes inflict stacking bleed damage each turn.',
        },
      },
      {
        id: 'ares_berserker_rage',
        god: 'ares',
        tier: 'red',
        unlockLevel: 14,
        name: {
          es: 'Furia Espartana',
          en: 'Spartan Fury',
        },
        description: {
          es: 'Hasta +35% de daño adicional cuanto menos PV tengas.',
          en: 'Up to +35% bonus damage as your HP drops.',
        },
      },
      {
        id: 'ares_warlord_frenzy',
        god: 'ares',
        tier: 'gold',
        unlockLevel: 20,
        name: {
          es: 'Frenesí del Señor de la Guerra',
          en: 'Warlord Frenzy',
        },
        description: {
          es: 'Sangrado reforzado para ti y tus mascotas.',
          en: 'Empowered bleed for you and your pets.',
        },
      },
    ],
    supreme: {
      id: 'supreme_ares_carnage',
      god: 'ares',
      name: {
        es: 'Grito de Guerra Olímpico',
        en: 'Olympic Warcry',
      },
      description: {
        es: 'Furia devastadora a baja vida, +25% fuerza y sangrado letal.',
        en: 'Devastating low-HP fury, +25% strength, and lethal bleeding.',
      },
      bruteBonusesPct: {
        strengthPct: 25,
        comboPct: 8,
        critDamagePct: 20,
      },
      petBonusesPct: {
        damagePct: 25,
        hpPct: 10,
      },
    },
  }),

  gaia: createGodDefinition({
    id: 'gaia',
    name: {
      es: 'Gaia',
      en: 'Gaia',
    },
    title: {
      es: 'Madre Tierra',
      en: 'Mother Earth',
    },
    lore: {
      es: 'Vitalidad ancestral, piel de roble y raíces que sostienen la manada.',
      en: 'Ancient vitality, oak-bark resilience, and roots that nourish your pack.',
    },
    color: '#2E7D32',
    accentColor: '#66BB6A',
    branchALabel: {
      es: 'Coloso',
      en: 'Colossus',
    },
    branchBLabel: {
      es: 'Corteza',
      en: 'Bark',
    },
    branchABrute: (notable) => ({
      hpPct: notable ? 5 : 3,
    }),
    branchBBrute: (notable) => ({
      armorPct: notable ? 3 : 2,
      hpPct: notable ? 2 : 1,
    }),
    coreBrute: (kind) => ({
      hpPct: kind === 'gold' ? 7 : 4,
      armorPct: kind === 'gold' ? 4 : 2,
    }),
    // 4 distinct nodes granting +1% Healing each (+4% total, stacking with Gaia's Aura).
    nodeExtraBrute: {
      b3: { healingPct: 1 },
      b6: { healingPct: 1 },
      b8: { healingPct: 1 },
      m20: { healingPct: 1 },
    },
    stepPet: (_branch, notable) => ({
      hpPct: notable ? 5 : 2,
      damagePct: notable ? 1 : 0,
    }),
    skills: [
      {
        id: 'gaia_bark_ward',
        god: 'gaia',
        tier: 'blue',
        unlockLevel: 7,
        name: {
          es: 'Corteza Viva',
          en: 'Living Bark',
        },
        description: {
          es: 'En cada intercambio curas +10% del daño recibido y +15% del daño infligido.',
          en: 'Every exchange heals 10% of damage taken and 15% of damage dealt.',
        },
      },
      {
        id: 'gaia_earth_roots',
        god: 'gaia',
        tier: 'red',
        unlockLevel: 14,
        name: {
          es: 'Raíces Primordiales',
          en: 'Primordial Roots',
        },
        description: {
          es: 'Raíces espinosas brotan bajo el rival, dañan y reducen su evasión y velocidad.',
          en: 'Thorny roots erupt beneath the foe, dealing damage and slowing them.',
        },
      },
      {
        id: 'gaia_titan_heart',
        god: 'gaia',
        tier: 'gold',
        unlockLevel: 20,
        name: {
          es: 'Corazón de Titán',
          en: 'Heart of the Titan',
        },
        description: {
          es: 'Fortaleza natural masiva compartida con tus mascotas.',
          en: 'Massive natural fortitude shared with all your pets.',
        },
      },
    ],
    supreme: {
      id: 'supreme_gaia_worldtree',
      god: 'gaia',
      name: {
        es: 'Égida de la Madre Tierra',
        en: 'Aegis of Mother Earth',
      },
      description: {
        es: '+30% PV, +15% armadura y tus mascotas se vuelven casi indestructibles.',
        en: '+30% HP, +15% armor, and dramatically tougher pets.',
      },
      bruteBonusesPct: {
        hpPct: 30,
        armorPct: 15,
      },
      petBonusesPct: {
        hpPct: 35,
        damagePct: 10,
      },
    },
  }),

  apollo: createGodDefinition({
    id: 'apollo',
    name: {
      es: 'Apolo',
      en: 'Apollo',
    },
    title: {
      es: 'Heraldo Solar',
      en: 'Solar Herald',
    },
    lore: {
      es: 'Luz curativa al inicio de cada turno y golpes precisos como el mediodía.',
      en: 'Healing light at the start of every turn and strikes as exact as noon.',
    },
    color: '#D4A017',
    accentColor: '#FFD54F',
    branchALabel: {
      es: 'Llama Solar',
      en: 'Solar Flame',
    },
    branchBLabel: {
      es: 'Luz Sanadora',
      en: 'Healing Light',
    },
    branchABrute: (notable) => ({
      accuracyPct: notable ? 3 : 1,
      strengthPct: notable ? 2 : 1,
    }),
    branchBBrute: (notable) => ({
      hpPct: notable ? 3 : 2,
      speedPct: notable ? 2 : 1,
    }),
    coreBrute: (kind) => ({
      accuracyPct: kind === 'gold' ? 4 : 2,
      hpPct: kind === 'gold' ? 5 : 3,
      speedPct: kind === 'gold' ? 3 : 1,
    }),
    stepPet: (_branch, notable) => ({
      hpPct: notable ? 3 : 1,
      agilityPct: notable ? 2 : 1,
    }),
    skills: [
      {
        id: 'apollo_sun_grace',
        god: 'apollo',
        tier: 'blue',
        unlockLevel: 7,
        name: {
          es: 'Gracia Solar',
          en: 'Solar Grace',
        },
        description: {
          es: 'Regeneras un 2.5% de tus PV al inicio de cada turno.',
          en: 'Regenerate 2.5% of max HP at the start of each turn.',
        },
      },
      {
        id: 'apollo_solar_flare',
        god: 'apollo',
        tier: 'red',
        unlockLevel: 14,
        name: {
          es: 'Destello Cegador',
          en: 'Blinding Flare',
        },
        description: {
          es: 'Aumenta tu precisión y complica la evasión enemiga.',
          en: 'Boosts accuracy and disrupts enemy evasion.',
        },
      },
      {
        id: 'apollo_phoenix_radiance',
        god: 'apollo',
        tier: 'gold',
        unlockLevel: 20,
        name: {
          es: 'Rayo de Luz Solar',
          en: 'Solar Light Beam',
        },
        description: {
          es: 'Cada ataque puede invocar un rayo solar (+2% daño) y cura un +5% del daño causado.',
          en: 'Every attack can call a solar beam (+2% damage) and heals 5% of damage dealt.',
        },
      },
    ],
    supreme: {
      id: 'supreme_apollo_supernova',
      god: 'apollo',
      name: {
        es: 'Cenizas del Fénix',
        en: 'Ashes of the Phoenix',
      },
      description: {
        es: 'Regeneración solar superior, +20% PV y +15% precisión absoluta.',
        en: 'Superior solar regeneration, +20% HP, and +15% absolute accuracy.',
      },
      bruteBonusesPct: {
        hpPct: 20,
        accuracyPct: 15,
        speedPct: 12,
      },
      petBonusesPct: {
        hpPct: 20,
        speedPct: 15,
      },
    },
  }),

  hades: createGodDefinition({
    id: 'hades',
    name: {
      es: 'Hades',
      en: 'Hades',
    },
    title: {
      es: 'Señor del Inframundo',
      en: 'Lord of the Underworld',
    },
    lore: {
      es: 'El veneno del Estigia drena la fuerza vital de quien ose enfrentarte.',
      en: 'Stygian venom drains the life force of all who dare oppose you.',
    },
    color: '#6A1B9A',
    accentColor: '#BA68C8',
    branchALabel: {
      es: 'Plaga del Estigia',
      en: 'Stygian Plague',
    },
    branchBLabel: {
      es: 'Cosecha de Almas',
      en: 'Soul Harvest',
    },
    branchABrute: (notable) => ({
      agilityPct: notable ? 3 : 2,
      speedPct: notable ? 2 : 1,
    }),
    branchBBrute: (notable) => ({
      critChancePct: notable ? 2 : 1,
      strengthPct: notable ? 3 : 1,
    }),
    coreBrute: (kind) => ({
      strengthPct: kind === 'gold' ? 4 : 2,
      agilityPct: kind === 'gold' ? 4 : 2,
      critChancePct: kind === 'gold' ? 3 : 1,
    }),
    stepPet: (_branch, notable) => ({
      damagePct: notable ? 3 : 2,
      agilityPct: notable ? 2 : 1,
    }),
    skills: [
      {
        id: 'hades_styx_toxin',
        god: 'hades',
        tier: 'blue',
        unlockLevel: 7,
        name: {
          es: 'Toxina del Estigia',
          en: 'Styx Toxin',
        },
        description: {
          es: 'Tus impactos envenenan al enemigo durante 2 turnos.',
          en: 'Your hits poison the enemy for 2 turns.',
        },
      },
      {
        id: 'hades_soul_siphon',
        god: 'hades',
        tier: 'red',
        unlockLevel: 14,
        name: {
          es: 'Sifón de Almas',
          en: 'Soul Siphon',
        },
        description: {
          es: 'El daño de veneno te cura un 50% de lo infligido.',
          en: 'Poison damage heals you for 50% of the damage dealt.',
        },
      },
      {
        id: 'hades_underworld_lord',
        god: 'hades',
        tier: 'gold',
        unlockLevel: 20,
        name: {
          es: 'Llamas del Inframundo',
          en: 'Flames of the Underworld',
        },
        description: {
          es: 'Fuego infernal al atacar que daña y debilita al rival (+20% vs envenenados).',
          en: 'Hellfire on attack damages and weakens the foe (+20% vs poisoned).',
        },
      },
    ],
    supreme: {
      id: 'supreme_hades_reaper',
      god: 'hades',
      name: {
        es: 'Pacto del Inframundo',
        en: 'Pact of the Underworld',
      },
      description: {
        es: 'Veneno prolongado de 3 turnos con drenaje letal y +20% agilidad.',
        en: 'Extended 3-turn poison with lethal life drain and +20% agility.',
      },
      bruteBonusesPct: {
        agilityPct: 20,
        critChancePct: 8,
        strengthPct: 15,
      },
      petBonusesPct: {
        damagePct: 20,
        agilityPct: 15,
      },
    },
  }),

  athena: createGodDefinition({
    id: 'athena',
    name: {
      es: 'Atenea',
      en: 'Athena',
    },
    title: {
      es: 'Guardiana de la Égida',
      en: 'Guardian of the Aegis',
    },
    lore: {
      es: 'Su escudo sagrado desvía los golpes letales y responde con disciplina.',
      en: 'Her sacred shield deflects lethal blows and answers with discipline.',
    },
    color: '#00838F',
    accentColor: '#4DD0E1',
    branchALabel: {
      es: 'Muralla',
      en: 'Bulwark',
    },
    branchBLabel: {
      es: 'Estratega',
      en: 'Strategist',
    },
    branchABrute: (notable) => ({
      blockPct: notable ? 3 : 1,
      armorPct: notable ? 2 : 1,
    }),
    branchBBrute: (notable) => ({
      counterPct: notable ? 3 : 1,
      accuracyPct: notable ? 2 : 1,
    }),
    coreBrute: (kind) => ({
      blockPct: kind === 'gold' ? 4 : 2,
      armorPct: kind === 'gold' ? 3 : 2,
      counterPct: kind === 'gold' ? 3 : 1,
    }),
    stepPet: (_branch, notable) => ({
      hpPct: notable ? 3 : 1,
      damagePct: notable ? 2 : 1,
    }),
    skills: [
      {
        id: 'athena_aegis_barrier',
        god: 'athena',
        tier: 'blue',
        unlockLevel: 7,
        name: {
          es: 'Barrera de la Égida',
          en: 'Aegis Barrier',
        },
        description: {
          es: 'Un escudo divino absorbe el 45% del primer golpe fuerte.',
          en: 'A divine shield absorbs 45% of the first heavy hit.',
        },
      },
      {
        id: 'athena_tactical_riposte',
        god: 'athena',
        tier: 'red',
        unlockLevel: 14,
        name: {
          es: 'Respuesta Táctica',
          en: 'Tactical Riposte',
        },
        description: {
          es: 'El Escudo Divino se recarga cada 3 turnos durante el combate.',
          en: 'The Divine Shield recharges every 3 turns during combat.',
        },
      },
      {
        id: 'athena_divine_bastion',
        god: 'athena',
        tier: 'gold',
        unlockLevel: 20,
        name: {
          es: 'Bastión Inquebrantable',
          en: 'Unbreakable Bastion',
        },
        description: {
          es: 'El escudo absorbe el 60% de daño.',
          en: 'The shield absorbs 60% of damage.',
        },
      },
    ],
    supreme: {
      id: 'supreme_athena_invictus',
      god: 'athena',
      name: {
        es: 'Sabiduría de la Guerra',
        en: 'Wisdom of War',
      },
      description: {
        es: 'Escudo divino casi constante (75% absorción), +15% bloqueo y contraataque.',
        en: 'Frequent divine shield (75% absorption), +15% block, and counter.',
      },
      bruteBonusesPct: {
        blockPct: 15,
        armorPct: 15,
        counterPct: 12,
      },
      petBonusesPct: {
        hpPct: 20,
        damagePct: 15,
      },
    },
  }),

  poseidon: createGodDefinition({
    id: 'poseidon',
    name: {
      es: 'Poseidón',
      en: 'Poseidon',
    },
    title: {
      es: 'Soberano de las Mareas',
      en: 'Sovereign of the Tides',
    },
    lore: {
      es: 'Fluye como el océano: esquiva con gracia y devuelve olas implacables.',
      en: 'Flow like the ocean: evade with grace and answer with relentless waves.',
    },
    color: '#0277BD',
    accentColor: '#26C6DA',
    branchALabel: {
      es: 'Marea Veloz',
      en: 'Swift Tide',
    },
    branchBLabel: {
      es: 'Oleaje Brutal',
      en: 'Brutal Surge',
    },
    branchABrute: (notable) => ({
      agilityPct: notable ? 3 : 2,
      evasionPct: notable ? 2 : 1,
    }),
    branchBBrute: (notable) => ({
      speedPct: notable ? 3 : 1,
      comboPct: notable ? 2 : 1,
    }),
    coreBrute: (kind) => ({
      agilityPct: kind === 'gold' ? 5 : 3,
      evasionPct: kind === 'gold' ? 3 : 1,
      comboPct: kind === 'gold' ? 3 : 1,
    }),
    stepPet: (_branch, notable) => ({
      agilityPct: notable ? 4 : 2,
      speedPct: notable ? 3 : 1,
    }),
    skills: [
      {
        id: 'poseidon_riptide',
        god: 'poseidon',
        tier: 'blue',
        unlockLevel: 7,
        name: {
          es: 'Corriente de Resaca',
          en: 'Riptide Current',
        },
        description: {
          es: 'Probabilidad de contraataque de marea al esquivar o recibir daño.',
          en: 'Chance to launch a tidal counterattack when evading or struck.',
        },
      },
      {
        id: 'poseidon_crushing_wave',
        god: 'poseidon',
        tier: 'red',
        unlockLevel: 14,
        name: {
          es: 'Ola Demoledora',
          en: 'Crushing Wave',
        },
        description: {
          es: 'Los golpes de marea retrasan la iniciativa del oponente.',
          en: 'Tidal strikes push back the opponent initiative.',
        },
      },
      {
        id: 'poseidon_maelstrom_king',
        god: 'poseidon',
        tier: 'gold',
        unlockLevel: 20,
        name: {
          es: 'Ola Abisal',
          en: 'Abyssal Tsunami',
        },
        description: {
          es: 'Desata un tsunami que golpea simultáneamente a todos los enemigos vivos.',
          en: 'Unleashes a tsunami hitting all living enemies simultaneously.',
        },
      },
    ],
    supreme: {
      id: 'supreme_poseidon_leviathan',
      god: 'poseidon',
      name: {
        es: 'Tsunami Abisal',
        en: 'Abyssal Tsunami',
      },
      description: {
        es: 'Contraataque oceánico devastador, +20% agilidad y dominio de iniciativa.',
        en: 'Devastating oceanic counter, +20% agility, and initiative dominance.',
      },
      bruteBonusesPct: {
        agilityPct: 20,
        comboPct: 12,
        speedPct: 15,
      },
      petBonusesPct: {
        agilityPct: 20,
        speedPct: 20,
      },
    },
  }),
};

export const PANTHEON_SUPREME_SKILLS: readonly PantheonSupremeSkillDefinition[] = (
  PANTHEON_GOD_ORDER.map((god) => PANTHEON_GODS_CATALOG[god].supremeSkill)
);

export const findSupremeSkillById = (
  id: string | null | undefined,
): PantheonSupremeSkillDefinition | null => {
  if (!id) {
    return null;
  }

  return PANTHEON_SUPREME_SKILLS.find((skill) => skill.id === id) ?? null;
};

/**
 * Total divine points granted by character level:
 * - Level < 50: 0
 * - Level 50: 1 point (immediate unlock)
 * - Level 50..999: ~1 point every 6.8 levels, capped at 40
 * - Level 1000: 40 points (completes at most 2 Gods x 20 nodes)
 */
export const getTotalDivinePointsForLevel = (level: number): number => {
  if (!Number.isFinite(level) || level < PANTHEON_GOD_UNLOCK_LEVEL) {
    return 0;
  }

  const floored = Math.floor(level);

  if (floored >= PANTHEON_SUPREME_LEVEL) {
    return PANTHEON_MAX_DIVINE_POINTS;
  }

  return Math.min(
    PANTHEON_MAX_DIVINE_POINTS,
    1 + Math.floor((floored - PANTHEON_GOD_UNLOCK_LEVEL) / 6.8),
  );
};

export const getAllGodNodeIds = (god: GodName): string[] => (
  PANTHEON_GODS_CATALOG[god].nodes.map((node) => node.id)
);

/**
 * Normalizes a God's unlocked node list and backfills legacy rows whose numeric
 * `level` predates the `unlockedNodeIds` graph column.
 */
export const resolveUnlockedGodNodeIds = (
  god: GodName,
  level: number,
  unlockedNodeIds?: readonly string[],
): string[] => {
  const definition = PANTHEON_GODS_CATALOG[god];
  const validIds = new Set(definition.nodes.map((node) => node.id));
  const result: string[] = [];
  const seen = new Set<string>();

  if (unlockedNodeIds) {
    for (const rawId of unlockedNodeIds) {
      if (validIds.has(rawId) && !seen.has(rawId)) {
        seen.add(rawId);
        result.push(rawId);
      }
    }
  }

  const clampedLevel = Math.max(0, Math.min(PANTHEON_GOD_MAX_TREE_LEVEL, Math.floor(level)));

  if (result.length < clampedLevel) {
    for (const node of definition.nodes) {
      if (result.length >= clampedLevel) {
        break;
      }

      if (!seen.has(node.id)) {
        seen.add(node.id);
        result.push(node.id);
      }
    }
  }

  return result;
};

/**
 * Authoritative graph connectivity and milestone validation (Blue 7, Red 14, Gold 20).
 */
export const canUnlockGodNode = (
  god: GodName,
  unlockedNodeIds: readonly string[],
  nodeId: string,
): { ok: boolean; reason?: string } => {
  const definition = PANTHEON_GODS_CATALOG[god];
  const node = definition.nodes.find((entry) => entry.id === nodeId);

  if (!node) {
    return {
      ok: false,
      reason: `Node ${nodeId} does not belong to ${god}`,
    };
  }

  const unlockedSet = new Set(unlockedNodeIds);

  if (unlockedSet.has(nodeId)) {
    return {
      ok: false,
      reason: `Node ${nodeId} is already unlocked`,
    };
  }

  const hasParent = node.edges.length === 0
    || node.edges.some((parentId) => unlockedSet.has(parentId));

  if (!hasParent) {
    return {
      ok: false,
      reason: `Node ${nodeId} is not connected to an unlocked parent node`,
    };
  }

  if (
    node.milestoneRequiredCount !== undefined
    && unlockedSet.size < node.milestoneRequiredCount
  ) {
    return {
      ok: false,
      reason: `Node ${nodeId} requires ${node.milestoneRequiredCount} unlocked nodes in ${god}`,
    };
  }

  return { ok: true };
};

export const getNextAutoUnlockableGodNode = (
  god: GodName,
  unlockedNodeIds: readonly string[],
): PantheonGodNodeDefinition | null => {
  const definition = PANTHEON_GODS_CATALOG[god];

  for (const node of definition.nodes) {
    if (canUnlockGodNode(god, unlockedNodeIds, node.id).ok) {
      return node;
    }
  }

  return null;
};

export const getGodProgressLevelsMap = (
  rows: readonly Pick<BruteGodProgressDTO, 'god' | 'level'>[] | undefined,
): Partial<Record<GodName, number>> => {
  const levels: Partial<Record<GodName, number>> = {};

  if (!rows) {
    return levels;
  }

  for (const row of rows) {
    levels[row.god] = Math.max(0, Math.min(PANTHEON_GOD_MAX_TREE_LEVEL, Math.floor(row.level)));
  }

  return levels;
};

export const getGodUnlockedNodesMap = (
  rows: readonly Pick<BruteGodProgressDTO, 'god' | 'level' | 'unlockedNodeIds'>[] | undefined,
): Partial<Record<GodName, string[]>> => {
  const map: Partial<Record<GodName, string[]>> = {};

  if (!rows) {
    return map;
  }

  for (const row of rows) {
    map[row.god] = resolveUnlockedGodNodeIds(row.god, row.level, row.unlockedNodeIds);
  }

  return map;
};

export const aggregatePantheonGodBonuses = (
  godLevels: Partial<Record<GodName, number>>,
  options: {
    isGodState?: boolean;
    isFallenGod?: boolean;
    supremeSkill?: string | null;
    godUnlockedNodes?: Partial<Record<GodName, string[]>>;
  } = {},
): PantheonAggregatedBonuses => {
  const bruteBonusesPct = emptyBruteBonuses();
  const petBonusesPct = emptyPetBonuses();
  const unlockedSkills: PantheonDivineSkillDefinition[] = [];
  const unlockedSkillIds: string[] = [];

  let countedGods = 0;

  for (const god of PANTHEON_GOD_ORDER) {
    const level = Math.max(
      0,
      Math.min(PANTHEON_GOD_MAX_TREE_LEVEL, Math.floor(godLevels[god] ?? 0)),
    );

    const unlockedIds = resolveUnlockedGodNodeIds(
      god,
      level,
      options.godUnlockedNodes?.[god],
    );

    if (unlockedIds.length === 0) {
      continue;
    }

    if (countedGods >= PANTHEON_MAX_GODS_PER_BRUTE) {
      break;
    }

    countedGods += 1;

    const unlockedSet = new Set(unlockedIds);
    const definition = PANTHEON_GODS_CATALOG[god];

    for (const node of definition.nodes) {
      if (!unlockedSet.has(node.id)) {
        continue;
      }

      addBruteBonuses(bruteBonusesPct, node.bruteBonusesPct);
      addPetBonuses(petBonusesPct, node.petBonusesPct);

      if (node.divineSkill) {
        unlockedSkills.push(node.divineSkill);
        unlockedSkillIds.push(node.divineSkill.id);
      }
    }
  }

  const shiningArmorActive = Boolean(options.isGodState && !options.isFallenGod);
  const activeSupreme = shiningArmorActive ? findSupremeSkillById(options.supremeSkill) : null;

  if (shiningArmorActive) {
    // Divine Ascension Blessing baseline (VP-5): +40% HP, +35% STR/AGI/SPD, +10% Armor.
    addBruteBonuses(bruteBonusesPct, {
      hpPct: 40,
      strengthPct: 35,
      agilityPct: 35,
      speedPct: 35,
      armorPct: 10,
    });
    addPetBonuses(petBonusesPct, {
      hpPct: 15,
      damagePct: 15,
      speedPct: 10,
      agilityPct: 10,
    });
  }

  if (activeSupreme) {
    addBruteBonuses(bruteBonusesPct, activeSupreme.bruteBonusesPct);
    addPetBonuses(petBonusesPct, activeSupreme.petBonusesPct);
  }

  return {
    bruteBonusesPct,
    petBonusesPct,
    unlockedSkills,
    unlockedSkillIds,
    shiningArmorActive,
    activeSupreme,
  };
};
