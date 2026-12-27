import {
  extractHeroEquippedVisuals,
  resolveBruteHeroAppearance,
  type BruteForRender,
  type PantheonHeroAppearance,
  type PantheonHeroEquippedVisuals,
} from '@labrute/core';
import {
  renderBackArmSkinSvg,
  renderBackLegSkinSvg,
  renderFrontArmSkinSvg,
  renderFrontLegSkinSvg,
  renderGroundShadowSvg,
  renderTorsoSkinSvg,
} from './bodyParts';
import {
  doesEquippedHelmetHideHairCrown,
  renderEquippedAmuletSvg,
  renderEquippedArmorSvg,
  renderEquippedHelmetSvg,
  renderEquippedRingSvg,
} from './equipmentOverlays';
import { renderHeadFaceSvg } from './faceParts';
import {
  renderHairBackSvg,
  renderHairFrontSvg,
} from './hairParts';
import {
  getHeroBuildMetrics,
  getHeroRigPivots,
  HERO_LAYER_ORDER,
  HERO_VIEWBOX_HEIGHT,
  HERO_VIEWBOX_WIDTH,
  type HeroLayerName,
  type HeroRenderContext,
} from './heroMetrics';
import {
  renderChestStarterSvg,
  renderFootwearLegSvg,
  renderSkirtStarterSvg,
  renderWristWrapSvg,
} from './outfitParts';

export type HeroLayersMarkup = Record<HeroLayerName, string>;

export type HeroRigLimbKey =
  | 'backHair'
  | 'backArm'
  | 'backLeg'
  | 'torso'
  | 'frontLeg'
  | 'head'
  | 'frontArm';

export type HeroCropMode = 'full' | 'head' | 'bust';

export const HERO_CROP_VIEWBOX: Record<HeroCropMode, string> = {
  full: `0 0 ${HERO_VIEWBOX_WIDTH} ${HERO_VIEWBOX_HEIGHT}`,
  head: '35 16 130 130',
  bust: '28 22 144 128',
};

export const createHeroRenderContext = (params: {
  appearance: PantheonHeroAppearance;
  equippedVisuals?: PantheonHeroEquippedVisuals | null;
  idPrefix: string;
  strokeScale?: number;
}): HeroRenderContext => {
  const safePrefix = params.idPrefix.replace(/[^a-zA-Z0-9_-]/g, '');
  const visuals = params.equippedVisuals ?? undefined;

  return {
    appearance: params.appearance,
    equippedVisuals: visuals,
    metrics: getHeroBuildMetrics(params.appearance.gender, params.appearance.bodyBuild),
    pivots: getHeroRigPivots(params.appearance.gender, params.appearance.bodyBuild),
    idPrefix: safePrefix || 'hero',
    hideHairCrown: doesEquippedHelmetHideHairCrown({
      appearance: params.appearance,
      equippedVisuals: visuals,
    }),
    strokeScale: params.strokeScale ?? 1,
  };
};

export const buildHeroLayers = (ctx: HeroRenderContext): HeroLayersMarkup => ({
  groundShadow: renderGroundShadowSvg(),
  hairBack: renderHairBackSvg(ctx),
  backArm: (
    renderBackArmSkinSvg(ctx)
    + renderWristWrapSvg(ctx, 'back')
  ),
  backLeg: (
    renderBackLegSkinSvg(ctx)
    + renderFootwearLegSvg(ctx, 'back')
  ),
  torsoBase: (
    renderTorsoSkinSvg(ctx)
    + renderSkirtStarterSvg(ctx)
    + renderChestStarterSvg(ctx)
  ),
  frontLeg: (
    renderFrontLegSkinSvg(ctx)
    + renderFootwearLegSvg(ctx, 'front')
  ),
  equippedTorso: (
    renderEquippedArmorSvg(ctx)
    + renderEquippedAmuletSvg(ctx)
  ),
  headFace: renderHeadFaceSvg(ctx),
  hairFront: renderHairFrontSvg(ctx),
  equippedHelmet: renderEquippedHelmetSvg(ctx),
  frontArm: (
    renderFrontArmSkinSvg(ctx)
    + renderWristWrapSvg(ctx, 'front')
    + renderEquippedRingSvg(ctx)
    + '<g data-anchor="weaponHandAnchor" '
    + `transform="translate(${ctx.pivots.weaponHandAnchor.x} ${ctx.pivots.weaponHandAnchor.y})" />`
  ),
});

/**
 * Produces the strict 11-layer SVG body inner markup in canonical Z-order.
 */
