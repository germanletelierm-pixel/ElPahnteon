import {
  HERO_SKIN_PALETTES,
  HERO_TATTOO_PALETTES,
} from '@labrute/core';
import {
  HERO_CENTER_X,
  HERO_FOOT_ANCHOR_Y,
  HERO_OUTLINE,
  type HeroRenderContext,
  sw,
} from './heroMetrics';

export const renderGroundShadowSvg = (): string => (
  `<ellipse cx="${HERO_CENTER_X}" cy="${HERO_FOOT_ANCHOR_Y + 1}" rx="37" ry="9" `
  + 'fill="#1F1209" opacity="0.34"/>'
  + `<ellipse cx="${HERO_CENTER_X}" cy="${HERO_FOOT_ANCHOR_Y}" rx="28" ry="6" `
  + 'fill="#140A04" opacity="0.22"/>'
);

const renderBodyTattooSvg = (ctx: HeroRenderContext, area: 'torso' | 'frontArm'): string => {
  const { bodyTattoo, tattooColor } = ctx.appearance;

  if (bodyTattoo === 'none') {
    return '';
  }

  const ink = HERO_TATTOO_PALETTES[tattooColor];
  const cx = HERO_CENTER_X;
  const sY = ctx.metrics.shoulderY;
  const shW = ctx.metrics.shoulderHalfW;

  if (area === 'frontArm') {
    const ax = cx - shW - 2;

    if (bodyTattoo === 'shoulder_tribal') {
      return (
        `<path d="M${ax - 3} ${sY + 5} C${ax + 6} ${sY + 3}, ${ax + 9} ${sY + 12}, `
        + `${ax + 1} ${sY + 17} C${ax - 5} ${sY + 20}, ${ax - 4} ${sY + 27}, `
        + `${ax + 4} ${sY + 28}" fill="none" stroke="${ink}" stroke-width="2.2" `
        + 'stroke-linecap="round" opacity="0.82"/>'
        + `<path d="M${ax - 5} ${sY + 11} L${ax + 4} ${sY + 11} M${ax - 4} ${sY + 22} `
        + `L${ax + 3} ${sY + 22}" stroke="${ink}" stroke-width="1.6" `
        + 'stroke-linecap="round" opacity="0.78"/>'
      );
    }

    if (bodyTattoo === 'arm_olympus_runes') {
      return (
        `<path d="M${ax - 4} ${sY + 12} L${ax + 6} ${sY + 12} L${ax + 6} ${sY + 16} `
        + `L${ax + 1} ${sY + 16} L${ax + 1} ${sY + 14} M${ax - 4} ${sY + 22} `
        + `L${ax + 5} ${sY + 22}" fill="none" stroke="${ink}" stroke-width="1.9" `
        + 'stroke-linecap="round" opacity="0.82"/>'
        + `<path d="M${ax - 2} ${sY + 27} L${ax + 2} ${sY + 32} L${ax + 5} ${sY + 27}" `
        + `fill="none" stroke="${ink}" stroke-width="1.6" opacity="0.78"/>`
      );
    }

    if (bodyTattoo === 'laurel_armband') {
      return (
        `<path d="M${ax - 6} ${sY + 18} Q${ax + 1} ${sY + 22} ${ax + 7} ${sY + 17}" `
        + `fill="none" stroke="${ink}" stroke-width="1.8" opacity="0.85"/>`
        + `<ellipse cx="${ax - 2}" cy="${sY + 16}" rx="2.6" ry="1.4" transform="rotate(-32 ${ax - 2} ${sY + 16})" fill="${ink}" opacity="0.8"/>`
        + `<ellipse cx="${ax + 3}" cy="${sY + 16}" rx="2.6" ry="1.4" transform="rotate(28 ${ax + 3} ${sY + 16})" fill="${ink}" opacity="0.8"/>`
      );
    }

    if (bodyTattoo === 'spartan_stripes') {
      return (
        `<path d="M${ax - 6} ${sY + 10} L${ax + 6} ${sY + 7} `
        + `M${ax - 6} ${sY + 16} L${ax + 6} ${sY + 13}" stroke="${ink}" `
        + 'stroke-width="2.6" stroke-linecap="round" opacity="0.78"/>'
      );
    }

    return '';
  }

  // Torso tattoos
  if (bodyTattoo === 'chest_scar_slash') {
    return (
      `<path d="M${cx - 12} ${sY + 9} Q${cx + 2} ${sY + 22} ${cx + 12} ${sY + 33}" `
      + 'fill="none" stroke="#8C3328" stroke-width="2.3" stroke-linecap="round" opacity="0.82"/>'
      + `<path d="M${cx - 11} ${sY + 10} Q${cx + 3} ${sY + 23} ${cx + 13} ${sY + 34}" `
      + 'fill="none" stroke="#F8D7CA" stroke-width="1.1" stroke-linecap="round" opacity="0.72"/>'
      + `<path d="M${cx - 6} ${sY + 13} L${cx - 4} ${sY + 17} M${cx + 2} ${sY + 21} `
      + `L${cx + 4} ${sY + 25}" stroke="#8C3328" stroke-width="1.2" opacity="0.65"/>`
    );
  }

  if (bodyTattoo === 'laurel_armband') {
    return (
      `<path d="M${cx + 4} ${sY + 10} Q${cx + 14} ${sY + 14} ${cx + 18} ${sY + 24}" `
      + `fill="none" stroke="${ink}" stroke-width="1.6" stroke-linecap="round" opacity="0.8"/>`
      + `<ellipse cx="${cx + 9}" cy="${sY + 9}" rx="3.2" ry="1.5" transform="rotate(-25 ${cx + 9} ${sY + 9})" fill="${ink}" opacity="0.78"/>`
      + `<ellipse cx="${cx + 14}" cy="${sY + 13}" rx="3.2" ry="1.5" transform="rotate(18 ${cx + 14} ${sY + 13})" fill="${ink}" opacity="0.78"/>`
      + `<ellipse cx="${cx + 16}" cy="${sY + 19}" rx="3" ry="1.4" transform="rotate(55 ${cx + 16} ${sY + 19})" fill="${ink}" opacity="0.78"/>`
    );
  }

  if (bodyTattoo === 'spartan_stripes') {
    return (
      `<path d="M${cx - shW + 7} ${sY + 6} L${cx + 2} ${sY + 19} `
      + `M${cx - shW + 11} ${sY + 2} L${cx + 6} ${sY + 15}" `
      + `stroke="${ink}" stroke-width="2.7" stroke-linecap="round" opacity="0.72"/>`
    );
  }

  if (bodyTattoo === 'shoulder_tribal') {
    return (
      `<path d="M${cx + 6} ${sY + 6} C${cx + 14} ${sY + 5}, ${cx + 18} ${sY + 12}, `
      + `${cx + 13} ${sY + 17} C${cx + 9} ${sY + 20}, ${cx + 5} ${sY + 14}, ${cx + 9} ${sY + 11}" `
      + `fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round" opacity="0.75"/>`
    );
  }

  if (bodyTattoo === 'arm_olympus_runes') {
    return (
      `<path d="M${cx - 8} ${sY + 11} L${cx + 8} ${sY + 11} M${cx - 5} ${sY + 16} `
      + `L${cx + 5} ${sY + 16}" stroke="${ink}" stroke-width="1.6" stroke-linecap="round" `
      + 'opacity="0.68"/>'
    );
  }

  return '';
};

