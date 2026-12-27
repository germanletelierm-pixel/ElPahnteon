import type {
  HeroBodyBuild,
  HeroGender,
  PantheonHeroAppearance,
  PantheonHeroEquippedVisuals,
} from '@labrute/core';

export const HERO_VIEWBOX_WIDTH = 200;
export const HERO_VIEWBOX_HEIGHT = 260;
export const HERO_CENTER_X = 100;
export const HERO_FOOT_ANCHOR_Y = 236;
export const HERO_OUTLINE = '#3E2211';

export type HeroBuildMetrics = {
  /** Horizontal half-width scale for torso/shoulders. */
  torsoScaleX: number;
  /** Horizontal width multiplier for legs & calves. */
  limbScaleX: number;
  /** Slight vertical height shift for head & shoulders (smaller = taller colossus). */
  shoulderY: number;
  /** Torso waist half-width in viewBox units. */
  waistHalfW: number;
  /** Chest / shoulder half-width in viewBox units. */
  shoulderHalfW: number;
  /** Hip half-width in viewBox units. */
  hipHalfW: number;
  /** Upper arm thickness. */
  armThickness: number;
  /** Thigh thickness. */
  legThickness: number;
  /** Head vertical offset relative to default baseline. */
  headOffsetY: number;
  /** Head uniform scale. */
  headScale: number;
};

export type HeroRigPivots = {
  feet: { x: number; y: number };
  hip: { x: number; y: number };
  waist: { x: number; y: number };
  neck: { x: number; y: number };
  shoulderBack: { x: number; y: number };
  shoulderFront: { x: number; y: number };
  hipBack: { x: number; y: number };
  hipFront: { x: number; y: number };
  weaponHandAnchor: { x: number; y: number };
  shieldAnchor: { x: number; y: number };
};

export const HERO_LAYER_ORDER = [
  'groundShadow',
  'hairBack',
  'backArm',
  'backLeg',
  'torsoBase',
  'frontLeg',
  'equippedTorso',
  'headFace',
  'hairFront',
  'equippedHelmet',
  'frontArm',
] as const;

export type HeroLayerName = typeof HERO_LAYER_ORDER[number];

export const getHeroBuildMetrics = (
  gender: HeroGender,
  bodyBuild: HeroBodyBuild,
): HeroBuildMetrics => {
  const isFemale = gender === 'female';

  let torsoScaleX = 1;
  let limbScaleX = 1;
  let headScale = isFemale ? 1.03 : 0.99;
  let shoulderOffset = 0;

  if (bodyBuild === 'agile') {
    torsoScaleX = 0.89;
    limbScaleX = 0.9;
    headScale += 0.02;
    shoulderOffset = 2;
  } else if (bodyBuild === 'colossus') {
    torsoScaleX = 1.15;
    limbScaleX = 1.14;
    headScale -= 0.03;
    shoulderOffset = -3;
  }

  return {
    torsoScaleX,
    limbScaleX,
    shoulderY: (isFemale ? 131 : 126) + shoulderOffset,
    waistHalfW: (isFemale ? 17 : 21.5) * torsoScaleX,
    shoulderHalfW: (isFemale ? 22 : 28.5) * torsoScaleX,
    hipHalfW: (isFemale ? 21 : 22.5) * torsoScaleX,
    armThickness: (isFemale ? 6.9 : 8.8) * limbScaleX,
    legThickness: (isFemale ? 9.4 : 10.6) * limbScaleX,
    headOffsetY: (isFemale ? 4 : -1) + shoulderOffset * 0.6,
    headScale,
  };
};

export const getHeroRigPivots = (
  gender: HeroGender,
  bodyBuild: HeroBodyBuild,
): HeroRigPivots => {
  const m = getHeroBuildMetrics(gender, bodyBuild);
  const cx = HERO_CENTER_X;
  const shoulderY = m.shoulderY + 3;

  return {
    feet: {
      x: cx,
      y: HERO_FOOT_ANCHOR_Y,
    },
    hip: {
      x: cx,
      y: 178,
    },
    waist: {
      x: cx,
      y: 164,
    },
    neck: {
      x: cx + 1,
      y: m.shoulderY - 1,
    },
    shoulderBack: {
      x: cx + m.shoulderHalfW - 2,
      y: shoulderY + 1,
    },
    shoulderFront: {
      x: cx - m.shoulderHalfW + 2,
      y: shoulderY + 1,
    },
    hipBack: {
      x: cx + Math.max(9, m.hipHalfW * 0.56),
      y: 181,
    },
    hipFront: {
      x: cx - Math.max(8, m.hipHalfW * 0.45),
      y: 182,
    },
    weaponHandAnchor: {
      x: cx - m.shoulderHalfW - 5,
      y: shoulderY + 46,
    },
    shieldAnchor: {
      x: cx + m.shoulderHalfW + 8,
      y: shoulderY + 30,
    },
  };
};

export type HeroRenderContext = {
  appearance: PantheonHeroAppearance;
  equippedVisuals?: PantheonHeroEquippedVisuals;
  metrics: HeroBuildMetrics;
  pivots: HeroRigPivots;
  /** Unique prefix for SVG gradient/clip IDs so multiple heroes on one page never collide. */
  idPrefix: string;
  /** True when an equipped closed helmet is visible and hides the upper hair crown. */
  hideHairCrown: boolean;
  /** Optional outline width scaling. */
  strokeScale: number;
};

export const sw = (ctx: HeroRenderContext, baseWidth: number): string => (
  (baseWidth * ctx.strokeScale).toFixed(2)
);
