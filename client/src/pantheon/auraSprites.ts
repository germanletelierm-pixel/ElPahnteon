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
};

/**
 * Manifest of all 7 official animated WebP aura spritesheets
 * (3888×308 each, <= 4096px WebGL limit).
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
  },
  apollo: {
    god: 'apollo',
    src: '/images/auras/apolo_aura.webp',
    frameWidth: 216,
    frameHeight: 308,
    frameCount: 18,
    fps: 10,
    footAnchorY: 266,
    footAnchorRatio: 266 / 308,
  },
  hades: {
    god: 'hades',
    src: '/images/auras/hades_aura.webp',
    frameWidth: 216,
    frameHeight: 308,
    frameCount: 18,
    fps: 12,
    footAnchorY: 268,
    footAnchorRatio: 268 / 308,
  },
  athena: {
    god: 'athena',
    src: '/images/auras/atenea_aura.webp',
    frameWidth: 216,
    frameHeight: 308,
    frameCount: 18,
    fps: 12,
    footAnchorY: 267,
    footAnchorRatio: 267 / 308,
  },
  poseidon: {
    god: 'poseidon',
    src: '/images/auras/poseidon_aura.webp',
    frameWidth: 216,
    frameHeight: 308,
    frameCount: 18,
    fps: 10,
    footAnchorY: 252,
    footAnchorRatio: 252 / 308,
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
