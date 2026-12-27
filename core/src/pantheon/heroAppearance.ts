import type { EquipmentSlot, ItemRarity } from '@labrute/prisma';

export type HeroShadePalette = {
  base: string;
  shadow: string;
  highlight: string;
};

export const HERO_GENDERS = ['male', 'female'] as const;
export type HeroGender = typeof HERO_GENDERS[number];

export const HERO_BODY_BUILDS = ['agile', 'athletic', 'colossus'] as const;
export type HeroBodyBuild = typeof HERO_BODY_BUILDS[number];

export const HERO_SKIN_TONES = [
  'porcelain',
  'ivory',
  'olive',
  'tan',
  'warm_bronze',
  'copper',
  'mahogany',
  'ebony',
] as const;
export type HeroSkinTone = typeof HERO_SKIN_TONES[number];

export const HERO_BODY_TATTOOS = [
  'none',
  'shoulder_tribal',
  'arm_olympus_runes',
  'chest_scar_slash',
  'laurel_armband',
  'spartan_stripes',
] as const;
export type HeroBodyTattoo = typeof HERO_BODY_TATTOOS[number];

export const HERO_TATTOO_COLORS = [
  'charcoal',
  'aegean_blue',
  'ochre',
  'crimson',
  'gold',
] as const;
export type HeroTattooColor = typeof HERO_TATTOO_COLORS[number];

export const HERO_FACE_SHAPES = [
  'balanced',
  'angular',
  'strong_jaw',
  'soft_oval',
] as const;
export type HeroFaceShape = typeof HERO_FACE_SHAPES[number];

export const HERO_EYE_SHAPES = [
  'determined',
  'almond',
  'fierce',
  'calm',
  'sharp',
  'playful',
] as const;
export type HeroEyeShape = typeof HERO_EYE_SHAPES[number];

export const HERO_EYE_COLORS = [
  'amber',
  'emerald',
  'sapphire',
  'hazel',
  'steel_gray',
  'solar_gold',
  'ruby',
  'violet',
] as const;
export type HeroEyeColor = typeof HERO_EYE_COLORS[number];

export const HERO_EYEBROW_STYLES = [
  'thick',
  'arched',
  'notched_scar',
  'fierce_angled',
  'refined',
] as const;
export type HeroEyebrowStyle = typeof HERO_EYEBROW_STYLES[number];

export const HERO_NOSE_SHAPES = [
  'straight',
  'button',
  'broad',
  'aquiline',
  'petite',
] as const;
export type HeroNoseShape = typeof HERO_NOSE_SHAPES[number];

export const HERO_MOUTH_STYLES = [
  'serious',
  'confident_smirk',
  'battle_grin',
  'defined_lips',
  'warm_smile',
  'stoic',
] as const;
export type HeroMouthStyle = typeof HERO_MOUTH_STYLES[number];

export const HERO_FACIAL_SCARS = [
  'none',
  'cheek_cut',
  'triple_claw',
  'eye_slash',
  'nose_bridge',
  'war_paint_mask',
] as const;
export type HeroFacialScar = typeof HERO_FACIAL_SCARS[number];

export const HERO_BEARD_STYLES = [
  'none',
  'stubble',
  'trimmed_short',
  'spartan_braided',
  'goatee',
  'warrior_mustache',
] as const;
export type HeroBeardStyle = typeof HERO_BEARD_STYLES[number];

export const HERO_HAIR_STYLES = [
  'high_braid_ponytail',
  'grecian_crown_braid',
  'curly_laurel',
  'short_textured',
  'warrior_topknot',
  'spiky_mohawk',
  'wild_greek_curls',
  'braided_dreads',
  'faded_warrior',
  'choppy_bob',
] as const;
export type HeroHairStyle = typeof HERO_HAIR_STYLES[number];

export const HERO_HAIR_COLORS = [
  'chestnut',
  'obsidian',
  'golden_blonde',
  'copper_red',
  'ash_brown',
  'platinum_white',
  'burgundy',
  'midnight_blue',
] as const;
export type HeroHairColor = typeof HERO_HAIR_COLORS[number];

export const HERO_HAIR_ACCESSORIES = [
  'none',
  'leather_band',
  'bronze_laurel',
  'gold_pins',
  'crimson_headband',
] as const;
export type HeroHairAccessory = typeof HERO_HAIR_ACCESSORIES[number];

