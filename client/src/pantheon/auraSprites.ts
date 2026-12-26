import type { GodName } from '@labrute/prisma';

export type PantheonSpriteSheetGod = Exclude<GodName, 'apollo'>;

export type PantheonAuraSpriteSpec = {
  god: PantheonSpriteSheetGod;
  src: string;
  frameWidth: number;
  frameHeight: number;
  frameCount: number;
  fps: number;
  footAnchorY: number;
  footAnchorRatio: number;
};

/**
 * Manifest of the 6 official animated WebP aura spritesheets (3888×308 each, <= 4096px WebGL limit).
 * Apollo intentionally uses its restored clean 12-ray procedural solar halo instead of a spritesheet.
 */
export const PANTHEON_AURA_SPRITES: Record<PantheonSpriteSheetGod, PantheonAuraSpriteSpec> = {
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
    fps: 12,
    footAnchorY: 268,
    footAnchorRatio: 268 / 308,
  },
};

export const getPantheonAuraSprite = (
  god: GodName | null | undefined,
): PantheonAuraSpriteSpec | null => {
  if (!god || god === 'apollo') {
    return null;
  }

  return PANTHEON_AURA_SPRITES[god] ?? null;
};
