import type {
  HeroBeardStyle,
  HeroBodyBuild,
  HeroBodyTattoo,
  HeroChestStarter,
  HeroEyebrowStyle,
  HeroEyeColor,
  HeroEyeShape,
  HeroFaceShape,
  HeroFacialScar,
  HeroFootwearStyle,
  HeroGender,
  HeroHairAccessory,
  HeroHairColor,
  HeroHairStyle,
  HeroMouthStyle,
  HeroNoseShape,
  HeroOutfitColor,
  HeroSkirtStarter,
  HeroSkinTone,
  HeroTattooColor,
  HeroWristWrapStyle,
} from '@labrute/core';

type Loc = {
  es: string;
  en: string;
};

export const HERO_GENDER_LABELS: Record<HeroGender, Loc> = {
  male: {
    es: '♂ Guerrero',
    en: '♂ Warrior',
  },
  female: {
    es: '♀ Guerrera',
    en: '♀ Shieldmaiden',
  },
};

export const HERO_BUILD_LABELS: Record<HeroBodyBuild, Loc> = {
  agile: {
    es: 'Ágil',
    en: 'Agile',
  },
  athletic: {
    es: 'Atlético',
    en: 'Athletic',
  },
  colossus: {
    es: 'Coloso',
    en: 'Colossus',
  },
};

export const HERO_SKIN_TONE_LABELS: Record<HeroSkinTone, Loc> = {
  porcelain: {
    es: 'Porcelana',
    en: 'Porcelain',
  },
  ivory: {
    es: 'Marfil',
    en: 'Ivory',
  },
  olive: {
    es: 'Oliva',
    en: 'Olive',
  },
  tan: {
    es: 'Bronceado',
    en: 'Tan',
  },
  warm_bronze: {
    es: 'Bronce Cálido',
    en: 'Warm Bronze',
  },
  copper: {
    es: 'Cobre',
    en: 'Copper',
  },
  mahogany: {
    es: 'Caoba',
    en: 'Mahogany',
  },
  ebony: {
    es: 'Ébano',
    en: 'Ebony',
  },
};

export const HERO_BODY_TATTOO_LABELS: Record<HeroBodyTattoo, Loc> = {
  none: {
    es: 'Ninguno',
    en: 'None',
  },
  shoulder_tribal: {
    es: 'Tribal Hombro',
    en: 'Shoulder Tribal',
  },
  arm_olympus_runes: {
    es: 'Runas del Olimpo',
    en: 'Olympus Runes',
  },
  chest_scar_slash: {
    es: 'Tajo de Guerra',
    en: 'Chest Slash',
  },
  laurel_armband: {
    es: 'Brazal Laurel',
    en: 'Laurel Brand',
  },
  spartan_stripes: {
    es: 'Franjas Esparta',
    en: 'Spartan Stripes',
  },
};

export const HERO_TATTOO_COLOR_LABELS: Record<HeroTattooColor, Loc> = {
  charcoal: {
    es: 'Carbón',
    en: 'Charcoal',
  },
  aegean_blue: {
    es: 'Azul Egeo',
    en: 'Aegean Blue',
  },
  ochre: {
    es: 'Ocre',
    en: 'Ochre',
  },
  crimson: {
    es: 'Carmesí',
    en: 'Crimson',
  },
  gold: {
    es: 'Oro',
    en: 'Gold',
  },
};

export const HERO_FACE_SHAPE_LABELS: Record<HeroFaceShape, Loc> = {
  balanced: {
    es: 'Equilibrado',
    en: 'Balanced',
  },
  angular: {
    es: 'Angular',
    en: 'Angular',
  },
  strong_jaw: {
    es: 'Mandíbula Fuerte',
    en: 'Strong Jaw',
  },
  soft_oval: {
    es: 'Óvalo Suave',
    en: 'Soft Oval',
  },
};

export const HERO_EYE_SHAPE_LABELS: Record<HeroEyeShape, Loc> = {
  determined: {
    es: 'Decididos',
    en: 'Determined',
  },
  almond: {
    es: 'Almendrados',
    en: 'Almond',
  },
  fierce: {
    es: 'Feroces',
    en: 'Fierce',
  },
  calm: {
    es: 'Serenos',
    en: 'Calm',
  },
  sharp: {
    es: 'Afilados',
    en: 'Sharp',
  },
  playful: {
    es: 'Vivaces',
    en: 'Playful',
  },
};