export const HERO_CHEST_STARTERS = [
  'linen_wrap_top',
  'gladiator_strap',
  'light_leather_vest',
  'single_pauldron_strap',
  'tunic_drape',
  'bare_chest_harness',
] as const;
export type HeroChestStarter = typeof HERO_CHEST_STARTERS[number];

export const HERO_OUTFIT_COLORS = [
  'cream_linen',
  'leather_brown',
  'crimson',
  'aegean_blue',
  'olive_green',
  'charcoal',
  'ochre_gold',
] as const;
export type HeroOutfitColor = typeof HERO_OUTFIT_COLORS[number];

export const HERO_SKIRT_STARTERS = [
  'pleated_linen',
  'studded_leather',
  'roman_pteruges',
  'split_battle_skirt',
  'spartan_kilt',
] as const;
export type HeroSkirtStarter = typeof HERO_SKIRT_STARTERS[number];

export const HERO_FOOTWEAR_STYLES = [
  'tall_laced_sandals',
  'low_sandals',
  'cloth_leg_wraps',
  'leather_greaves',
  'light_boots',
] as const;
export type HeroFootwearStyle = typeof HERO_FOOTWEAR_STYLES[number];

export const HERO_WRIST_WRAP_STYLES = [
  'none',
  'cloth_bandages',
  'leather_bracers',
  'riveted_cuffs',
] as const;
export type HeroWristWrapStyle = typeof HERO_WRIST_WRAP_STYLES[number];

export type PantheonHeroAppearance = {
  // Identity & Body (5)
  gender: HeroGender;
  bodyBuild: HeroBodyBuild;
  skinTone: HeroSkinTone;
  bodyTattoo: HeroBodyTattoo;
  tattooColor: HeroTattooColor;
  // Face & Features (8)
  faceShape: HeroFaceShape;
  eyeShape: HeroEyeShape;
  eyeColor: HeroEyeColor;
  eyebrowStyle: HeroEyebrowStyle;
  noseShape: HeroNoseShape;
  mouthStyle: HeroMouthStyle;
  facialScar: HeroFacialScar;
  beardStyle: HeroBeardStyle;
  // Hair (3)
  hairStyle: HeroHairStyle;
  hairColor: HeroHairColor;
  hairAccessory: HeroHairAccessory;
  // Starter Outfit & Footwear (6)
  chestStarter: HeroChestStarter;
  chestColor: HeroOutfitColor;
  skirtStarter: HeroSkirtStarter;
  skirtColor: HeroOutfitColor;
  footwearStyle: HeroFootwearStyle;
  wristWrapStyle: HeroWristWrapStyle;
  // Visibility preference for equipped helmet slot
  showHelmet: boolean;
};

export type PantheonEquippedVisualSlot = {
  templateKey: string;
  rarity: ItemRarity;
  forgeLevel?: number;
};

export type PantheonHeroEquippedVisuals = Partial<
  Record<EquipmentSlot, PantheonEquippedVisualSlot>
>;

export type PantheonHeroCombatMeta = {
  appearance: PantheonHeroAppearance;
  equippedVisuals?: PantheonHeroEquippedVisuals;
};

export const HERO_SKIN_PALETTES: Record<HeroSkinTone, HeroShadePalette> = {
  porcelain: {
    base: '#F7DFCE',
    shadow: '#DEBA9F',
    highlight: '#FFF2E8',
  },
  ivory: {
    base: '#F0CFAF',
    shadow: '#D1A57E',
    highlight: '#FCE6CF',
  },
  olive: {
    base: '#DFB68B',
    shadow: '#B8895E',
    highlight: '#F2CFA9',
  },
  tan: {
    base: '#D09B6C',
    shadow: '#A77145',
    highlight: '#E6B78B',
  },
  warm_bronze: {
    base: '#BC8152',
    shadow: '#8E5A33',
    highlight: '#D59C6C',
  },
  copper: {
    base: '#A7673F',
    shadow: '#7B4625',
    highlight: '#C28258',
  },
  mahogany: {
    base: '#7F4A2C',
    shadow: '#58301B',
    highlight: '#9C6240',
  },
  ebony: {
    base: '#5A3422',
    shadow: '#3A1E13',
    highlight: '#754932',
  },
};

