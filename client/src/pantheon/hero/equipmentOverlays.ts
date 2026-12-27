import type { ItemRarity } from '@labrute/prisma';
import {
  HERO_CENTER_X,
  HERO_OUTLINE,
  type HeroRenderContext,
  sw,
} from './heroMetrics';

type RarityMaterialPalette = {
  main: string;
  shadow: string;
  highlight: string;
  trim: string;
  gem: string;
  glow: string;
};

const RARITY_MATERIALS: Record<ItemRarity, RarityMaterialPalette> = {
  normal: {
    main: '#966439',
    shadow: '#613B1C',
    highlight: '#C28E58',
    trim: '#C99B4E',
    gem: '#4CAF50',
    glow: 'none',
  },
  rare: {
    main: '#7E91A3',
    shadow: '#4A5B6B',
    highlight: '#B7C8D6',
    trim: '#4EA0E8',
    gem: '#2196F3',
    glow: 'rgba(59, 130, 246, 0.35)',
  },
  epic: {
    main: '#B7BEC9',
    shadow: '#737B8A',
    highlight: '#E5E9F0',
    trim: '#A855F7',
    gem: '#9C27B0',
    glow: 'rgba(168, 85, 247, 0.45)',
  },
  legendary: {
    main: '#D9A93E',
    shadow: '#8F6412',
    highlight: '#F9DB7A',
    trim: '#FFF2B2',
    gem: '#F59E0B',
    glow: 'rgba(245, 158, 11, 0.5)',
  },
  mythic: {
    main: '#33262C',
    shadow: '#1B1216',
    highlight: '#64444E',
    trim: '#EF4444',
    gem: '#FF1744',
    glow: 'rgba(239, 68, 68, 0.65)',
  },
};

export const doesEquippedHelmetHideHairCrown = (
  ctx: Pick<HeroRenderContext, 'appearance' | 'equippedVisuals'>,
): boolean => {
  if (!ctx.appearance.showHelmet) {
    return false;
  }

  const helmet = ctx.equippedVisuals?.helmet;

  if (!helmet) {
    return false;
  }

  // Normal leather cap leaves the hair crown peeking out around the headband.
  return helmet.rarity !== 'normal';
};

export const renderEquippedArmorSvg = (ctx: HeroRenderContext): string => {
  const armor = ctx.equippedVisuals?.armor;

  if (!armor) {
    return '';
  }

  const mat = RARITY_MATERIALS[armor.rarity];
  const m = ctx.metrics;
  const cx = HERO_CENTER_X;
  const sY = m.shoulderY;
  const shW = m.shoulderHalfW + 2;
  const wW = m.waistHalfW + 2;
  const line = sw(ctx, 2.5);

  const isHighTier = armor.rarity === 'epic'
    || armor.rarity === 'legendary'
    || armor.rarity === 'mythic';

  const mythicRunes = armor.rarity === 'mythic'
    ? `<path d="M${cx - 8} ${sY + 14} L${cx} ${sY + 26} L${cx + 8} ${sY + 14} `
      + `M${cx} ${sY + 26} L${cx} ${sY + 38}" fill="none" stroke="#FF5252" `
      + 'stroke-width="2.1" stroke-linecap="round"/>'
    : '';

  const emblem = isHighTier
    ? `<circle cx="${cx}" cy="${sY + 19}" r="${armor.rarity === 'mythic' ? 5.2 : 4.5}" `
      + `fill="${mat.gem}" stroke="${HERO_OUTLINE}" stroke-width="1.3"/>`
    : '';

  const layeredPauldron = isHighTier
    ? (
      `<path d="M${cx - shW - 10} ${sY + 15} C${cx - shW - 11} ${sY - 6}, ${cx - shW + 12} ${sY - 9}, ${cx - shW + 20} ${sY + 3} `
      + `L${cx - shW + 15} ${sY + 20} Q${cx - shW - 1} ${sY + 25} ${cx - shW - 10} ${sY + 15} Z" `
      + `fill="${mat.main}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
      + `<path d="M${cx - shW - 6} ${sY + 7} Q${cx - shW + 5} ${sY} ${cx - shW + 16} ${sY + 7}" `
      + `fill="none" stroke="${mat.highlight}" stroke-width="2.4" stroke-linecap="round"/>`
      + `<path d="M${cx + shW - 16} ${sY + 3} C${cx + shW - 10} ${sY - 7}, ${cx + shW + 8} ${sY - 4}, ${cx + shW + 9} ${sY + 12} `
      + `L${cx + shW - 6} ${sY + 18} Z" fill="${mat.shadow}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
    )
    : '';

  return (
    `<g data-part="equipment-armor" data-rarity="${armor.rarity}">`
    + `<path d="M${cx - shW + 1} ${sY + 1} Q${cx} ${sY + 9} ${cx + shW - 1} ${sY + 1} `
    + `L${cx + wW + 1} ${sY + 42} Q${cx} ${sY + 48} ${cx - wW - 1} ${sY + 42} Z" `
    + `fill="${mat.main}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
    // Right-side sculpted shade
    + `<path d="M${cx + 3} ${sY + 6} L${cx + shW - 1} ${sY + 1} L${cx + wW + 1} ${sY + 42} L${cx + 3} ${sY + 45} Z" fill="${mat.shadow}" opacity="0.62"/>`
    // Anatomical muscle plate lines (matches section 5 cuirass!)
    + `<path d="M${cx - 14} ${sY + 18} Q${cx} ${sY + 24} ${cx + 14} ${sY + 18} `
    + `M${cx} ${sY + 18} L${cx} ${sY + 41} M${cx - 9} ${sY + 30} Q${cx} ${sY + 33} ${cx + 9} ${sY + 30}" `
    + `fill="none" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.7)}" stroke-linecap="round"/>`
    // Rim highlight & collar trim
    + `<path d="M${cx - shW + 3} ${sY + 3} Q${cx} ${sY + 11} ${cx + shW - 3} ${sY + 3}" `
    + `fill="none" stroke="${mat.trim}" stroke-width="2.6" stroke-linecap="round"/>`
    + `<path d="M${cx - 12} ${sY + 12} L${cx - 4} ${sY + 14}" stroke="${mat.highlight}" stroke-width="3" stroke-linecap="round" opacity="0.72"/>`
    + mythicRunes
    + emblem
    + layeredPauldron
    + '</g>'
  );
};

