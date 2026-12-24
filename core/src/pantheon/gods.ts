import { GodName } from '@labrute/prisma';

export const PANTHEON_GOD_UNLOCK_LEVEL = 50;

export const PANTHEON_GOD_MAX_TREE_LEVEL = 20;

export const PANTHEON_GODS_COUNT = 7;

export const PANTHEON_TOTAL_GOD_NODES = PANTHEON_GODS_COUNT * PANTHEON_GOD_MAX_TREE_LEVEL;

export const PANTHEON_SUPREME_LEVEL = 1000;

export const PANTHEON_FALLEN_GOD_INACTIVITY_DAYS = 14;

export const PANTHEON_FALLEN_GOD_INACTIVITY_MS = (
  PANTHEON_FALLEN_GOD_INACTIVITY_DAYS * 24 * 60 * 60 * 1000
);

export const PANTHEON_FALLEN_GOD_RITUAL_WINS = 5;

export const PANTHEON_GOD_ORDER: readonly GodName[] = [
  GodName.zeus,
  GodName.ares,
  GodName.gaia,
  GodName.apollo,
  GodName.hades,
  GodName.athena,
  GodName.poseidon,
] as const;

export type PantheonDivineSkillTier = 'blue' | 'red' | 'gold';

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
  level: number;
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
  bonuses: PantheonAggregatedBonuses;
};

export type PantheonDivineVfx =
  | 'zeusLightning'
  | 'poison'
  | 'aresBleed'
  | 'aresFury'
  | 'poseidonWave'
  | 'apolloFlare'
  | 'athenaShield'
  | 'apolloSun'
  | 'bloodlust'
  | 'gaiaRoots'
  | 'hadesSiphon'
  | 'paralysisEnd';