export const HERO_HAIR_PALETTES: Record<HeroHairColor, HeroShadePalette> = {
  chestnut: {
    base: '#6E4226',
    shadow: '#432512',
    highlight: '#96613D',
  },
  obsidian: {
    base: '#2C2420',
    shadow: '#17110E',
    highlight: '#50423A',
  },
  golden_blonde: {
    base: '#DFB158',
    shadow: '#A87C2D',
    highlight: '#F6D88C',
  },
  copper_red: {
    base: '#A84824',
    shadow: '#6D2912',
    highlight: '#CF6B3E',
  },
  ash_brown: {
    base: '#7F6854',
    shadow: '#524031',
    highlight: '#A68E77',
  },
  platinum_white: {
    base: '#DDD8CE',
    shadow: '#A9A295',
    highlight: '#F6F3EC',
  },
  burgundy: {
    base: '#6F2A35',
    shadow: '#44151D',
    highlight: '#984350',
  },
  midnight_blue: {
    base: '#2B3A5C',
    shadow: '#17213A',
    highlight: '#495E8B',
  },
};

export const HERO_EYE_PALETTES: Record<HeroEyeColor, HeroShadePalette> = {
  amber: {
    base: '#C47B2B',
    shadow: '#6E3F10',
    highlight: '#F0B65E',
  },
  emerald: {
    base: '#3D8F5A',
    shadow: '#1E5432',
    highlight: '#76C990',
  },
  sapphire: {
    base: '#3674B8',
    shadow: '#1B3F6E',
    highlight: '#72AEED',
  },
  hazel: {
    base: '#8D6A3E',
    shadow: '#513B1E',
    highlight: '#C29A63',
  },
  steel_gray: {
    base: '#73828E',
    shadow: '#404C57',
    highlight: '#AEB9C2',
  },
  solar_gold: {
    base: '#E2AC2E',
    shadow: '#8E620C',
    highlight: '#FFE074',
  },
  ruby: {
    base: '#B83434',
    shadow: '#661818',
    highlight: '#EB6B6B',
  },
  violet: {
    base: '#7C4DA8',
    shadow: '#462666',
    highlight: '#B484DE',
  },
};

export const HERO_TATTOO_PALETTES: Record<HeroTattooColor, string> = {
  charcoal: '#3E332B',
  aegean_blue: '#265885',
  ochre: '#A36A2B',
  crimson: '#8B2626',
  gold: '#C4962A',
};

export const HERO_OUTFIT_PALETTES: Record<HeroOutfitColor, HeroShadePalette> = {
  cream_linen: {
    base: '#ECE0C6',
    shadow: '#C2AF8C',
    highlight: '#FAF3E3',
  },
  leather_brown: {
    base: '#84502E',
    shadow: '#553019',
    highlight: '#AA6E45',
  },
  crimson: {
    base: '#9E2E2B',
    shadow: '#661918',
    highlight: '#C74C48',
  },
  aegean_blue: {
    base: '#2D6091',
    shadow: '#1B3C5E',
    highlight: '#4B82B8',
  },
  olive_green: {
    base: '#5C6E3B',
    shadow: '#3A4723',
    highlight: '#7C9055',
  },
  charcoal: {
    base: '#4A433E',
    shadow: '#2A2521',
    highlight: '#6B625B',
  },
  ochre_gold: {
    base: '#BA8B36',
    shadow: '#7E5A1A',
    highlight: '#DBB059',
  },
};

export const DEFAULT_MALE_HERO_APPEARANCE: PantheonHeroAppearance = {
  gender: 'male',
  bodyBuild: 'athletic',
  skinTone: 'olive',
  bodyTattoo: 'none',
  tattooColor: 'charcoal',
  faceShape: 'strong_jaw',
  eyeShape: 'determined',
  eyeColor: 'amber',
  eyebrowStyle: 'thick',
  noseShape: 'straight',
  mouthStyle: 'serious',
  facialScar: 'cheek_cut',
  beardStyle: 'stubble',
  hairStyle: 'short_textured',
  hairColor: 'chestnut',
  hairAccessory: 'none',
  chestStarter: 'single_pauldron_strap',
  chestColor: 'leather_brown',
  skirtStarter: 'pleated_linen',
  skirtColor: 'cream_linen',
  footwearStyle: 'tall_laced_sandals',
  wristWrapStyle: 'cloth_bandages',
  showHelmet: true,
};