export const renderEquippedAmuletSvg = (ctx: HeroRenderContext): string => {
  const amulet = ctx.equippedVisuals?.amulet;

  if (!amulet) {
    return '';
  }

  const mat = RARITY_MATERIALS[amulet.rarity];
  const cx = HERO_CENTER_X;
  const sY = ctx.metrics.shoulderY;
  const line = sw(ctx, 1.8);
  const pY = sY + 17;
  const isZeus = amulet.templateKey === 'zeus_pendant';
  const isGaia = amulet.templateKey === 'gaia_amulet';
  const gemColor = isGaia ? '#43A047' : mat.gem;

  let centerDetail = `<circle cx="${cx}" cy="${pY}" `
    + `r="${amulet.rarity === 'normal' ? 2.1 : 3.0}" fill="${gemColor}"/>`;

  if (isZeus) {
    centerDetail = `<path d="M${cx + 1} ${pY - 3.6} L${cx - 2.2} ${pY + 0.4} `
      + `L${cx + 0.5} ${pY + 0.4} L${cx - 1.2} ${pY + 3.8} L${cx + 2.4} ${pY - 0.6} `
      + `L${cx - 0.2} ${pY - 0.6} Z" fill="#FFF59D" stroke="${HERO_OUTLINE}" stroke-width="0.6"/>`;
  } else if (isGaia) {
    centerDetail = `<ellipse cx="${cx - 1.4}" cy="${pY}" rx="2.8" ry="1.6" `
      + `transform="rotate(-35 ${cx - 1.4} ${pY})" fill="#66BB6A" stroke="${HERO_OUTLINE}" stroke-width="0.6"/>`
      + `<ellipse cx="${cx + 1.4}" cy="${pY}" rx="2.8" ry="1.6" `
      + `transform="rotate(35 ${cx + 1.4} ${pY})" fill="#A5D6A7" stroke="${HERO_OUTLINE}" stroke-width="0.6"/>`;
  }

  return (
    `<g data-part="equipment-amulet" data-rarity="${amulet.rarity}" data-template="${amulet.templateKey}">`
    + `<path d="M${cx - 12} ${sY - 1} Q${cx} ${sY + 19} ${cx + 13} ${sY - 1}" `
    + `fill="none" stroke="${HERO_OUTLINE}" stroke-width="4.0" stroke-linecap="round"/>`
    + `<path d="M${cx - 12} ${sY - 1} Q${cx} ${sY + 19} ${cx + 13} ${sY - 1}" `
    + `fill="none" stroke="${mat.trim}" stroke-width="2.0" stroke-linecap="round" stroke-dasharray="${amulet.rarity === 'normal' ? 'none' : '3 2'}"/>`
    + (amulet.rarity === 'legendary' || amulet.rarity === 'mythic'
      ? `<path d="M${cx - 12} ${pY - 1} L${cx - 4} ${pY + 2} M${cx + 12} ${pY - 1} L${cx + 4} ${pY + 2}" stroke="${mat.highlight}" stroke-width="2.6" stroke-linecap="round"/>`
      : '')
    + `<circle cx="${cx}" cy="${pY}" r="${amulet.rarity === 'normal' ? 4.6 : 5.8}" `
    + `fill="${mat.main}" stroke="${HERO_OUTLINE}" stroke-width="${line}"/>`
    + centerDetail
    + `<circle cx="${cx - 1.2}" cy="${pY - 1.2}" r="1.0" fill="#FFFFFF" opacity="0.85"/>`
    + '</g>'
  );
};

