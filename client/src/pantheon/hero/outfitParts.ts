import { HERO_OUTFIT_PALETTES } from '@labrute/core';
import {
  HERO_CENTER_X,
  HERO_OUTLINE,
  type HeroRenderContext,
  sw,
} from './heroMetrics';

const drawBeltBuckle = (cx: number, y: number, line: string): string => (
  `<circle cx="${cx}" cy="${y}" r="8.2" fill="#D4A238" stroke="${HERO_OUTLINE}" stroke-width="${line}"/>`
  + `<circle cx="${cx}" cy="${y}" r="4.6" fill="#F2CD6B" stroke="${HERO_OUTLINE}" stroke-width="1.2"/>`
  + `<circle cx="${cx - 1.5}" cy="${y - 1.5}" r="1.4" fill="#FFF7D1"/>`
);

export const renderSkirtStarterSvg = (ctx: HeroRenderContext): string => {
  const { skirtStarter, skirtColor } = ctx.appearance;
  const pal = HERO_OUTFIT_PALETTES[skirtColor];
  const m = ctx.metrics;
  const cx = HERO_CENTER_X;
  const sY = m.shoulderY;
  const wW = m.waistHalfW;
  const hW = m.hipHalfW;
  const beltY = sY + 41;
  const line = sw(ctx, 2.5);

  const beltMarkup = (
    `<path d="M${cx - wW - 2} ${beltY - 4} Q${cx} ${beltY + 1} ${cx + wW + 2} ${beltY - 4} `
    + `L${cx + wW + 3} ${beltY + 6} Q${cx} ${beltY + 11} ${cx - wW - 3} ${beltY + 6} Z" `
    + `fill="#6B3D1F" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
    + `<circle cx="${cx - wW + 4}" cy="${beltY + 2}" r="1.8" fill="#E6BD5A"/>`
    + `<circle cx="${cx + wW - 4}" cy="${beltY + 2}" r="1.8" fill="#E6BD5A"/>`
  );

  if (skirtStarter === 'pleated_linen') {
    const skirtTop = beltY + 4;
    const skirtBot = 199;
    const leftX = cx - hW - 7;
    const rightX = cx + hW + 7;

    return (
      '<g data-part="skirt-starter">'
      + `<path d="M${cx - wW - 1} ${skirtTop} L${leftX} ${skirtBot} `
      + `Q${cx} ${skirtBot + 7} ${rightX} ${skirtBot} L${cx + wW + 1} ${skirtTop} Z" `
      + `fill="${pal.base}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
      + `<path d="M${cx + 4} ${skirtTop + 2} L${cx + 12} ${skirtBot + 2} L${rightX} ${skirtBot} L${cx + wW + 1} ${skirtTop} Z" fill="${pal.shadow}" opacity="0.65"/>`
      + `<path d="M${cx - 12} ${skirtTop + 3} L${cx - 18} ${skirtBot + 1} `
      + `M${cx - 2} ${skirtTop + 4} L${cx - 5} ${skirtBot + 3} `
      + `M${cx + 9} ${skirtTop + 3} L${cx + 14} ${skirtBot + 2}" `
      + `stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.5)}" stroke-linecap="round"/>`
      + `<path d="M${leftX + 1} ${skirtBot - 5} Q${cx} ${skirtBot + 2} ${rightX - 1} ${skirtBot - 5}" `
      + `fill="none" stroke="${pal.shadow}" stroke-width="3.2"/>`
      + beltMarkup
      + drawBeltBuckle(cx + 1, beltY + 2, sw(ctx, 1.9))
      + '</g>'
    );
  }

  if (skirtStarter === 'studded_leather' || skirtStarter === 'roman_pteruges') {
    const stripCount = skirtStarter === 'studded_leather' ? 6 : 5;
    const totalW = (hW + 6) * 2;
    const stripW = totalW / stripCount;
    const strips: string[] = [];

    for (let i = 0; i < stripCount; i += 1) {
      const sx = (cx - hW - 6) + (i * stripW);
      const flare = (i - (stripCount - 1) / 2) * 2.1;
      const topY = beltY + 4;
      const botY = skirtStarter === 'roman_pteruges' ? 202 : 196;

      strips.push(
        `<path d="M${sx + 1} ${topY} L${sx + flare - 1} ${botY - 6} `
        + `L${sx + stripW / 2 + flare} ${botY + 2} L${sx + stripW + flare - 1} ${botY - 6} `
        + `L${sx + stripW - 1} ${topY} Z" `
        + `fill="${i >= stripCount - 2 ? pal.shadow : pal.base}" `
        + `stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 2.0)}" stroke-linejoin="round"/>`,
      );

      if (skirtStarter === 'studded_leather') {
        strips.push(
          `<circle cx="${sx + stripW / 2 + flare * 0.45}" cy="${topY + 12}" r="1.9" fill="#E6BE62" stroke="${HERO_OUTLINE}" stroke-width="0.8"/>`,
        );
      } else {
        strips.push(
          `<path d="M${sx + 3 + flare * 0.5} ${botY - 12} L${sx + stripW - 3 + flare * 0.5} ${botY - 12}" stroke="#E6BE62" stroke-width="1.8"/>`,
        );
      }
    }

    return (
      '<g data-part="skirt-starter">'
      + strips.join('')
      + beltMarkup
      + drawBeltBuckle(cx + 1, beltY + 2, sw(ctx, 1.9))
      + '</g>'
    );
  }

  if (skirtStarter === 'split_battle_skirt') {
    return (
      '<g data-part="skirt-starter">'
      // Side armored flaps
      + `<path d="M${cx - wW - 2} ${beltY + 4} L${cx - hW - 9} 197 L${cx - 8} 193 L${cx - 6} ${beltY + 5} Z" `
      + `fill="${pal.base}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
      + `<path d="M${cx + wW + 2} ${beltY + 4} L${cx + hW + 9} 197 L${cx + 10} 193 L${cx + 8} ${beltY + 5} Z" `
      + `fill="${pal.shadow}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
      // Center V-tabard
      + `<path d="M${cx - 10} ${beltY + 5} L${cx + 12} ${beltY + 5} L${cx + 14} 197 L${cx + 1} 207 L${cx - 12} 197 Z" `
      + `fill="${pal.highlight}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
      + `<path d="M${cx - 6} 192 L${cx + 1} 200 L${cx + 8} 192" fill="none" stroke="#C99635" stroke-width="2.1"/>`
      + beltMarkup
      + drawBeltBuckle(cx + 1, beltY + 2, sw(ctx, 1.9))
      + '</g>'
    );
  }

  // spartan_kilt (bordered Greek meander style)
  return (
    '<g data-part="skirt-starter">'
    + `<path d="M${cx - wW - 2} ${beltY + 4} L${cx - hW - 8} 200 Q${cx} 206 ${cx + hW + 8} 200 L${cx + wW + 2} ${beltY + 4} Z" `
    + `fill="${pal.base}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
    + `<path d="M${cx + 6} ${beltY + 5} L${cx + 12} 202 L${cx + hW + 8} 200 L${cx + wW + 2} ${beltY + 4} Z" fill="${pal.shadow}" opacity="0.6"/>`
    + `<path d="M${cx - hW - 6} 193 Q${cx} 199 ${cx + hW + 6} 193" fill="none" stroke="#D9A842" stroke-width="4.2"/>`
    + `<path d="M${cx - hW - 6} 193 Q${cx} 199 ${cx + hW + 6} 193" fill="none" stroke="${HERO_OUTLINE}" stroke-width="1.3" stroke-dasharray="5 3"/>`
    + beltMarkup
    + drawBeltBuckle(cx + 1, beltY + 2, sw(ctx, 1.9))
    + '</g>'
  );
};