export const DEFAULT_FEMALE_HERO_APPEARANCE: PantheonHeroAppearance = {
  gender: 'female',
  bodyBuild: 'athletic',
  skinTone: 'ivory',
  bodyTattoo: 'none',
  tattooColor: 'charcoal',
  faceShape: 'soft_oval',
  eyeShape: 'almond',
  eyeColor: 'emerald',
  eyebrowStyle: 'arched',
  noseShape: 'petite',
  mouthStyle: 'confident_smirk',
  facialScar: 'none',
  beardStyle: 'none',
  hairStyle: 'high_braid_ponytail',
  hairColor: 'chestnut',
  hairAccessory: 'leather_band',
  chestStarter: 'linen_wrap_top',
  chestColor: 'cream_linen',
  skirtStarter: 'studded_leather',
  skirtColor: 'leather_brown',
  footwearStyle: 'tall_laced_sandals',
  wristWrapStyle: 'cloth_bandages',
  showHelmet: true,
};

const pickAllowed = <T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T,
): T => {
  if (typeof value === 'string' && (allowed as readonly string[]).includes(value)) {
    return value as T;
  }

  return fallback;
};

/**
 * Validates and sanitizes an untrusted heroAppearance payload against the official
 * 22-attribute catalog, preserving safe defaults for any missing or invalid fields.
 */
export const validateHeroAppearance = (
  input: unknown,
  fallbackGender: HeroGender = 'male',
): PantheonHeroAppearance => {
  const source = (input && typeof input === 'object' && !Array.isArray(input))
    ? input as Record<string, unknown>
    : {};

  const safeFallbackGender: HeroGender = fallbackGender === 'female' ? 'female' : 'male';
  const gender = pickAllowed(source.gender, HERO_GENDERS, safeFallbackGender);

  const base = gender === 'female'
    ? DEFAULT_FEMALE_HERO_APPEARANCE
    : DEFAULT_MALE_HERO_APPEARANCE;

  const showHelmet = typeof source.showHelmet === 'boolean'
    ? source.showHelmet
    : base.showHelmet;

  return {
    gender,
    bodyBuild: pickAllowed(source.bodyBuild, HERO_BODY_BUILDS, base.bodyBuild),
    skinTone: pickAllowed(source.skinTone, HERO_SKIN_TONES, base.skinTone),
    bodyTattoo: pickAllowed(source.bodyTattoo, HERO_BODY_TATTOOS, base.bodyTattoo),
    tattooColor: pickAllowed(source.tattooColor, HERO_TATTOO_COLORS, base.tattooColor),
    faceShape: pickAllowed(source.faceShape, HERO_FACE_SHAPES, base.faceShape),
    eyeShape: pickAllowed(source.eyeShape, HERO_EYE_SHAPES, base.eyeShape),
    eyeColor: pickAllowed(source.eyeColor, HERO_EYE_COLORS, base.eyeColor),
    eyebrowStyle: pickAllowed(source.eyebrowStyle, HERO_EYEBROW_STYLES, base.eyebrowStyle),
    noseShape: pickAllowed(source.noseShape, HERO_NOSE_SHAPES, base.noseShape),
    mouthStyle: pickAllowed(source.mouthStyle, HERO_MOUTH_STYLES, base.mouthStyle),
    facialScar: pickAllowed(source.facialScar, HERO_FACIAL_SCARS, base.facialScar),
    beardStyle: pickAllowed(source.beardStyle, HERO_BEARD_STYLES, base.beardStyle),
    hairStyle: pickAllowed(source.hairStyle, HERO_HAIR_STYLES, base.hairStyle),
    hairColor: pickAllowed(source.hairColor, HERO_HAIR_COLORS, base.hairColor),
    hairAccessory: pickAllowed(source.hairAccessory, HERO_HAIR_ACCESSORIES, base.hairAccessory),
    chestStarter: pickAllowed(source.chestStarter, HERO_CHEST_STARTERS, base.chestStarter),
    chestColor: pickAllowed(source.chestColor, HERO_OUTFIT_COLORS, base.chestColor),
    skirtStarter: pickAllowed(source.skirtStarter, HERO_SKIRT_STARTERS, base.skirtStarter),
    skirtColor: pickAllowed(source.skirtColor, HERO_OUTFIT_COLORS, base.skirtColor),
    footwearStyle: pickAllowed(source.footwearStyle, HERO_FOOTWEAR_STYLES, base.footwearStyle),
    wristWrapStyle: pickAllowed(source.wristWrapStyle, HERO_WRIST_WRAP_STYLES, base.wristWrapStyle),
    showHelmet,
  };
};

