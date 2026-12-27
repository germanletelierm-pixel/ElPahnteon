import type { GodName } from '@labrute/prisma';

export type PantheonAuraSpriteSpec = {
  god: GodName;
  src: string;
  frameWidth: number;
  frameHeight: number;
  frameCount: number;
  fps: number;
  footAnchorY: number;
  footAnchorRatio: number;
  /** Horizontal offset in frame-relative % to center the aura ring exactly on the Brute. */
  centerOffsetX: number;
  /** Calibrated UI scale multiplier (Cell, Arena, and Auras tab) with headroom for top energy. */
  uiScale: number;
  /** Calibrated PixiJS combat height multiplier relative to FighterHolder.baseHeight. */
  fightScale: number;
};

/**
 * Calibrated manifest of all 7 official animated WebP aura spritesheets.
 * Every sheet stays strictly <= 4096px wide (WebGL safe) with clean transparent margins.
 */
export const PANTHEON_AURA_SPRITES: Record<GodName, PantheonAuraSpriteSpec> = {
  zeus: {
    god: 'zeus',
    src: '/images/auras/zeus_aura.webp',
    frameWidth: 216,
    frameHeight: 308,
    frameCount: 18,
    fps: 12,
    footAnchorY: 268,
    footAnchorRatio: 268 / 308,
    centerOffsetX: -0.06,
    uiScale: 1.08,
    fightScale: 1.98,
  },
  ares: {
    god: 'ares',
    src: '/images/auras/ares_aura.webp',
    frameWidth: 216,
    frameHeight: 308,
    frameCount: 18,
    fps: 12,
    footAnchorY: 272,
    footAnchorRatio: 272 / 308,
    centerOffsetX: 0.29,
    uiScale: 1.08,
    fightScale: 1.98,
  },
  gaia: {
    god: 'gaia',
    src: '/images/auras/gaia_aura.webp',
    frameWidth: 216,
    frameHeight: 308,
    frameCount: 18,
    fps: 12,
    footAnchorY: 268,
    footAnchorRatio: 268 / 308,
    centerOffsetX: -0.65,
    uiScale: 1.06,
    fightScale: 1.95,
  },
  apollo: {
    god: 'apollo',
    src: '/images/auras/apolo_aura.webp',
    frameWidth: 240,
    frameHeight: 340,
    frameCount: 16,
    fps: 10,
    footAnchorY: 286,
    footAnchorRatio: 286 / 340,
    centerOffsetX: 0.2,
    uiScale: 1.12,
    fightScale: 2.08,
  },
  hades: {
    god: 'hades',
    src: '/images/auras/hades_aura.webp',
    frameWidth: 216,
    frameHeight: 308,
    frameCount: 18,
    fps: 6.5,
    footAnchorY: 268,
    footAnchorRatio: 268 / 308,
    centerOffsetX: 0.11,
    uiScale: 1.06,
    fightScale: 1.95,
  },
  athena: {
    god: 'athena',
    src: '/images/auras/atenea_aura.webp',
    frameWidth: 216,
    frameHeight: 308,
    frameCount: 18,
    fps: 6.5,
    footAnchorY: 267,
    footAnchorRatio: 267 / 308,
    centerOffsetX: -0.3,
    uiScale: 1.06,
    fightScale: 1.94,
  },
  poseidon: {
    god: 'poseidon',
    src: '/images/auras/poseidon_aura.webp',
    frameWidth: 252,
    frameHeight: 340,
    frameCount: 16,
    fps: 10,
    footAnchorY: 256,
    footAnchorRatio: 256 / 340,
    centerOffsetX: 0.2,
    uiScale: 1.06,
    fightScale: 2.08,
  },
};

export const getPantheonAuraSprite = (
  god: GodName | null | undefined,
): PantheonAuraSpriteSpec | null => {
  if (!god) {
    return null;
  }

  return PANTHEON_AURA_SPRITES[god] ?? null;
};