export const renderChestStarterSvg = (ctx: HeroRenderContext): string => {
  const { chestStarter, chestColor } = ctx.appearance;
  const pal = HERO_OUTFIT_PALETTES[chestColor];
  const m = ctx.metrics;
  const cx = HERO_CENTER_X;
  const sY = m.shoulderY;
  const shW = m.shoulderHalfW;
  const wW = m.waistHalfW;
  const line = sw(ctx, 2.4);

  if (chestStarter === 'linen_wrap_top') {
    // Classic female warrior wrapped band top from reference sheet
    return (
      '<g data-part="chest-starter">'
      + `<path d="M${cx - shW + 4} ${sY + 8} L${cx + shW - 3} ${sY + 12} `
      + `L${cx + wW + 1} ${sY + 26} Q${cx} ${sY + 30} ${cx - wW - 1} ${sY + 26} Z" `
      + `fill="${pal.base}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
      + `<path d="M${cx + 5} ${sY + 10} L${cx + shW - 3} ${sY + 12} L${cx + wW + 1} ${sY + 26} L${cx + 7} ${sY + 27} Z" fill="${pal.shadow}" opacity="0.62"/>`
      + `<path d="M${cx - wW + 1} ${sY + 15} Q${cx} ${sY + 20} ${cx + wW} ${sY + 18} `
      + `M${cx - wW} ${sY + 22} Q${cx + 2} ${sY + 17} ${cx + wW} ${sY + 23}" `
      + `fill="none" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.45)}"/>`
      // Diagonal shoulder strap
      + `<path d="M${cx + 8} ${sY} L${cx + 15} ${sY} L${cx + 4} ${sY + 26} L${cx - 3} ${sY + 26} Z" `
      + `fill="${pal.shadow}" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.6)}"/>`
      + '</g>'
    );
  }

  if (chestStarter === 'single_pauldron_strap') {
    // Classic male warrior riveted shoulder pauldron + diagonal strap from reference sheet!
    return (
      '<g data-part="chest-starter">'
      // Diagonal leather chest strap
      + `<path d="M${cx - shW + 5} ${sY + 1} L${cx - shW + 14} ${sY - 1} `
      + `L${cx + wW + 1} ${sY + 38} L${cx + wW - 7} ${sY + 41} Z" `
      + `fill="${pal.base}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
      + `<circle cx="${cx - 6}" cy="${sY + 15}" r="2.2" fill="#E3B758" stroke="${HERO_OUTLINE}" stroke-width="0.9"/>`
      + `<circle cx="${cx + 8}" cy="${sY + 30}" r="2.2" fill="#E3B758" stroke="${HERO_OUTLINE}" stroke-width="0.9"/>`
      // Riveted leather/bronze single shoulder pauldron on hero's front shoulder
      + `<path d="M${cx - shW - 9} ${sY + 14} C${cx - shW - 10} ${sY - 2}, ${cx - shW + 10} ${sY - 7}, ${cx - shW + 18} ${sY + 2} `
      + `L${cx - shW + 14} ${sY + 19} Q${cx - shW - 1} ${sY + 23} ${cx - shW - 9} ${sY + 14} Z" `
      + `fill="${pal.base}" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 2.6)}" stroke-linejoin="round"/>`
      + `<path d="M${cx - shW - 5} ${sY + 6} Q${cx - shW + 5} ${sY + 1} ${cx - shW + 16} ${sY + 7}" `
      + `fill="none" stroke="${pal.highlight}" stroke-width="2.2" stroke-linecap="round" opacity="0.65"/>`
      + `<circle cx="${cx - shW - 3}" cy="${sY + 13}" r="2.1" fill="#E8BE5E" stroke="${HERO_OUTLINE}" stroke-width="1.0"/>`
      + `<circle cx="${cx - shW + 7}" cy="${sY + 15}" r="2.1" fill="#E8BE5E" stroke="${HERO_OUTLINE}" stroke-width="1.0"/>`
      + '</g>'
    );
  }

  if (chestStarter === 'gladiator_strap') {
    return (
      '<g data-part="chest-starter">'
      + `<path d="M${cx - shW + 5} ${sY + 1} L${cx - shW + 14} ${sY - 1} L${cx + wW + 1} ${sY + 38} L${cx + wW - 7} ${sY + 41} Z" `
      + `fill="${pal.base}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
      + `<path d="M${cx + shW - 14} ${sY - 1} L${cx + shW - 5} ${sY + 1} L${cx - wW + 7} ${sY + 41} L${cx - wW - 1} ${sY + 38} Z" `
      + `fill="${pal.shadow}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
      + `<circle cx="${cx + 1}" cy="${sY + 20}" r="5.5" fill="#D4A238" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.8)}"/>`
      + '</g>'
    );
  }

  if (chestStarter === 'light_leather_vest') {
    return (
      '<g data-part="chest-starter">'
      + `<path d="M${cx - shW + 3} ${sY + 2} L${cx - 8} ${sY + 1} L${cx + 1} ${sY + 12} `
      + `L${cx + 10} ${sY + 1} L${cx + shW - 3} ${sY + 2} `
      + `L${cx + wW + 1} ${sY + 40} L${cx - wW - 1} ${sY + 40} Z" `
      + `fill="${pal.base}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
      + `<path d="M${cx + 5} ${sY + 6} L${cx + shW - 3} ${sY + 2} L${cx + wW + 1} ${sY + 40} L${cx + 5} ${sY + 40} Z" fill="${pal.shadow}" opacity="0.62"/>`
      + `<path d="M${cx - 1} ${sY + 12} L${cx - 1} ${sY + 40}" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.6)}"/>`
      + `<path d="M${cx - 4} ${sY + 19} L${cx + 2} ${sY + 19} M${cx - 4} ${sY + 28} L${cx + 2} ${sY + 28}" stroke="#E6BD5A" stroke-width="2" stroke-linecap="round"/>`
      + '</g>'
    );
  }

  if (chestStarter === 'tunic_drape') {
    return (
      '<g data-part="chest-starter">'
      + `<path d="M${cx - shW + 2} ${sY + 2} Q${cx} ${sY + 9} ${cx + shW - 2} ${sY + 2} `
      + `L${cx + wW + 2} ${sY + 41} L${cx - wW - 2} ${sY + 41} Z" `
      + `fill="${pal.base}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
      + `<path d="M${cx - shW + 6} ${sY + 1} L${cx + 4} ${sY + 40} L${cx + wW - 2} ${sY + 40} L${cx - 6} ${sY + 2} Z" `
      + `fill="${pal.highlight}" opacity="0.38"/>`
      + `<path d="M${cx + 6} ${sY + 5} L${cx + shW - 2} ${sY + 2} L${cx + wW + 2} ${sY + 41} L${cx + 7} ${sY + 41} Z" fill="${pal.shadow}" opacity="0.58"/>`
      + '</g>'
    );
  }

  // bare_chest_harness
  return (
    '<g data-part="chest-starter">'
    + `<path d="M${cx - wW} ${sY + 25} Q${cx} ${sY + 29} ${cx + wW} ${sY + 25} L${cx + wW + 1} ${sY + 31} Q${cx} ${sY + 35} ${cx - wW - 1} ${sY + 31} Z" `
    + `fill="${pal.base}" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.9)}"/>`
    + `<path d="M${cx - shW + 8} ${sY + 1} L${cx - 2} ${sY + 28} L${cx - 8} ${sY + 28} L${cx - shW + 3} ${sY + 2} Z" `
    + `fill="${pal.base}" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.8)}"/>`
    + '</g>'
  );
};