export const renderTorsoSkinSvg = (ctx: HeroRenderContext): string => {
  const skin = HERO_SKIN_PALETTES[ctx.appearance.skinTone];
  const m = ctx.metrics;
  const cx = HERO_CENTER_X;
  const isFemale = ctx.appearance.gender === 'female';
  const sY = m.shoulderY;
  const shW = m.shoulderHalfW;
  const wW = m.waistHalfW;
  const hW = m.hipHalfW;
  const line = sw(ctx, 2.7);

  // Neck column + upper trapezius connecting head smoothly to torso
  const neckPath = (
    `M${cx - (isFemale ? 7 : 10)} ${sY - 12} `
    + `L${cx - (isFemale ? 7.5 : 10.5)} ${sY + 2} `
    + `Q${cx} ${sY + 6} ${cx + (isFemale ? 8 : 11)} ${sY + 2} `
    + `L${cx + (isFemale ? 7.5 : 10)} ${sY - 12} Z`
  );

  // Torso contour (female hourglass vs male broad heroic V-taper)
  const torsoPath = (
    `M${cx - shW} ${sY + 3} `
    + `Q${cx - shW + 2} ${sY - 4} ${cx - (isFemale ? 9 : 13)} ${sY - 3} `
    + `Q${cx} ${sY + 1} ${cx + (isFemale ? 10 : 14)} ${sY - 3} `
    + `Q${cx + shW - 2} ${sY - 3} ${cx + shW} ${sY + 4} `
    + `C${cx + shW - 1} ${sY + 18}, ${cx + wW + 1} ${sY + 28}, ${cx + wW} ${sY + 38} `
    + `Q${cx + hW} ${sY + 49} ${cx + hW - 2} ${sY + 56} `
    + `L${cx - hW + 2} ${sY + 56} `
    + `Q${cx - hW} ${sY + 49} ${cx - wW} ${sY + 38} `
    + `C${cx - wW - 1} ${sY + 28}, ${cx - shW + 1} ${sY + 18}, ${cx - shW} ${sY + 3} Z`
  );

  const shadowBand = (
    `M${cx + wW * 0.15} ${sY} `
    + `Q${cx + shW - 3} ${sY + 1} ${cx + shW} ${sY + 5} `
    + `C${cx + shW - 2} ${sY + 20}, ${cx + wW} ${sY + 30}, ${cx + wW} ${sY + 39} `
    + `L${cx + hW - 2} ${sY + 55} L${cx + 4} ${sY + 55} `
    + `C${cx + 8} ${sY + 36}, ${cx + 8} ${sY + 18}, ${cx + wW * 0.15} ${sY} Z`
  );

  const anatomyLines = isFemale
    ? (
      `<path d="M${cx - 9} ${sY + 5} Q${cx} ${sY + 9} ${cx + 9} ${sY + 5}" `
      + `fill="none" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.4)}" stroke-linecap="round" opacity="0.55"/>`
      + `<path d="M${cx - 2} ${sY + 30} L${cx - 1} ${sY + 38}" `
      + `fill="none" stroke="${skin.shadow}" stroke-width="1.6" stroke-linecap="round"/>`
      + `<ellipse cx="${cx - 10}" cy="${sY + 15}" rx="7" ry="4" fill="${skin.highlight}" opacity="0.55"/>`
    )
    : (
      `<path d="M${cx - 14} ${sY + 7} Q${cx} ${sY + 10} ${cx + 15} ${sY + 6}" `
      + `fill="none" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.35)}" stroke-linecap="round" opacity="0.45"/>`
      + `<path d="M${cx - 16} ${sY + 19} Q${cx - 7} ${sY + 23} ${cx + 1} ${sY + 18} `
      + `Q${cx + 10} ${sY + 23} ${cx + 17} ${sY + 18}" `
      + `fill="none" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.55)}" stroke-linecap="round" opacity="0.58"/>`
      + `<path d="M${cx + 1} ${sY + 18} L${cx + 1} ${sY + 41} `
      + `M${cx - 8} ${sY + 29} Q${cx + 1} ${sY + 31} ${cx + 9} ${sY + 28} `
      + `M${cx - 7} ${sY + 37} Q${cx + 1} ${sY + 39} ${cx + 8} ${sY + 36}" `
      + `fill="none" stroke="${skin.shadow}" stroke-width="1.75" stroke-linecap="round"/>`
      + `<ellipse cx="${cx - 9}" cy="${sY + 13}" rx="7.5" ry="4" fill="${skin.highlight}" opacity="0.55"/>`
    );

  return (
    '<g data-part="torso-skin">'
    + `<path d="${neckPath}" fill="${skin.base}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
    + `<ellipse cx="${cx + 1}" cy="${sY - 3}" rx="${isFemale ? 7 : 10}" ry="4" fill="${skin.shadow}" opacity="0.72"/>`
    + `<path d="${torsoPath}" fill="${skin.base}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
    + `<path d="${shadowBand}" fill="${skin.shadow}" opacity="0.62"/>`
    + anatomyLines
    + renderBodyTattooSvg(ctx, 'torso')
    + '</g>'
  );
};