const pickFrom = <T>(items: readonly T[], rng: () => number): T => {
  const index = Math.floor(Math.max(0, Math.min(0.999999, rng())) * items.length);

  return items[index] as T;
};

const FEMALE_RANDOM_HAIRS: readonly HeroHairStyle[] = [
  'high_braid_ponytail',
  'grecian_crown_braid',
  'curly_laurel',
  'choppy_bob',
  'wild_greek_curls',
  'braided_dreads',
  'warrior_topknot',
];

const MALE_RANDOM_HAIRS: readonly HeroHairStyle[] = [
  'short_textured',
  'warrior_topknot',
  'spiky_mohawk',
  'wild_greek_curls',
  'braided_dreads',
  'faded_warrior',
  'curly_laurel',
];

const FEMALE_RANDOM_CHESTS: readonly HeroChestStarter[] = [
  'linen_wrap_top',
  'light_leather_vest',
  'tunic_drape',
  'single_pauldron_strap',
];

const MALE_RANDOM_CHESTS: readonly HeroChestStarter[] = [
  'single_pauldron_strap',
  'gladiator_strap',
  'light_leather_vest',
  'tunic_drape',
  'bare_chest_harness',
];

const COORDINATED_OUTFIT_PAIRS: readonly (readonly [HeroOutfitColor, HeroOutfitColor])[] = [
  ['leather_brown', 'cream_linen'],
  ['cream_linen', 'leather_brown'],
  ['crimson', 'cream_linen'],
  ['aegean_blue', 'cream_linen'],
  ['olive_green', 'leather_brown'],
  ['charcoal', 'crimson'],
  ['leather_brown', 'ochre_gold'],
  ['cream_linen', 'aegean_blue'],
];

const FNV_OFFSET_BASIS = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

const createSeededRng = (seedInput: string): (() => number) => {
  let hash = FNV_OFFSET_BASIS;

  for (let i = 0; i < seedInput.length; i += 1) {
    hash ^= seedInput.charCodeAt(i);
    hash = Math.imul(hash, FNV_PRIME);
  }

  let state = (hash >>> 0) || 0x9e3779b9;

  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;

    return (state >>> 0) / 0x100000000;
  };
};

/**
 * Generates a harmonious random hero appearance using an optional RNG source.
 */