export const HERO_EYE_COLOR_LABELS: Record<HeroEyeColor, Loc> = {
  amber: {
    es: 'Ámbar',
    en: 'Amber',
  },
  emerald: {
    es: 'Esmeralda',
    en: 'Emerald',
  },
  sapphire: {
    es: 'Zafiro',
    en: 'Sapphire',
  },
  hazel: {
    es: 'Avellana',
    en: 'Hazel',
  },
  steel_gray: {
    es: 'Gris Acero',
    en: 'Steel Gray',
  },
  solar_gold: {
    es: 'Oro Solar',
    en: 'Solar Gold',
  },
  ruby: {
    es: 'Rubí',
    en: 'Ruby',
  },
  violet: {
    es: 'Violeta',
    en: 'Violet',
  },
};

export const HERO_EYEBROW_LABELS: Record<HeroEyebrowStyle, Loc> = {
  thick: {
    es: 'Gruesas',
    en: 'Thick',
  },
  arched: {
    es: 'Arqueadas',
    en: 'Arched',
  },
  notched_scar: {
    es: 'Con Corte',
    en: 'Notched',
  },
  fierce_angled: {
    es: 'Guerreras',
    en: 'Fierce',
  },
  refined: {
    es: 'Definidas',
    en: 'Refined',
  },
};

export const HERO_NOSE_LABELS: Record<HeroNoseShape, Loc> = {
  straight: {
    es: 'Recta',
    en: 'Straight',
  },
  button: {
    es: 'Respingada',
    en: 'Button',
  },
  broad: {
    es: 'Ancha',
    en: 'Broad',
  },
  aquiline: {
    es: 'Aguileña',
    en: 'Aquiline',
  },
  petite: {
    es: 'Pequeña',
    en: 'Petite',
  },
};

export const HERO_MOUTH_LABELS: Record<HeroMouthStyle, Loc> = {
  serious: {
    es: 'Seria',
    en: 'Serious',
  },
  confident_smirk: {
    es: 'Confiada',
    en: 'Smirk',
  },
  battle_grin: {
    es: 'Sonrisa Bélica',
    en: 'Battle Grin',
  },
  defined_lips: {
    es: 'Definida',
    en: 'Defined Lips',
  },
  warm_smile: {
    es: 'Amable',
    en: 'Warm Smile',
  },
  stoic: {
    es: 'Estoica',
    en: 'Stoic',
  },
};

export const HERO_SCAR_LABELS: Record<HeroFacialScar, Loc> = {
  none: {
    es: 'Ninguna',
    en: 'None',
  },
  cheek_cut: {
    es: 'Corte Mejilla',
    en: 'Cheek Cut',
  },
  triple_claw: {
    es: 'Triple Garra',
    en: 'Triple Claw',
  },
  eye_slash: {
    es: 'Tajo en Ojo',
    en: 'Eye Slash',
  },
  nose_bridge: {
    es: 'Puente Nasal',
    en: 'Nose Bridge',
  },
  war_paint_mask: {
    es: 'Pintura Guerra',
    en: 'War Paint',
  },
};

export const HERO_BEARD_LABELS: Record<HeroBeardStyle, Loc> = {
  none: {
    es: 'Sin Barba',
    en: 'None',
  },
  stubble: {
    es: 'Sombra Corta',
    en: 'Stubble',
  },
  trimmed_short: {
    es: 'Recortada',
    en: 'Trimmed',
  },
  spartan_braided: {
    es: 'Espartana',
    en: 'Spartan Braid',
  },
  goatee: {
    es: 'Perilla',
    en: 'Goatee',
  },
  warrior_mustache: {
    es: 'Bigote',
    en: 'Mustache',
  },
};

export const HERO_HAIR_STYLE_LABELS: Record<HeroHairStyle, Loc> = {
  high_braid_ponytail: {
    es: 'Trenza Alta',
    en: 'High Braid',
  },
  grecian_crown_braid: {
    es: 'Corona Griega',
    en: 'Crown Braid',
  },
  curly_laurel: {
    es: 'Rizos Laurel',
    en: 'Curly Laurel',
  },
  short_textured: {
    es: 'Corto Gladiador',
    en: 'Short Textured',
  },
  warrior_topknot: {
    es: 'Moño Guerrero',
    en: 'Topknot',
  },
  spiky_mohawk: {
    es: 'Cresta',
    en: 'Mohawk',
  },
  wild_greek_curls: {
    es: 'Rizos Salvajes',
    en: 'Greek Curls',
  },
  braided_dreads: {
    es: 'Rastas Trenza',
    en: 'Braided Dreads',
  },
  faded_warrior: {
    es: 'Degradado',
    en: 'Faded Cut',
  },
  choppy_bob: {
    es: 'Melena Corta',
    en: 'Choppy Bob',
  },
};