export type BrutePantheonCombatProfile = {
  activeGod: GodName | null;
  godLevels: Partial<Record<GodName, number>>;
  supremeSkill: string | null;
  isGodState: boolean;
  isFallenGod: boolean;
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

type GodBlueprint = {
  id: GodName;
  name: PantheonLocalizedText;
  title: PantheonLocalizedText;
  lore: PantheonLocalizedText;
  color: string;
  accentColor: string;
  stepBrute: (level: number, milestone: boolean) => PantheonStatBonusPct;
  stepPet: (level: number, milestone: boolean) => PantheonPetBonusPct;
  skills: [
    PantheonDivineSkillDefinition,
    PantheonDivineSkillDefinition,
    PantheonDivineSkillDefinition,
  ];
  supreme: PantheonSupremeSkillDefinition;
};

const buildGodNodes = (blueprint: GodBlueprint): PantheonGodNodeDefinition[] => {
  const skillByLevel = new Map<number, PantheonDivineSkillDefinition>([
    [7, blueprint.skills[0]],
    [14, blueprint.skills[1]],
    [20, blueprint.skills[2]],
  ]);

  const nodes: PantheonGodNodeDefinition[] = [];

  for (let level = 1; level <= PANTHEON_GOD_MAX_TREE_LEVEL; level++) {
    const divineSkill = skillByLevel.get(level);
    const milestone = Boolean(divineSkill);
    const bruteBonusesPct = blueprint.stepBrute(level, milestone);
    const petBonusesPct = blueprint.stepPet(level, milestone);
    const statSummary = formatNodeDesc(bruteBonusesPct, petBonusesPct);

    nodes.push({
      level,
      name: divineSkill
        ? divineSkill.name
        : {
          es: `${blueprint.name.es} — Grado ${level}`,
          en: `${blueprint.name.en} — Rank ${level}`,
        },
      description: divineSkill
        ? {
          es: `${statSummary.es} · ${divineSkill.description.es}`,
          en: `${statSummary.en} · ${divineSkill.description.en}`,
        }
        : statSummary,
      bruteBonusesPct,
      petBonusesPct,
      divineSkill,
    });
  }

  return nodes;
};

const createGodDefinition = (blueprint: GodBlueprint): PantheonGodDefinition => ({
  id: blueprint.id,
  name: blueprint.name,
  title: blueprint.title,
  lore: blueprint.lore,
  color: blueprint.color,
  accentColor: blueprint.accentColor,
  nodes: buildGodNodes(blueprint),
  divineSkills: blueprint.skills,
  supremeSkill: blueprint.supreme,
});

export const PANTHEON_GODS_CATALOG: Record<GodName, PantheonGodDefinition> = {
  [GodName.zeus]: createGodDefinition({
    id: GodName.zeus,
    name: {
      es: 'Zeus',
      en: 'Zeus',
    },
    title: {
      es: 'Señor del Trueno',
      en: 'Lord of Thunder',
    },
    lore: {
      es: 'Gobierna los cielos con rayos implacables que paralizan a sus enemigos y aceleran a toda su manada.',
      en: 'Commands the skies with relentless lightning that paralyzes foes and electrifies your pack.',
    },
    color: '#29B6F6',
    accentColor: '#0288D1',
    stepBrute: (_lvl, milestone) => ({
      speedPct: milestone ? 4 : 2,
      critChancePct: milestone ? 3 : 1,
      critDamagePct: milestone ? 5 : 2,
    }),
    stepPet: (_lvl, milestone) => ({
      speedPct: milestone ? 4 : 2,
      damagePct: milestone ? 3 : 1,
    }),
    skills: [
      {
        id: 'zeus_storm_spark',
        god: GodName.zeus,
        tier: 'blue',
        unlockLevel: 7,
        name: {
          es: 'Chispa de Tormenta',
          en: 'Storm Spark',
        },
        description: {
          es: 'Probabilidad de descarga eléctrica al golpear y mayor velocidad para tus mascotas.',
          en: 'Chance to unleash a lightning spark on hit and grants faster pets.',
        },
      },
      {
        id: 'zeus_thunder_judgment',
        god: GodName.zeus,
        tier: 'red',
        unlockLevel: 14,
        name: {
          es: 'Juicio del Trueno',
          en: 'Thunder Judgment',
        },
        description: {
          es: 'Descarga un rayo celestial que paraliza al enemigo durante 1 turno.',
          en: 'Calls a celestial bolt that paralyzes the enemy for 1 turn.',
        },
      },
      {
        id: 'zeus_olympus_avatar',
        god: GodName.zeus,
        tier: 'gold',
        unlockLevel: 20,
        name: {
          es: 'Avatar del Olimpo',
          en: 'Avatar of Olympus',
        },
        description: {
          es: 'Sobrecarga crítica y contra-rayo al recibir ataques directos.',
          en: 'Critical overload and counter-lightning when struck.',
        },
      },
    ],
    supreme: {
      id: 'supreme_zeus_wrath',
      god: GodName.zeus,
      name: {
        es: 'Ira del Cielo Eterno',
        en: 'Wrath of the Eternal Sky',
      },
      description: {
        es: 'Alta frecuencia de rayos paralizantes de 1 turno, +20% velocidad y +25% daño crítico divino.',
        en: 'High frequency 1-turn paralyzing lightning, +20% speed, and +25% divine crit damage.',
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

  [GodName.ares]: createGodDefinition({
    id: GodName.ares,
    name: {
      es: 'Ares',
      en: 'Ares',
    },
    title: {
      es: 'Dios de la Carnicería',
      en: 'God of Carnage',
    },
    lore: {
      es: 'Desata sangrado acumulable y furia salvaje cuanto más cerca está la muerte.',
      en: 'Unleashes stacking bleed and savage fury the closer defeat draws.',
    },
    color: '#EF5350',
    accentColor: '#C62828',
    stepBrute: (_lvl, milestone) => ({
      strengthPct: milestone ? 4 : 2,
      critDamagePct: milestone ? 5 : 2,
      comboPct: milestone ? 2 : 1,
    }),
    stepPet: (_lvl, milestone) => ({
      damagePct: milestone ? 4 : 2,
      hpPct: milestone ? 2 : 1,
    }),
    skills: [
      {
        id: 'ares_blood_edge',
        god: GodName.ares,
        tier: 'blue',
        unlockLevel: 7,
        name: {
          es: 'Filo Sangriento',
          en: 'Blood Edge',
        },
        description: {
          es: 'Tus golpes aplican sangrado acumulable hasta 4 cargas.',
          en: 'Your strikes apply stacking bleed up to 4 charges.',
        },
      },
      {
        id: 'ares_berserker_rage',
        god: GodName.ares,
        tier: 'red',
        unlockLevel: 14,
        name: {
          es: 'Furia Espartana',
          en: 'Spartan Fury',
        },
        description: {
          es: 'Aumenta el daño del bruto y sus mascotas cuanto menos vida tengan.',
          en: 'Boosts brute and pet damage as health drops.',
        },
      },
      {
        id: 'ares_warlord_frenzy',
        god: GodName.ares,
        tier: 'gold',
        unlockLevel: 20,
        name: {
          es: 'Frenesí del Señor de la Guerra',
          en: 'Warlord Frenzy',
        },
        description: {
          es: 'Sangrado profundo y combos devastadores en el clímax de la batalla.',
          en: 'Deep bleed and devastating combos at battle climax.',
        },
      },
    ],
    supreme: {
      id: 'supreme_ares_carnage',
      god: GodName.ares,
      name: {
        es: 'Hecatombe Inmortal',
        en: 'Immortal Carnage',
      },
      description: {
        es: 'Furia máxima, +25% fuerza y sangrado letal en cada golpe.',
        en: 'Maximum fury, +25% strength, and lethal bleed on every strike.',
      },
      bruteBonusesPct: {
        strengthPct: 25,
        critDamagePct: 25,
        comboPct: 10,
      },
      petBonusesPct: {
        damagePct: 25,
        hpPct: 10,
      },
    },
  }),

  [GodName.gaia]: createGodDefinition({
    id: GodName.gaia,
    name: {
      es: 'Gaia',
      en: 'Gaia',
    },
    title: {
      es: 'Madre Primordial',
      en: 'Primordial Mother',
    },
    lore: {
      es: 'Fortalece el cuerpo como la montaña y protege a cada mascota con raíces inquebrantables.',
      en: 'Hardens the body like stone and shields every pet with unbreakable roots.',
    },
    color: '#66BB6A',
    accentColor: '#2E7D32',
    stepBrute: (_lvl, milestone) => ({
      hpPct: milestone ? 5 : 2,
      armorPct: milestone ? 2 : 1,
    }),
    stepPet: (_lvl, milestone) => ({
      hpPct: milestone ? 5 : 2,
      damagePct: milestone ? 2 : 1,
    }),
    skills: [
      {
        id: 'gaia_bark_ward',
        god: GodName.gaia,
        tier: 'blue',
        unlockLevel: 7,
        name: {
          es: 'Corteza Viva',
          en: 'Living Bark',
        },
        description: {
          es: 'Reduce porcentualmente el daño recibido por tu bruto y tus mascotas.',
          en: 'Reduces percentage damage taken by your brute and pets.',
        },
      },
      {
        id: 'gaia_earth_roots',
        god: GodName.gaia,
        tier: 'red',
        unlockLevel: 14,
        name: {
          es: 'Raíces Primordiales',
          en: 'Primordial Roots',
        },
        description: {
          es: 'Aporta resistencia ante aturdimientos y regeneración terrestre.',
          en: 'Grants stun resistance and earthy regeneration.',
        },
      },
      {
        id: 'gaia_titan_heart',
        god: GodName.gaia,
        tier: 'gold',
        unlockLevel: 20,
        name: {
          es: 'Corazón de Titán',
          en: 'Titan Heart',
        },
        description: {
          es: 'Vitalidad colosal y armadura natural superior.',
          en: 'Colossal vitality and superior natural armor.',
        },
      },
    ],
    supreme: {
      id: 'supreme_gaia_worldtree',
      god: GodName.gaia,
      name: {
        es: 'Égida del Árbol del Mundo',
        en: 'Worldtree Aegis',
      },
      description: {
        es: '+25% PV, +15% armadura divina y curación al recibir golpes.',
        en: '+25% HP, +15% divine armor, and healing when struck.',
      },
      bruteBonusesPct: {
        hpPct: 25,
        armorPct: 15,
      },
      petBonusesPct: {
        hpPct: 30,
        damagePct: 10,
      },
    },
  }),

  [GodName.apollo]: createGodDefinition({
    id: GodName.apollo,
    name: {
      es: 'Apolo',
      en: 'Apollo',
    },
    title: {
      es: 'Sol Radiante',
      en: 'Radiant Sun',
    },
    lore: {
      es: 'Su luz solar restaura vitalidad turno tras turno y guía cada golpe al punto débil.',
      en: 'His solar light restores vitality each turn and guides strikes to weak points.',
    },
    color: '#FFA726',
    accentColor: '#F57C00',
    stepBrute: (_lvl, milestone) => ({
      accuracyPct: milestone ? 3 : 1,
      critChancePct: milestone ? 3 : 1,
      hpPct: milestone ? 3 : 1,
    }),
    stepPet: (_lvl, milestone) => ({
      hpPct: milestone ? 3 : 1,
      speedPct: milestone ? 3 : 1,
    }),
    skills: [
      {
        id: 'apollo_sun_grace',
        god: GodName.apollo,
        tier: 'blue',
        unlockLevel: 7,
        name: {
          es: 'Gracia Solar',
          en: 'Solar Grace',
        },
        description: {
          es: 'Regeneración solar suave al inicio de cada turno.',
          en: 'Gentle solar regeneration at the start of each turn.',
        },
      },
      {
        id: 'apollo_blinding_flare',
        god: GodName.apollo,
        tier: 'red',
        unlockLevel: 14,
        name: {
          es: 'Destello Cegador',
          en: 'Blinding Flare',
        },
        description: {
          es: 'Aumenta tu precisión y reduce la puntería del rival.',
          en: 'Boosts accuracy and lowers opponent aim.',
        },
      },
      {
        id: 'apollo_phoenix_radiance',
        god: GodName.apollo,
        tier: 'gold',
        unlockLevel: 20,
        name: {
          es: 'Resplandor del Fénix',
          en: 'Phoenix Radiance',
        },
        description: {
          es: 'Pulso solar curativo reforzado al caer por debajo del 50% de PV.',
          en: 'Empowered solar healing pulse below 50% HP.',
        },
      },
    ],
    supreme: {
      id: 'supreme_apollo_supernova',
      god: GodName.apollo,
      name: {
        es: 'Supernova Dorada',
        en: 'Golden Supernova',
      },
      description: {
        es: 'Regeneración solar continua, +20% precisión y daño radiante adicional.',
        en: 'Continuous solar regen, +20% accuracy, and bonus radiant strikes.',
      },
      bruteBonusesPct: {
        accuracyPct: 20,
        critChancePct: 12,
        hpPct: 15,
      },
      petBonusesPct: {
        hpPct: 15,
        speedPct: 15,
      },
    },
  }),

  [GodName.hades]: createGodDefinition({
    id: GodName.hades,
    name: {
      es: 'Hades',
      en: 'Hades',
    },
    title: {
      es: 'Soberano del Inframundo',
      en: 'Sovereign of the Underworld',
    },
    lore: {
      es: 'Envenena las armas con aguas del Estigia y drena la esencia de los condenados.',
      en: 'Coats strikes in Styx venom and siphons the essence of doomed foes.',
    },
    color: '#AB47BC',
    accentColor: '#6A1B9A',
    stepBrute: (_lvl, milestone) => ({
      strengthPct: milestone ? 3 : 1,
      hpPct: milestone ? 3 : 1,
      critChancePct: milestone ? 2 : 1,
    }),
    stepPet: (_lvl, milestone) => ({
      damagePct: milestone ? 4 : 2,
      hpPct: milestone ? 2 : 1,
    }),
    skills: [
      {
        id: 'hades_styx_toxin',
        god: GodName.hades,
        tier: 'blue',
        unlockLevel: 7,
        name: {
          es: 'Toxina del Estigia',
          en: 'Styx Toxin',
        },
        description: {
          es: 'Tus ataques envenenan al enemigo durante 2–3 turnos.',
          en: 'Your strikes poison the enemy for 2–3 turns.',
        },
      },
      {
        id: 'hades_soul_siphon',
        god: GodName.hades,
        tier: 'red',
        unlockLevel: 14,
        name: {
          es: 'Sifón de Almas',
          en: 'Soul Siphon',
        },
        description: {
          es: 'Drena vida del enemigo cada vez que sufre veneno.',
          en: 'Drains health whenever an enemy suffers poison damage.',
        },
      },
      {
        id: 'hades_underworld_lord',
        god: GodName.hades,
        tier: 'gold',
        unlockLevel: 20,
        name: {
          es: 'Señor de las Sombras',
          en: 'Lord of Shadows',
        },
        description: {
          es: 'Veneno corrosivo superior y remate espectral contra rivales debilitados.',
          en: 'Superior corrosive poison and spectral execute vs weakened foes.',
        },
      },
    ],
    supreme: {
      id: 'supreme_hades_reaper',
      god: GodName.hades,
      name: {
        es: 'Guadaña del Tártaro',
        en: 'Scythe of Tartarus',
      },
      description: {
        es: 'Peste perpetua, robo de vida divino y +20% fuerza/daño de mascotas.',
        en: 'Perpetual plague, divine lifesteal, and +20% strength/pet damage.',
      },
      bruteBonusesPct: {
        strengthPct: 20,
        critChancePct: 10,
        hpPct: 15,
      },
      petBonusesPct: {
        damagePct: 20,
        hpPct: 15,
      },
    },
  }),

  [GodName.athena]: createGodDefinition({
    id: GodName.athena,
    name: {
      es: 'Atenea',
      en: 'Athena',
    },
    title: {
      es: 'Égida Estratégica',
      en: 'Strategic Aegis',
    },
    lore: {
      es: 'Conjura escudos divinos que absorben los golpes más duros y castigan al atacante.',
      en: 'Summons divine shields that absorb crushing blows and punish attackers.',
    },
    color: '#42A5F5',
    accentColor: '#1565C0',
    stepBrute: (_lvl, milestone) => ({
      blockPct: milestone ? 3 : 1,
      evasionPct: milestone ? 2 : 1,
      counterPct: milestone ? 2 : 1,
    }),
    stepPet: (_lvl, milestone) => ({
      hpPct: milestone ? 3 : 1,
      agilityPct: milestone ? 3 : 1,
    }),
    skills: [
      {
        id: 'athena_aegis_barrier',
        god: GodName.athena,
        tier: 'blue',
        unlockLevel: 7,
        name: {
          es: 'Barrera de la Égida',
          en: 'Aegis Barrier',
        },
        description: {
          es: 'Escudo divino que absorbe parte del primer golpe fuerte del combate.',
          en: 'Divine shield that absorbs part of the first heavy hit in combat.',
        },
      },
      {
        id: 'athena_tactical_riposte',
        god: GodName.athena,
        tier: 'red',
        unlockLevel: 14,
        name: {
          es: 'Respuesta Táctica',
          en: 'Tactical Riposte',
        },
        description: {
          es: 'Eleva el bloqueo y recarga periódicamente el Escudo Divino.',
          en: 'Raises block and periodically recharges the Divine Shield.',
        },
      },
      {
        id: 'athena_divine_bastion',
        god: GodName.athena,
        tier: 'gold',
        unlockLevel: 20,
        name: {
          es: 'Bastión Inquebrantable',
          en: 'Unbreakable Bastion',
        },
        description: {
          es: 'Mayor absorción del Escudo Divino para tu bruto y sus mascotas.',
          en: 'Stronger Divine Shield absorption for your brute and pets.',
        },
      },
    ],
    supreme: {
      id: 'supreme_athena_invictus',
      god: GodName.athena,
      name: {
        es: 'Égida Invicta',
        en: 'Invictus Aegis',
      },
      description: {
        es: 'Barrera divina recurrente, +15% bloqueo/evasión y contraataque magistral.',
        en: 'Recurring divine barrier, +15% block/evasion, and master counterattacks.',
      },
      bruteBonusesPct: {
        blockPct: 15,
        evasionPct: 15,
        counterPct: 15,
      },
      petBonusesPct: {
        hpPct: 20,
        agilityPct: 20,
      },
    },
  }),

  [GodName.poseidon]: createGodDefinition({
    id: GodName.poseidon,
    name: {
      es: 'Poseidón',
      en: 'Poseidon',
    },
    title: {
      es: 'Furia de los Mares',
      en: 'Fury of the Seas',
    },
    lore: {
      es: 'Marea imparable de agilidad, combos encadenados y contraataques oceánicos.',
      en: 'Unstoppable tide of agility, chained combos, and oceanic counterattacks.',
    },
    color: '#26C6DA',
    accentColor: '#00838F',
    stepBrute: (_lvl, milestone) => ({
      agilityPct: milestone ? 4 : 2,
      comboPct: milestone ? 2 : 1,
      speedPct: milestone ? 2 : 1,
    }),
    stepPet: (_lvl, milestone) => ({
      agilityPct: milestone ? 4 : 2,
      speedPct: milestone ? 3 : 1,
    }),
    skills: [
      {
        id: 'poseidon_riptide',
        god: GodName.poseidon,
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
        god: GodName.poseidon,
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
        god: GodName.poseidon,
        tier: 'gold',
        unlockLevel: 20,
        name: {
          es: 'Rey del Maelstrom',
          en: 'Maelstrom King',
        },
        description: {
          es: 'Oleadas encadenadas y mascotas ágiles como depredadores marinos.',
          en: 'Chained waves and swift pets like sea predators.',
        },
      },
    ],
    supreme: {
      id: 'supreme_poseidon_leviathan',
      god: GodName.poseidon,
      name: {
        es: 'Maremoto del Leviatán',
        en: 'Leviathan Surge',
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
 * - Level 1000: exactly 140 points (completes all 7 Gods x 20 nodes)
 */
export const getTotalDivinePointsForLevel = (level: number): number => {
  if (!Number.isFinite(level) || level < PANTHEON_GOD_UNLOCK_LEVEL) {
    return 0;
  }

  const floored = Math.floor(level);

  if (floored >= PANTHEON_SUPREME_LEVEL) {
    return PANTHEON_TOTAL_GOD_NODES;
  }

  return Math.min(
    PANTHEON_TOTAL_GOD_NODES,
    1 + Math.floor(((floored - PANTHEON_GOD_UNLOCK_LEVEL) * (PANTHEON_TOTAL_GOD_NODES - 1)) / (
      PANTHEON_SUPREME_LEVEL - PANTHEON_GOD_UNLOCK_LEVEL
    )),
  );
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

export const aggregatePantheonGodBonuses = (
  godLevels: Partial<Record<GodName, number>>,
  options: {
    isGodState?: boolean;
    isFallenGod?: boolean;
    supremeSkill?: string | null;
  } = {},
): PantheonAggregatedBonuses => {
  const bruteBonusesPct = emptyBruteBonuses();
  const petBonusesPct = emptyPetBonuses();
  const unlockedSkills: PantheonDivineSkillDefinition[] = [];
  const unlockedSkillIds: string[] = [];

  for (const god of PANTHEON_GOD_ORDER) {
    const level = Math.max(
      0,
      Math.min(PANTHEON_GOD_MAX_TREE_LEVEL, Math.floor(godLevels[god] ?? 0)),
    );

    if (level <= 0) {
      continue;
    }

    const definition = PANTHEON_GODS_CATALOG[god];

    for (const node of definition.nodes) {
      if (node.level > level) {
        break;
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
    // Shining Divine Armor baseline bonus (disabled while Fallen God).
    addBruteBonuses(bruteBonusesPct, {
      hpPct: 15,
      strengthPct: 15,
      agilityPct: 15,
      speedPct: 15,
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