export const buildHeroInnerSvg = (
  ctx: HeroRenderContext,
  options?: {
    showGroundShadow?: boolean;
    crop?: HeroCropMode;
  },
): string => {
  const layers = buildHeroLayers(ctx);
  const showShadow = options?.showGroundShadow !== false && (options?.crop ?? 'full') === 'full';
  const showLowerBody = (options?.crop ?? 'full') !== 'head';

  return HERO_LAYER_ORDER.map((layerName) => {
    if (layerName === 'groundShadow' && !showShadow) {
      return '';
    }

    if (
      !showLowerBody
      && (layerName === 'backArm'
        || layerName === 'backLeg'
        || layerName === 'frontLeg'
        || layerName === 'frontArm'
        || layerName === 'equippedTorso')
    ) {
      return '';
    }

    const content = layerName === 'torsoBase' && !showLowerBody
      ? renderTorsoSkinSvg(ctx)
      : layers[layerName];

    if (!content) {
      return '';
    }

    return `<g data-layer="${layerName}">${content}</g>`;
  }).join('');
};

/**
 * Produces a standalone SVG document string for either full-body rendering,
 * HUD busts, or isolated limb spritesheets inside `PantheonHeroPixiRig`.
 */
export const buildHeroStandaloneSvg = (params: {
  appearance: PantheonHeroAppearance;
  equippedVisuals?: PantheonHeroEquippedVisuals | null;
  idPrefix: string;
  crop?: HeroCropMode;
  showGroundShadow?: boolean;
  looking?: 'left' | 'right';
  width?: number;
  height?: number;
}): string => {
  const crop = params.crop ?? 'full';
  const viewBox = HERO_CROP_VIEWBOX[crop];

  const ctx = createHeroRenderContext({
    appearance: params.appearance,
    equippedVisuals: params.equippedVisuals,
    idPrefix: params.idPrefix,
  });

  const inner = buildHeroInnerSvg(ctx, {
    showGroundShadow: params.showGroundShadow,
    crop,
  });

  const flipped = params.looking === 'left';

  const body = flipped
    ? `<g transform="translate(${HERO_VIEWBOX_WIDTH} 0) scale(-1 1)">${inner}</g>`
    : inner;

  const wAttr = params.width ? ` width="${params.width}"` : '';
  const hAttr = params.height ? ` height="${params.height}"` : '';

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"${wAttr}${hAttr}>`
    + body
    + '</svg>'
  );
};

/**
 * Produces standalone SVG documents for each articulated limb group of
 * `PantheonHeroPixiRig`, all aligned inside the shared 200x260 coordinate frame.
 */
export const buildHeroLimbSvgs = (params: {
  appearance: PantheonHeroAppearance;
  equippedVisuals?: PantheonHeroEquippedVisuals | null;
  idPrefix: string;
}): Record<HeroRigLimbKey, string> => {
  const ctx = createHeroRenderContext({
    appearance: params.appearance,
    equippedVisuals: params.equippedVisuals,
    idPrefix: params.idPrefix,
  });

  const layers = buildHeroLayers(ctx);

  const wrap = (key: string, content: string): string => (
    '<svg xmlns="http://www.w3.org/2000/svg" '
    + `viewBox="0 0 ${HERO_VIEWBOX_WIDTH} ${HERO_VIEWBOX_HEIGHT}" `
    + `width="${HERO_VIEWBOX_WIDTH * 2}" height="${HERO_VIEWBOX_HEIGHT * 2}">`
    + `<g data-limb="${key}">${content}</g>`
    + '</svg>'
  );

  return {
    backHair: wrap('backHair', layers.hairBack),
    backArm: wrap('backArm', layers.backArm),
    backLeg: wrap('backLeg', layers.backLeg),
    torso: wrap('torso', layers.torsoBase + layers.equippedTorso),
    frontLeg: wrap('frontLeg', layers.frontLeg),
    head: wrap('head', layers.headFace + layers.hairFront + layers.equippedHelmet),
    frontArm: wrap('frontArm', layers.frontArm),
  };
};

export const resolveBruteHeroRenderProps = (brute: BruteForRender): {
  appearance: PantheonHeroAppearance;
  equippedVisuals?: PantheonHeroEquippedVisuals;
} => {
  const appearance = resolveBruteHeroAppearance({
    id: brute.id,
    name: brute.name,
    gender: brute.gender,
    heroAppearance: brute.heroAppearance,
  });

  const fromItems = extractHeroEquippedVisuals(brute.equipmentItems);
  const equippedVisuals = fromItems ?? brute.equippedVisuals ?? undefined;

  return {
    appearance,
    equippedVisuals,
  };
};