export const HERO_HAIR_COLOR_LABELS: Record<HeroHairColor, Loc> = {
  chestnut: {
    es: 'Castaño',
    en: 'Chestnut',
  },
  obsidian: {
    es: 'Obsidiana',
    en: 'Obsidian',
  },
  golden_blonde: {
    es: 'Rubio Dorado',
    en: 'Golden Blonde',
  },
  copper_red: {
    es: 'Cobrizo',
    en: 'Copper Red',
  },
  ash_brown: {
    es: 'Ceniza',
    en: 'Ash Brown',
  },
  platinum_white: {
    es: 'Platino',
    en: 'Platinum',
  },
  burgundy: {
    es: 'Burdeos',
    en: 'Burgundy',
  },
  midnight_blue: {
    es: 'Azul Noche',
    en: 'Midnight Blue',
  },
};

export const HERO_HAIR_ACCESSORY_LABELS: Record<HeroHairAccessory, Loc> = {
  none: {
    es: 'Ninguno',
    en: 'None',
  },
  leather_band: {
    es: 'Cinta Cuero',
    en: 'Leather Band',
  },
  bronze_laurel: {
    es: 'Laurel Bronce',
    en: 'Bronze Laurel',
  },
  gold_pins: {
    es: 'Horquillas Oro',
    en: 'Gold Pins',
  },
  crimson_headband: {
    es: 'Cinta Carmesí',
    en: 'Crimson Band',
  },
};

export const HERO_CHEST_LABELS: Record<HeroChestStarter, Loc> = {
  linen_wrap_top: {
    es: 'Venda de Lino',
    en: 'Linen Wrap',
  },
  gladiator_strap: {
    es: 'Correas Cruz.',
    en: 'Cross Straps',
  },
  light_leather_vest: {
    es: 'Chaleco Cuero',
    en: 'Leather Vest',
  },
  single_pauldron_strap: {
    es: 'Hombrera Única',
    en: 'Single Pauldron',
  },
  tunic_drape: {
    es: 'Túnica',
    en: 'Tunic Drape',
  },
  bare_chest_harness: {
    es: 'Arnés Ligero',
    en: 'Light Harness',
  },
};

export const HERO_OUTFIT_COLOR_LABELS: Record<HeroOutfitColor, Loc> = {
  cream_linen: {
    es: 'Lino Crema',
    en: 'Cream Linen',
  },
  leather_brown: {
    es: 'Cuero',
    en: 'Leather',
  },
  crimson: {
    es: 'Carmesí',
    en: 'Crimson',
  },
  aegean_blue: {
    es: 'Azul Egeo',
    en: 'Aegean Blue',
  },
  olive_green: {
    es: 'Verde Oliva',
    en: 'Olive',
  },
  charcoal: {
    es: 'Carbón',
    en: 'Charcoal',
  },
  ochre_gold: {
    es: 'Ocre Oro',
    en: 'Ochre Gold',
  },
};

export const HERO_SKIRT_LABELS: Record<HeroSkirtStarter, Loc> = {
  pleated_linen: {
    es: 'Lino Plisado',
    en: 'Pleated Linen',
  },
  studded_leather: {
    es: 'Cuero Tachonado',
    en: 'Studded Leather',
  },
  roman_pteruges: {
    es: 'Pteruges',
    en: 'Roman Pteruges',
  },
  split_battle_skirt: {
    es: 'Faldón Batalla',
    en: 'Battle Skirt',
  },
  spartan_kilt: {
    es: 'Kilt Espartano',
    en: 'Spartan Kilt',
  },
};

export const HERO_FOOTWEAR_LABELS: Record<HeroFootwearStyle, Loc> = {
  tall_laced_sandals: {
    es: 'Sandalia Alta',
    en: 'Tall Sandals',
  },
  low_sandals: {
    es: 'Sandalia Baja',
    en: 'Low Sandals',
  },
  cloth_leg_wraps: {
    es: 'Vendas Pierna',
    en: 'Leg Wraps',
  },
  leather_greaves: {
    es: 'Grebas Cuero',
    en: 'Leather Greaves',
  },
  light_boots: {
    es: 'Botas Ligeras',
    en: 'Light Boots',
  },
};

export const HERO_WRIST_LABELS: Record<HeroWristWrapStyle, Loc> = {
  none: {
    es: 'Ninguno',
    en: 'None',
  },
  cloth_bandages: {
    es: 'Vendas Tela',
    en: 'Cloth Wraps',
  },
  leather_bracers: {
    es: 'Brazales Cuero',
    en: 'Leather Bracers',
  },
  riveted_cuffs: {
    es: 'Puños Remache',
    en: 'Riveted Cuffs',
  },
};