export const renderBackArmSkinSvg = (ctx: HeroRenderContext): string => {
  const skin = HERO_SKIN_PALETTES[ctx.appearance.skinTone];
  const m = ctx.metrics;
  const cx = HERO_CENTER_X;
  const shX = cx + m.shoulderHalfW - 2;
  const sY = m.shoulderY + 2;
  const t = m.armThickness;
  const line = sw(ctx, 2.7);

  // Back arm positioned right/behind torso in 3/4 guard stance
  return (
    '<g data-part="back-arm-skin">'
    + `<path d="M${shX - 2} ${sY - 2} `
    + `C${shX + t + 3} ${sY - 1}, ${shX + t + 9} ${sY + 14}, ${shX + t + 9} ${sY + 29} `
    + `C${shX + t + 10} ${sY + 38}, ${shX + t + 7} ${sY + 46}, ${shX + t + 2} ${sY + 48} `
    + `L${shX - 3} ${sY + 44} `
    + `C${shX} ${sY + 34}, ${shX - 1} ${sY + 18}, ${shX - 2} ${sY - 2} Z" `
    + `fill="${skin.shadow}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
    + `<ellipse cx="${shX + 4}" cy="${sY + 10}" rx="${t * 0.45}" ry="6" fill="${skin.base}" opacity="0.8"/>`
    // Fist in 3/4 view
    + `<path d="M${shX + 1} ${sY + 43} `
    + `C${shX + 8} ${sY + 40}, ${shX + 14} ${sY + 44}, ${shX + 13} ${sY + 52} `
    + `C${shX + 12} ${sY + 57}, ${shX + 3} ${sY + 58}, ${shX - 1} ${sY + 53} `
    + `C${shX - 3} ${sY + 49}, ${shX - 1} ${sY + 45}, ${shX + 1} ${sY + 43} Z" `
    + `fill="${skin.shadow}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
    + `<path d="M${shX + 3} ${sY + 50} L${shX + 10} ${sY + 51} M${shX + 4} ${sY + 54} L${shX + 10} ${sY + 54}" `
    + `stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.3)}" stroke-linecap="round"/>`
    + '</g>'
  );
};

