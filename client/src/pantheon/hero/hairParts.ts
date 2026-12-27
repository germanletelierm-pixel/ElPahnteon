import { HERO_HAIR_PALETTES } from '@labrute/core';
import {
  HERO_CENTER_X,
  HERO_OUTLINE,
  type HeroRenderContext,
  sw,
} from './heroMetrics';

const getHeadTransform = (ctx: HeroRenderContext): string => {
  const m = ctx.metrics;
  const cx = HERO_CENTER_X;

  return `translate(${cx} ${124 + m.headOffsetY}) scale(${m.headScale}) translate(${-cx} -124)`;
};

const renderHairAccessorySvg = (ctx: HeroRenderContext): string => {
  const { hairAccessory } = ctx.appearance;

  if (hairAccessory === 'none' || ctx.hideHairCrown) {
    return '';
  }

  const line = sw(ctx, 1.8);

  if (hairAccessory === 'leather_band') {
    return (
      '<path d="M66 64 Q100 52 135 63 L134 71 Q100 60 66 72 Z" '
      + `fill="#7E4C2A" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
      + '<circle cx="80" cy="64" r="1.8" fill="#DFB054"/>'
      + '<circle cx="101" cy="59" r="1.8" fill="#DFB054"/>'
      + '<circle cx="122" cy="63" r="1.8" fill="#DFB054"/>'
    );
  }

  if (hairAccessory === 'crimson_headband') {
    return (
      '<path d="M64 65 Q100 52 135 64 L134 73 Q100 61 65 74 Z" '
      + `fill="#A42C29" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
      + '<path d="M65 69 Q100 57 134 68" fill="none" stroke="#E5B94C" stroke-width="1.6"/>'
    );
  }

  if (hairAccessory === 'gold_pins') {
    return (
      '<path d="M74 52 L60 36 M80 48 L67 31" stroke="#E8BF52" stroke-width="3.2" stroke-linecap="round"/>'
      + `<circle cx="59" cy="35" r="3.4" fill="#F9DC7E" stroke="${HERO_OUTLINE}" stroke-width="1.3"/>`
      + `<circle cx="67" cy="30" r="2.8" fill="#F9DC7E" stroke="${HERO_OUTLINE}" stroke-width="1.3"/>`
    );
  }

  // bronze_laurel (classic Olympic wreath like panel 3 top-right!)
  return (
    `<g stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.25)}">`
    + '<ellipse cx="75" cy="55" rx="7" ry="3.2" transform="rotate(-38 75 55)" fill="#D9A63A"/>'
    + '<ellipse cx="83" cy="48" rx="7" ry="3.2" transform="rotate(-24 83 48)" fill="#E9BD54"/>'
    + '<ellipse cx="94" cy="44" rx="7" ry="3.2" transform="rotate(-8 94 44)" fill="#D9A63A"/>'
    + '<ellipse cx="107" cy="44" rx="7" ry="3.2" transform="rotate(8 107 44)" fill="#E9BD54"/>'
    + '<ellipse cx="118" cy="48" rx="7" ry="3.2" transform="rotate(24 118 48)" fill="#D9A63A"/>'
    + '<ellipse cx="127" cy="55" rx="7" ry="3.2" transform="rotate(42 127 55)" fill="#E9BD54"/>'
    + '</g>'
  );
};