export const renderEquippedHelmetSvg = (ctx: HeroRenderContext): string => {
  if (!ctx.appearance.showHelmet) {
    return '';
  }

  const helmet = ctx.equippedVisuals?.helmet;

  if (!helmet) {
    return '';
  }

  const mat = RARITY_MATERIALS[helmet.rarity];
  const m = ctx.metrics;
  const cx = HERO_CENTER_X;
  const line = sw(ctx, 2.7);
  const transform = `translate(${cx} ${124 + m.headOffsetY}) scale(${m.headScale}) translate(${-cx} -124)`;

  let markup = '';

  if (helmet.rarity === 'normal') {
    // Reinforced leather/bronze cap & headband
    markup = (
      '<path d="M64 68 C65 44, 84 35, 104 35 C124 35, 136 47, 136 68 '
      + 'Q101 56 64 68 Z" '
      + `fill="${mat.main}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
      + '<path d="M64 64 Q101 52 136 64 L135 72 Q101 60 65 72 Z" '
      + `fill="${mat.trim}" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.9)}"/>`
      + '<circle cx="101" cy="61" r="2.6" fill="#F2D17B"/>'
    );
  } else if (helmet.rarity === 'rare') {
    // Forged open Spartan steel helm with sapphire gem & nasal guard
    markup = (
      '<path d="M63 85 C58 50, 77 32, 104 32 C128 33, 141 51, 137 82 '
      + 'L131 85 L128 69 Q115 62 104 71 L101 94 L97 94 L97 71 Q82 61 72 72 L69 92 Z" '
      + `fill="${mat.main}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
      + `<path d="M77 44 Q102 36 122 44" fill="none" stroke="${mat.highlight}" stroke-width="3.2" stroke-linecap="round"/>`
      + `<circle cx="101" cy="61" r="3.4" fill="${mat.gem}" stroke="${HERO_OUTLINE}" stroke-width="1.2"/>`
    );
  } else if (helmet.rarity === 'epic') {
    // Silver/amethyst Valkyrie helm with crest & winged cheek flaps
    markup = (
      '<path d="M62 84 C58 48, 77 32, 104 32 C129 33, 141 51, 137 84 '
      + 'L130 88 L127 70 Q114 62 103 71 L101 93 L97 93 L96 71 Q82 61 71 72 L68 95 Z" '
      + `fill="${mat.main}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
      // Swept side wings
      + `<path d="M65 56 L47 40 L52 58 L64 68 Z" fill="${mat.highlight}" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 2.0)}" stroke-linejoin="round"/>`
      // Flowing amethyst crest
      + `<path d="M84 34 C94 14, 122 14, 128 32 L118 35 Q102 28 84 34 Z" fill="${mat.trim}" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 2.0)}"/>`
      + `<circle cx="101" cy="59" r="3.6" fill="${mat.gem}" stroke="${HERO_OUTLINE}" stroke-width="1.2"/>`
    );
  } else if (helmet.rarity === 'legendary') {
    // Iconic Crested Golden Corinthian Helmet from section 5 of reference sheet!
    markup = (
      // Sweeping crimson/gold plume crest
      '<path d="M80 35 C76 12, 114 6, 138 22 C132 30, 124 34, 116 36 '
      + `L110 26 Q98 24 88 33 Z" fill="#A62A26" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
      + '<path d="M88 22 Q112 13 130 24" fill="none" stroke="#F4C75C" stroke-width="2.4" stroke-linecap="round"/>'
      // Sculpted golden dome + cheek guards leaving eyes clearly visible
      + '<path d="M62 85 C58 46, 78 30, 105 30 C130 31, 142 50, 138 86 '
      + 'L133 116 L121 112 L123 86 Q113 79 105 84 L103 102 L97 102 L96 84 '
      + 'Q82 78 75 88 L77 114 L64 114 Z" '
      + `fill="${mat.main}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
      + `<path d="M77 44 Q102 35 123 44" fill="none" stroke="${mat.highlight}" stroke-width="3.6" stroke-linecap="round"/>`
      + `<path d="M65 86 L74 87 L76 112" fill="none" stroke="${mat.trim}" stroke-width="2"/>`
      + `<circle cx="101" cy="60" r="3.4" fill="${mat.trim}" stroke="${HERO_OUTLINE}" stroke-width="1.2"/>`
    );
  } else {
    // mythic: Obsidian horned god-crown helm with glowing ruby runes
    markup = (
      `<path d="M67 52 C47 38, 45 18, 56 12 C57 26, 65 36, 78 44 Z" fill="#D9A63A" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
      + `<path d="M133 52 C152 38, 154 18, 143 12 C142 26, 134 36, 122 44 Z" fill="#B88224" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
      + '<path d="M62 84 C58 46, 79 30, 104 30 C130 31, 142 49, 138 84 '
      + 'L131 108 L122 103 L123 84 Q112 78 104 82 L101 102 L97 102 L96 82 '
      + 'Q82 78 75 86 L76 106 L65 108 Z" '
      + `fill="${mat.main}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
      + '<path d="M84 48 L101 38 L118 48 M101 38 L101 66" fill="none" stroke="#FF5252" stroke-width="2.1" stroke-linecap="round"/>'
      + `<circle cx="101" cy="62" r="4.0" fill="${mat.gem}" stroke="#FFD54F" stroke-width="1.3"/>`
    );
  }

  const extraHelmetCrest = helmet.templateKey === 'spartan_helm'
    ? `<path d="M84 35 C92 17, 122 16, 130 33 L120 35 Q102 27 84 35 Z" fill="#A82A26" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.8)}"/>`
    : '';

  return (
    `<g data-part="equipment-helmet" data-rarity="${helmet.rarity}" data-template="${helmet.templateKey}" transform="${transform}">`
    + extraHelmetCrest
    + markup
    + '</g>'
  );
};