export const renderFootwearLegSvg = (
  ctx: HeroRenderContext,
  side: 'front' | 'back',
): string => {
  const { footwearStyle } = ctx.appearance;
  const cx = HERO_CENTER_X;
  const legW = ctx.metrics.legThickness;
  const lx = side === 'front' ? cx - 13 : cx + 14;
  const footFill = side === 'front' ? '#7D4D2B' : '#58341B';
  const clothFill = side === 'front' ? '#E4D6B8' : '#BAA988';
  const line = sw(ctx, 2.0);

  const sole = (
    `<path d="M${lx - legW * 0.72} 236 L${lx + legW * 1.16} 236 `
    + `Q${lx + legW * 1.14} 241 ${lx + legW * 0.4} 241 L${lx - legW * 0.65} 240 Z" `
    + `fill="#4A2B16" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
  );

  if (footwearStyle === 'low_sandals') {
    return (
      `<g data-part="footwear-${side}">`
      + sole
      + `<path d="M${lx - legW * 0.65} 229 L${lx + legW * 0.72} 229 M${lx - legW * 0.5} 234 L${lx + legW * 0.9} 234" `
      + `stroke="${footFill}" stroke-width="3.2" stroke-linecap="round"/>`
      + '</g>'
    );
  }

  if (footwearStyle === 'cloth_leg_wraps') {
    return (
      `<g data-part="footwear-${side}">`
      + `<path d="M${lx - legW * 0.8} 207 L${lx + legW * 0.8} 207 L${lx + legW * 0.72} 234 L${lx - legW * 0.68} 234 Z" `
      + `fill="${clothFill}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
      + `<path d="M${lx - legW * 0.75} 214 L${lx + legW * 0.76} 217 M${lx - legW * 0.74} 222 L${lx + legW * 0.74} 225 `
      + `M${lx - legW * 0.7} 230 L${lx + legW * 0.72} 232" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.35)}"/>`
      + sole
      + '</g>'
    );
  }

  if (footwearStyle === 'leather_greaves') {
    return (
      `<g data-part="footwear-${side}">`
      + `<path d="M${lx - legW * 0.85} 204 Q${lx} 200 ${lx + legW * 0.85} 204 `
      + `L${lx + legW * 0.74} 234 L${lx - legW * 0.7} 234 Z" `
      + `fill="${footFill}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
      + `<path d="M${lx - legW * 0.35} 208 L${lx - legW * 0.3} 230" stroke="#B68052" stroke-width="2.6" stroke-linecap="round" opacity="0.65"/>`
      + `<circle cx="${lx}" cy="211" r="1.8" fill="#E6BE5E"/>`
      + sole
      + '</g>'
    );
  }

  if (footwearStyle === 'light_boots') {
    return (
      `<g data-part="footwear-${side}">`
      + `<path d="M${lx - legW * 0.82} 209 Q${lx} 213 ${lx + legW * 0.82} 209 `
      + `L${lx + legW * 0.76} 229 L${lx + legW * 1.18} 234 Q${lx + legW * 1.18} 240 ${lx + legW * 0.45} 240 `
      + `L${lx - legW * 0.72} 239 Z" fill="${footFill}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
      + `<path d="M${lx - legW * 0.84} 207 Q${lx} 212 ${lx + legW * 0.84} 207 L${lx + legW * 0.82} 214 Q${lx} 218 ${lx - legW * 0.82} 214 Z" `
      + `fill="#A46D3F" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.5)}"/>`
      + '</g>'
    );
  }

  // tall_laced_sandals (classic gladiator cross-laced sandals from reference sheet!)
  return (
    `<g data-part="footwear-${side}">`
    + sole
    + `<path d="M${lx - legW * 0.78} 208 L${lx + legW * 0.78} 208 `
    + `M${lx - legW * 0.72} 213 L${lx + legW * 0.7} 222 `
    + `M${lx + legW * 0.72} 213 L${lx - legW * 0.7} 222 `
    + `M${lx - legW * 0.7} 222 L${lx + legW * 0.72} 231 `
    + `M${lx + legW * 0.7} 222 L${lx - legW * 0.65} 231 `
    + `M${lx - legW * 0.55} 233 L${lx + legW * 0.92} 234" `
    + `fill="none" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 3.6)}" stroke-linecap="round"/>`
    + `<path d="M${lx - legW * 0.78} 208 L${lx + legW * 0.78} 208 `
    + `M${lx - legW * 0.72} 213 L${lx + legW * 0.7} 222 `
    + `M${lx + legW * 0.72} 213 L${lx - legW * 0.7} 222 `
    + `M${lx - legW * 0.7} 222 L${lx + legW * 0.72} 231 `
    + `M${lx + legW * 0.7} 222 L${lx - legW * 0.65} 231 `
    + `M${lx - legW * 0.55} 233 L${lx + legW * 0.92} 234" `
    + `fill="none" stroke="${footFill}" stroke-width="2.1" stroke-linecap="round"/>`
    + '</g>'
  );
};