export const renderHairBackSvg = (ctx: HeroRenderContext): string => {
  const { hairStyle, hairColor } = ctx.appearance;
  const hair = HERO_HAIR_PALETTES[hairColor];
  const line = sw(ctx, 2.7);
  const transform = getHeadTransform(ctx);

  let markup = '';

  if (hairStyle === 'high_braid_ponytail') {
    // High braided ponytail flowing behind head (matches Guerrera baseline & panel 3!)
    markup = (
      '<path d="M68 48 C48 44, 38 66, 46 92 C49 102, 46 112, 50 120 '
      + 'C58 112, 60 98, 57 86 C54 74, 58 61, 71 58 Z" '
      + `fill="${hair.base}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
      + `<path d="M51 64 L56 71 M48 77 L56 83 M49 90 L57 96 M49 104 L55 109" stroke="${hair.shadow}" stroke-width="2.1" stroke-linecap="round"/>`
      + `<path d="M46 58 Q43 68 47 78" stroke="${hair.highlight}" stroke-width="2.5" stroke-linecap="round" opacity="0.65"/>`
      + `<path d="M68 48 C62 47, 56 54, 58 60 L66 60 Z" fill="#8B5A2B" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 2)}"/>`
    );
  } else if (hairStyle === 'grecian_crown_braid') {
    markup = (
      '<path d="M66 56 C52 60, 48 80, 56 96 C62 106, 70 108, 72 100 Z" '
      + `fill="${hair.shadow}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
    );
  } else if (hairStyle === 'curly_laurel' || hairStyle === 'wild_greek_curls') {
    markup = (
      '<path d="M65 56 C50 64, 49 86, 56 102 C60 112, 56 119, 64 121 '
      + 'C74 122, 82 118, 122 118 C134 118, 144 108, 141 90 C138 74, 134 60, 126 54 Z" '
      + `fill="${hair.shadow}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
    );
  } else if (hairStyle === 'warrior_topknot') {
    markup = (
      '<path d="M66 49 C50 41, 41 53, 47 68 C51 77, 56 90, 53 102 '
      + 'C62 94, 66 78, 63 65 L72 58 Z" '
      + `fill="${hair.base}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
      + '<path d="M68 48 L57 60" stroke="#8A4B22" stroke-width="5" stroke-linecap="round"/>'
    );
  } else if (hairStyle === 'braided_dreads') {
    markup = (
      '<g>'
      + `<path d="M65 56 C52 68, 49 92, 52 116 L59 116 C59 94, 60 76, 70 62 Z" fill="${hair.shadow}" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 2.2)}"/>`
      + `<path d="M72 62 C61 78, 60 98, 63 122 L70 121 C69 99, 70 82, 77 67 Z" fill="${hair.base}" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 2.1)}"/>`
      + `<path d="M126 60 C136 74, 138 96, 135 117 L128 117 C129 97, 128 79, 121 66 Z" fill="${hair.shadow}" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 2.2)}"/>`
      + '</g>'
    );
  } else if (hairStyle === 'choppy_bob') {
    markup = (
      '<path d="M64 60 C55 76, 56 102, 65 115 L77 110 C72 95, 72 78, 76 62 Z" '
      + `fill="${hair.shadow}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
    );
  }

  if (!markup) {
    return '';
  }

  return `<g data-part="hair-back" transform="${transform}">${markup}</g>`;
};

export const renderHairFrontSvg = (ctx: HeroRenderContext): string => {
  const { hairStyle, hairColor } = ctx.appearance;
  const hair = HERO_HAIR_PALETTES[hairColor];
  const line = sw(ctx, 2.7);
  const transform = getHeadTransform(ctx);

  // When a closed helmet is equipped & visible, keep only subtle temple/sideburn wisps.
  if (ctx.hideHairCrown) {
    return (
      `<g data-part="hair-front-clipped" transform="${transform}">`
      + `<path d="M66 76 L72 76 L72 95 L67 92 Z" fill="${hair.shadow}" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.4)}"/>`
      + '</g>'
    );
  }

  let markup = '';

  switch (hairStyle) {
    case 'high_braid_ponytail':
      markup = (
        '<path d="M64 78 C60 50, 79 34, 104 35 C129 36, 141 53, 136 78 '
        + 'C133 66, 126 57, 118 54 C112 64, 102 69, 91 66 C82 64, 76 58, 72 56 '
        + 'C68 62, 66 70, 64 78 Z" '
        + `fill="${hair.base}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
        // Side-swept bangs
        + '<path d="M84 53 C92 60, 103 65, 114 68 C103 69, 92 65, 80 58 Z" '
        + `fill="${hair.base}" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.8)}"/>`
        + '<path d="M123 48 C131 58, 134 69, 134 79 C129 72, 125 63, 119 55 Z" '
        + `fill="${hair.shadow}" opacity="0.72"/>`
        + `<path d="M77 44 Q98 37 120 44" fill="none" stroke="${hair.highlight}" stroke-width="3.4" stroke-linecap="round" opacity="0.7"/>`
      );
      break;

    case 'grecian_crown_braid':
      markup = (
        '<path d="M64 80 C59 48, 80 32, 105 34 C129 35, 141 53, 136 78 '
        + 'C132 62, 124 53, 111 52 C98 51, 86 55, 76 64 C70 69, 66 75, 64 80 Z" '
        + `fill="${hair.base}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
        // Thick braided halo band
        + '<path d="M66 64 C76 42, 102 35, 128 48 C132 51, 132 58, 125 57 '
        + 'C104 45, 83 50, 72 68 Z" '
        + `fill="${hair.highlight}" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 2.0)}" stroke-linejoin="round"/>`
        + `<path d="M79 52 L84 44 M92 46 L98 39 M107 45 L112 39 M120 50 L124 44" stroke="${hair.shadow}" stroke-width="2" stroke-linecap="round"/>`
      );
      break;

    case 'curly_laurel':
    case 'wild_greek_curls':
      markup = (
        '<path d="M63 82 C54 68, 56 48, 72 40 C82 32, 104 29, 120 38 '
        + 'C137 42, 145 58, 138 77 C136 67, 130 58, 121 56 C113 62, 102 64, 91 59 '
        + 'C82 64, 73 70, 68 82 Z" '
        + `fill="${hair.base}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
        + `<path d="M70 46 Q82 36 96 42 M104 38 Q119 36 128 48" fill="none" stroke="${hair.highlight}" stroke-width="3" stroke-linecap="round" opacity="0.72"/>`
        + `<path d="M62 60 Q68 52 75 56 M124 55 Q132 54 136 62" fill="none" stroke="${hair.shadow}" stroke-width="2.2" stroke-linecap="round"/>`
      );
      break;

    case 'short_textured':
      // Iconic spiky warrior cut from reference Guerrero baseline!
      markup = (
        '<path d="M65 82 L66 64 L62 56 L72 52 L69 38 L83 44 L88 30 L99 40 '
        + 'L109 28 L115 41 L128 34 L126 48 L138 45 L133 60 L137 68 L132 76 '
        + 'C129 63, 122 57, 109 55 C95 54, 83 56, 76 62 L71 80 Z" '
        + `fill="${hair.base}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
        + `<path d="M66 65 L75 65 L75 84 L68 84 Z" fill="${hair.shadow}" opacity="0.34"/>`
        + `<path d="M81 48 Q99 39 118 46" fill="none" stroke="${hair.highlight}" stroke-width="3.2" stroke-linecap="round" opacity="0.68"/>`
      );
      break;

    case 'warrior_topknot':
      markup = (
        '<path d="M65 78 C61 52, 78 35, 104 35 C129 36, 140 53, 135 76 '
        + 'C131 62, 123 55, 109 54 C97 53, 86 58, 79 67 L72 78 Z" '
        + `fill="${hair.base}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
        + `<path d="M90 52 C88 61, 86 68, 84 74" stroke="${hair.shadow}" stroke-width="2.4" stroke-linecap="round"/>`
        + `<path d="M77 45 Q98 37 119 45" fill="none" stroke="${hair.highlight}" stroke-width="3" stroke-linecap="round" opacity="0.65"/>`
      );
      break;

    case 'spiky_mohawk':
      markup = (
        // Shaved temple tone
        `<path d="M66 76 C66 62, 72 52, 82 48 L82 68 L70 80 Z" fill="${hair.shadow}" opacity="0.28"/>`
        + '<path d="M79 58 L77 40 L89 44 L96 25 L107 38 L119 26 L122 44 '
        + 'L134 40 L132 58 C120 51, 98 49, 79 58 Z" '
        + `fill="${hair.base}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
        + `<path d="M89 46 Q104 37 120 45" fill="none" stroke="${hair.highlight}" stroke-width="3" stroke-linecap="round" opacity="0.72"/>`
      );
      break;

    case 'braided_dreads':
      markup = (
        '<path d="M64 78 C61 50, 79 34, 104 34 C129 35, 140 52, 136 77 '
        + 'C132 62, 123 54, 109 53 C95 52, 82 56, 73 65 Z" '
        + `fill="${hair.base}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
        + '<path d="M78 44 Q88 53 96 54 M96 38 Q106 49 114 53 M114 39 Q124 49 129 56" '
        + `fill="none" stroke="${hair.shadow}" stroke-width="2.6" stroke-linecap="round"/>`
      );
      break;

    case 'faded_warrior':
      markup = (
        `<path d="M66 78 C66 64, 71 54, 80 50 L80 72 L70 81 Z" fill="${hair.shadow}" opacity="0.28"/>`
        + '<path d="M73 56 C78 39, 98 34, 122 39 C133 43, 138 55, 135 67 '
        + 'C127 56, 112 52, 93 54 C84 55, 77 56, 73 56 Z" '
        + `fill="${hair.base}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
        + `<path d="M84 44 Q103 39 121 44" fill="none" stroke="${hair.highlight}" stroke-width="3" stroke-linecap="round" opacity="0.68"/>`
      );
      break;

    case 'choppy_bob':
      markup = (
        '<path d="M63 103 C57 82, 58 50, 81 36 C103 29, 131 37, 137 64 '
        + 'C141 79, 141 96, 135 108 L128 100 C131 85, 130 66, 120 56 '
        + 'C108 65, 92 67, 79 62 C73 74, 72 88, 72 103 Z" '
        + `fill="${hair.base}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
        + `<path d="M78 44 Q100 36 122 45" fill="none" stroke="${hair.highlight}" stroke-width="3.2" stroke-linecap="round" opacity="0.7"/>`
      );
      break;
  }

  return (
    `<g data-part="hair-front" transform="${transform}">`
    + markup
    + renderHairAccessorySvg(ctx)
    + '</g>'
  );
};