export const renderEquippedRingSvg = (ctx: HeroRenderContext): string => {
  const ring = ctx.equippedVisuals?.ring;

  if (!ring) {
    return '';
  }

  const mat = RARITY_MATERIALS[ring.rarity];
  const m = ctx.metrics;
  const cx = HERO_CENTER_X;
  const shX = cx - m.shoulderHalfW + 2;
  const sY = m.shoulderY + 2;
  const line = sw(ctx, 2.0);
  const cuffX = shX - m.armThickness * 0.35;
  const topY = sY + 23;
  const botY = sY + 43;
  const hw = m.armThickness * 0.95;

  return (
    `<g data-part="equipment-ring" data-rarity="${ring.rarity}" data-template="${ring.templateKey}">`
    // Sculpted vambrace / gauntlet cuff on front forearm (matches section 5 vambraces!)
    + `<path d="M${cuffX - hw} ${topY} L${cuffX + hw} ${topY} L${cuffX + hw * 0.92} ${botY} L${cuffX - hw * 0.92} ${botY} Z" `
    + `fill="${mat.main}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
    + `<path d="M${cuffX - hw + 2} ${topY + 4} L${cuffX - hw + 2} ${botY - 4}" stroke="${mat.highlight}" stroke-width="2.4" stroke-linecap="round" opacity="0.72"/>`
    + `<circle cx="${cuffX + 1}" cy="${topY + 10}" r="2.7" fill="${mat.gem}" stroke="${HERO_OUTLINE}" stroke-width="1.0"/>`
    // Glowing signet ring on the front fist knuckle
    + `<ellipse cx="${shX - 2}" cy="${sY + 51}" rx="3.4" ry="2.2" fill="${mat.trim}" stroke="${HERO_OUTLINE}" stroke-width="1.2"/>`
    + `<circle cx="${shX - 2}" cy="${sY + 50.5}" r="1.4" fill="${mat.gem}"/>`
    + '</g>'
  );
};