export const renderFrontArmSkinSvg = (ctx: HeroRenderContext): string => {
  const skin = HERO_SKIN_PALETTES[ctx.appearance.skinTone];
  const m = ctx.metrics;
  const cx = HERO_CENTER_X;
  const shX = cx - m.shoulderHalfW + 2;
  const sY = m.shoulderY + 2;
  const t = m.armThickness;
  const line = sw(ctx, 2.7);

  // Front arm bent forward at elbow with deltoid cap & sculpted heroic fist
  return (
    '<g data-part="front-arm-skin">'
    + `<path d="M${shX + 4} ${sY - 3} `
    + `C${shX - t - 4} ${sY - 2}, ${shX - t - 9} ${sY + 14}, ${shX - t - 8} ${sY + 28} `
    + `C${shX - t - 7} ${sY + 38}, ${shX - t - 3} ${sY + 45}, ${shX + 1} ${sY + 48} `
    + `L${shX + 9} ${sY + 44} `
    + `C${shX + 7} ${sY + 32}, ${shX + 8} ${sY + 17}, ${shX + 4} ${sY - 3} Z" `
    + `fill="${skin.base}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
    + `<path d="M${shX + 4} ${sY + 2} C${shX + 6} ${sY + 18}, ${shX + 6} ${sY + 33}, ${shX + 8} ${sY + 44} `
    + `L${shX + 2} ${sY + 46} C${shX + 1} ${sY + 33}, ${shX - 1} ${sY + 18}, ${shX + 4} ${sY + 2} Z" `
    + `fill="${skin.shadow}" opacity="0.62"/>`
    + `<ellipse cx="${shX - 3}" cy="${sY + 9}" rx="${t * 0.45}" ry="6.5" fill="${skin.highlight}" opacity="0.58"/>`
    + renderBodyTattooSvg(ctx, 'frontArm')
    // Forward fist anchored around weaponHandAnchor
    + `<path d="M${shX - 8} ${sY + 43} `
    + `C${shX - 1} ${sY + 40}, ${shX + 8} ${sY + 43}, ${shX + 7} ${sY + 51} `
    + `C${shX + 6} ${sY + 57}, ${shX - 5} ${sY + 59}, ${shX - 10} ${sY + 53} `
    + `C${shX - 12} ${sY + 49}, ${shX - 11} ${sY + 45}, ${shX - 8} ${sY + 43} Z" `
    + `fill="${skin.base}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
    + `<path d="M${shX - 5} ${sY + 50} L${shX + 4} ${sY + 50} M${shX - 4} ${sY + 54} L${shX + 4} ${sY + 54}" `
    + `stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.35)}" stroke-linecap="round"/>`
    + `<path d="M${shX - 3} ${sY + 43} Q${shX + 2} ${sY + 46} ${shX - 1} ${sY + 50}" `
    + `fill="none" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.3)}" stroke-linecap="round"/>`
    + '</g>'
  );
};