export const renderWristWrapSvg = (
  ctx: HeroRenderContext,
  side: 'front' | 'back',
): string => {
  const { wristWrapStyle } = ctx.appearance;

  if (wristWrapStyle === 'none') {
    return '';
  }

  const m = ctx.metrics;
  const cx = HERO_CENTER_X;
  const sY = m.shoulderY + 2;
  const t = m.armThickness;
  const line = sw(ctx, 1.85);

  const ax = side === 'front' ? cx - m.shoulderHalfW - t * 0.35 + 1 : cx + m.shoulderHalfW + t * 0.32 - 1;
  const topY = sY + 24;
  const botY = sY + 42;
  const halfW = t * 0.85;

  if (wristWrapStyle === 'cloth_bandages') {
    const fill = side === 'front' ? '#ECE0C6' : '#C2B18E';

    return (
      `<g data-part="wrist-${side}">`
      + `<path d="M${ax - halfW} ${topY} L${ax + halfW} ${topY} L${ax + halfW * 0.9} ${botY} L${ax - halfW * 0.9} ${botY} Z" `
      + `fill="${fill}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
      + `<path d="M${ax - halfW} ${topY + 6} L${ax + halfW} ${topY + 8} `
      + `M${ax - halfW} ${topY + 12} L${ax + halfW} ${topY + 14}" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.25)}"/>`
      + '</g>'
    );
  }

  const fill = side === 'front' ? '#7E4D2B' : '#58341B';

  return (
    `<g data-part="wrist-${side}">`
    + `<path d="M${ax - halfW} ${topY} L${ax + halfW} ${topY} L${ax + halfW * 0.92} ${botY} L${ax - halfW * 0.92} ${botY} Z" `
    + `fill="${fill}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
    + (wristWrapStyle === 'riveted_cuffs'
      ? `<circle cx="${ax - 2.5}" cy="${topY + 5}" r="1.5" fill="#E8BE5E"/>`
        + `<circle cx="${ax + 2.5}" cy="${topY + 5}" r="1.5" fill="#E8BE5E"/>`
        + `<circle cx="${ax - 2.2}" cy="${botY - 5}" r="1.5" fill="#E8BE5E"/>`
        + `<circle cx="${ax + 2.2}" cy="${botY - 5}" r="1.5" fill="#E8BE5E"/>`
      : `<path d="M${ax - halfW} ${topY + 5} L${ax + halfW} ${topY + 5} M${ax - halfW} ${botY - 5} L${ax + halfW} ${botY - 5}" stroke="#C9995A" stroke-width="1.3"/>`)
    + '</g>'
  );
};