export const randomizeHeroAppearance = (
  gender?: HeroGender,
  rng: () => number = Math.random,
): PantheonHeroAppearance => {
  const chosenGender: HeroGender = gender ?? pickFrom(HERO_GENDERS, rng);
  const isFemale = chosenGender === 'female';
  const [chestColor, skirtColor] = pickFrom(COORDINATED_OUTFIT_PAIRS, rng);

  const hasTattoo = rng() < 0.45;
  const hasScar = rng() < 0.42;
  const hasAccessory = rng() < 0.42;

  let beardStyle: HeroBeardStyle = 'none';

  if (!isFemale && rng() < 0.5) {
    beardStyle = pickFrom(HERO_BEARD_STYLES, rng);
  }

  const faceShape: HeroFaceShape = isFemale
    ? pickFrom(['soft_oval', 'balanced', 'angular'] as const, rng)
    : pickFrom(HERO_FACE_SHAPES, rng);

  const eyebrowStyle: HeroEyebrowStyle = isFemale
    ? pickFrom(['arched', 'refined', 'fierce_angled'] as const, rng)
    : pickFrom(['thick', 'fierce_angled', 'notched_scar', 'arched'] as const, rng);

  const noseShape: HeroNoseShape = isFemale
    ? pickFrom(['petite', 'button', 'straight'] as const, rng)
    : pickFrom(['straight', 'broad', 'aquiline', 'button'] as const, rng);

  const mouthStyle: HeroMouthStyle = isFemale
    ? pickFrom(['defined_lips', 'confident_smirk', 'warm_smile', 'serious'] as const, rng)
    : pickFrom(['serious', 'confident_smirk', 'battle_grin', 'stoic'] as const, rng);

  const bodyTattoo: HeroBodyTattoo = hasTattoo
    ? pickFrom(HERO_BODY_TATTOOS.slice(1) as HeroBodyTattoo[], rng)
    : 'none';

  const facialScar: HeroFacialScar = hasScar
    ? pickFrom(HERO_FACIAL_SCARS.slice(1) as HeroFacialScar[], rng)
    : 'none';

  const hairAccessory: HeroHairAccessory = hasAccessory
    ? pickFrom(HERO_HAIR_ACCESSORIES.slice(1) as HeroHairAccessory[], rng)
    : 'none';

  return {
    gender: chosenGender,
    bodyBuild: pickFrom(HERO_BODY_BUILDS, rng),
    skinTone: pickFrom(HERO_SKIN_TONES, rng),
    bodyTattoo,
    tattooColor: pickFrom(HERO_TATTOO_COLORS, rng),
    faceShape,
    eyeShape: pickFrom(HERO_EYE_SHAPES, rng),
    eyeColor: pickFrom(HERO_EYE_COLORS, rng),
    eyebrowStyle,
    noseShape,
    mouthStyle,
    facialScar,
    beardStyle,
    hairStyle: pickFrom(isFemale ? FEMALE_RANDOM_HAIRS : MALE_RANDOM_HAIRS, rng),
    hairColor: pickFrom(HERO_HAIR_COLORS, rng),
    hairAccessory,
    chestStarter: pickFrom(isFemale ? FEMALE_RANDOM_CHESTS : MALE_RANDOM_CHESTS, rng),
    chestColor,
    skirtStarter: pickFrom(HERO_SKIRT_STARTERS, rng),
    skirtColor,
    footwearStyle: pickFrom(HERO_FOOTWEAR_STYLES, rng),
    wristWrapStyle: pickFrom(HERO_WRIST_WRAP_STYLES, rng),
    showHelmet: true,
  };
};

/**
 * Deterministically derives a unique, stable hero appearance for legacy brutes
 * that do not have heroAppearance stored in PostgreSQL yet.
 */
export const deriveDefaultHeroAppearance = (
  seed: string | number,
  legacyGender?: HeroGender | null,
): PantheonHeroAppearance => {
  const normalizedSeed = String(seed ?? 'pantheon-hero').trim().toLowerCase() || 'pantheon-hero';
  const genderKey = legacyGender ?? 'auto';
  const rng = createSeededRng(`pantheon-hero-v1:${genderKey}:${normalizedSeed}`);

  return randomizeHeroAppearance(legacyGender ?? undefined, rng);
};

export const resolveBruteHeroAppearance = (brute: {
  id?: string | null;
  name?: string | null;
  gender?: HeroGender | null;
  heroAppearance?: unknown;
}): PantheonHeroAppearance => {
  if (
    brute.heroAppearance
    && typeof brute.heroAppearance === 'object'
    && !Array.isArray(brute.heroAppearance)
  ) {
    return validateHeroAppearance(brute.heroAppearance, brute.gender ?? 'male');
  }

  return deriveDefaultHeroAppearance(
    brute.name || brute.id || 'pantheon-hero',
    brute.gender ?? 'male',
  );
};

type EquipmentItemLike = {
  slot?: EquipmentSlot;
  templateKey?: string;
  rarity?: ItemRarity;
  forgeLevel?: number;
  equipped?: boolean;
};

/**
 * Extracts only the currently equipped 4 visual slots (`armor`, `helmet`, `amulet`, `ring`)
 * for rendering on `<PantheonHeroSvg />` and `PantheonHeroPixiRig`.
 */
export const extractHeroEquippedVisuals = (
  items: readonly EquipmentItemLike[] | null | undefined,
): PantheonHeroEquippedVisuals | undefined => {
  if (!items || items.length === 0) {
    return undefined;
  }

  const visuals: PantheonHeroEquippedVisuals = {};
  let hasAny = false;

  for (const item of items) {
    if (item.equipped === false || !item.slot || !item.templateKey || !item.rarity) {
      continue;
    }

    visuals[item.slot] = {
      templateKey: item.templateKey,
      rarity: item.rarity,
      ...(typeof item.forgeLevel === 'number' ? { forgeLevel: item.forgeLevel } : {}),
    };
    hasAny = true;
  }

  return hasAny ? visuals : undefined;
};