export const renderBackLegSkinSvg = (ctx: HeroRenderContext): string => {
  const skin = HERO_SKIN_PALETTES[ctx.appearance.skinTone];
  const m = ctx.metrics;
  const cx = HERO_CENTER_X;
  const legW = m.legThickness;
  const lx = cx + 14;
  const line = sw(ctx, 2.7);

  return (
    '<g data-part="back-leg-skin">'
    + `<path d="M${lx - legW * 0.72} 178 `
    + `L${lx + legW * 0.72} 178 `
    + `C${lx + legW * 0.92} 195, ${lx + legW * 0.95} 214, ${lx + legW * 0.65} 230 `
    + `L${lx + legW * 1.1} 234 `
    + `Q${lx + legW * 1.15} 239 ${lx + legW * 0.45} 239 `
    + `L${lx - legW * 0.6} 238 `
    + `Q${lx - legW * 0.85} 235 ${lx - legW * 0.55} 229 `
    + `C${lx - legW * 0.75} 212, ${lx - legW * 0.82} 195, ${lx - legW * 0.72} 178 Z" `
    + `fill="${skin.shadow}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
    + `<ellipse cx="${lx - 1}" cy="204" rx="${legW * 0.36}" ry="5" fill="${skin.base}" opacity="0.55"/>`
    + `<path d="M${lx + 2} 232 L${lx + 4} 238 M${lx + 6} 233 L${lx + 8} 238" `
    + `stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.2)}" stroke-linecap="round"/>`
    + '</g>'
  );
};

export const renderFrontLegSkinSvg = (ctx: HeroRenderContext): string => {
  const skin = HERO_SKIN_PALETTES[ctx.appearance.skinTone];
  const m = ctx.metrics;
  const cx = HERO_CENTER_X;
  const legW = m.legThickness;
  const lx = cx - 13;
  const line = sw(ctx, 2.7);

  return (
    '<g data-part="front-leg-skin">'
    + `<path d="M${lx - legW * 0.78} 178 `
    + `L${lx + legW * 0.78} 178 `
    + `C${lx + legW * 0.88} 196, ${lx + legW * 0.9} 214, ${lx + legW * 0.68} 230 `
    + `L${lx + legW * 1.15} 234 `
    + `Q${lx + legW * 1.18} 240 ${lx + legW * 0.45} 240 `
    + `L${lx - legW * 0.66} 239 `
    + `Q${lx - legW * 0.9} 235 ${lx - legW * 0.62} 229 `
    + `C${lx - legW * 0.88} 212, ${lx - legW * 0.94} 196, ${lx - legW * 0.78} 178 Z" `
    + `fill="${skin.base}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
    + `<path d="M${lx + legW * 0.25} 180 C${lx + legW * 0.6} 198, ${lx + legW * 0.56} 216, ${lx + legW * 0.4} 230 `
    + `L${lx + legW * 0.68} 230 C${lx + legW * 0.88} 214, ${lx + legW * 0.86} 195, ${lx + legW * 0.76} 180 Z" `
    + `fill="${skin.shadow}" opacity="0.62"/>`
    + `<path d="M${lx - 3} 202 Q${lx + 1} 206 ${lx + 4} 202" `
    + `fill="none" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.35)}" stroke-linecap="round" opacity="0.52"/>`
    + `<ellipse cx="${lx - 3}" cy="195" rx="${legW * 0.28}" ry="7" fill="${skin.highlight}" opacity="0.52"/>`
    + `<path d="M${lx + 2} 233 L${lx + 4} 239 M${lx + 6} 234 L${lx + 8} 239" `
    + `stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.25)}" stroke-linecap="round"/>`
    + '</g>'
  );
};
