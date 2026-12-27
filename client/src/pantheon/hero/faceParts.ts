import {
  HERO_EYE_PALETTES,
  HERO_HAIR_PALETTES,
  HERO_SKIN_PALETTES,
} from '@labrute/core';
import {
  HERO_CENTER_X,
  HERO_OUTLINE,
  type HeroRenderContext,
  sw,
} from './heroMetrics';

const getFacePath = (shape: HeroRenderContext['appearance']['faceShape']): string => {
  switch (shape) {
    case 'angular':
      return 'M67 74 C67 51, 82 40, 102 40 C123 40, 134 54, 134 77 '
        + 'C134 94, 128 107, 118 117 L107 125 Q101 127 95 124 L80 113 '
        + 'C70 103, 67 89, 67 74 Z';
    case 'strong_jaw':
      return 'M66 74 C66 50, 81 39, 102 39 C124 39, 135 53, 135 77 '
        + 'C135 96, 130 111, 121 120 L108 126 L94 125 L79 116 '
        + 'C70 107, 66 91, 66 74 Z';
    case 'soft_oval':
      return 'M68 74 C68 51, 83 41, 102 41 C122 41, 133 54, 133 76 '
        + 'C133 96, 125 113, 112 122 Q103 127 94 122 '
        + 'C78 113, 68 95, 68 74 Z';
    case 'balanced':
    default:
      return 'M67 74 C67 51, 82 40, 102 40 C123 40, 134 53, 134 76 '
        + 'C134 95, 127 111, 115 120 Q104 127 94 122 '
        + 'C79 114, 67 96, 67 74 Z';
  }
};

const renderSingleEye = (
  ctx: HeroRenderContext,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  isLeftEye: boolean,
): string => {
  const {
    eyeShape, eyeColor, gender,
  } = ctx.appearance;

  const iris = HERO_EYE_PALETTES[eyeColor];
  const isFemale = gender === 'female';
  const tilt = isLeftEye ? -1 : 1;

  let eyePath = `M${cx - rx} ${cy} Q${cx} ${cy - ry * 1.45} ${cx + rx} ${cy} `
    + `Q${cx} ${cy + ry * 1.1} ${cx - rx} ${cy} Z`;

  let lidThickness = isFemale ? 3.2 : 2.5;
  let irisR = ry * 0.88;

  if (eyeShape === 'fierce') {
    eyePath = `M${cx - rx} ${cy + tilt * 1.2} Q${cx} ${cy - ry * 0.9} ${cx + rx} ${cy - tilt * 1.8} `
      + `Q${cx} ${cy + ry * 0.88} ${cx - rx} ${cy + tilt * 1.2} Z`;
    lidThickness = 3.1;
    irisR = ry * 0.78;
  } else if (eyeShape === 'almond') {
    eyePath = `M${cx - rx * 1.08} ${cy + 0.6} Q${cx} ${cy - ry * 1.5} ${cx + rx * 1.08} ${cy - 0.8} `
      + `Q${cx} ${cy + ry * 1.08} ${cx - rx * 1.08} ${cy + 0.6} Z`;
    lidThickness = 3.5;
  } else if (eyeShape === 'calm') {
    eyePath = `M${cx - rx} ${cy + 0.5} Q${cx} ${cy - ry * 1.0} ${cx + rx} ${cy + 0.5} `
      + `Q${cx} ${cy + ry * 0.88} ${cx - rx} ${cy + 0.5} Z`;
  } else if (eyeShape === 'sharp') {
    eyePath = `M${cx - rx * 1.08} ${cy + tilt * 0.8} Q${cx + tilt * 1.5} ${cy - ry * 1.15} `
      + `${cx + rx * 1.06} ${cy - tilt * 2.1} Q${cx} ${cy + ry * 0.82} ${cx - rx * 1.08} ${cy + tilt * 0.8} Z`;
    lidThickness = 3;
    irisR = ry * 0.76;
  } else if (eyeShape === 'playful') {
    eyePath = `M${cx - rx} ${cy - 0.5} Q${cx} ${cy - ry * 1.6} ${cx + rx} ${cy - 0.5} `
      + `Q${cx} ${cy + ry * 1.0} ${cx - rx} ${cy - 0.5} Z`;
  }

  const clipId = `${ctx.idPrefix}-eye-${isLeftEye ? 'l' : 'r'}`;

  const lashWing = isFemale
    ? `<path d="M${cx - rx * 1.06} ${cy - 0.6} L${cx - rx * 1.24} ${cy - 3.6} `
      + `M${cx + rx * 1.02} ${cy - 0.8} L${cx + rx * 1.25} ${cy - 3.4}" `
      + `stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.9)}" stroke-linecap="round"/>`
    : '';

  return (
    `<defs><clipPath id="${clipId}"><path d="${eyePath}"/></clipPath></defs>`
    + `<path d="${eyePath}" fill="#FFF9EE" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.75)}"/>`
    + `<g clip-path="url(#${clipId})">`
    + `<circle cx="${cx + 1.2}" cy="${cy + 0.5}" r="${irisR}" fill="${iris.base}" stroke="${iris.shadow}" stroke-width="1.2"/>`
    + `<circle cx="${cx + 1.2}" cy="${cy + 0.8}" r="${irisR * 0.48}" fill="#1D110A"/>`
    + `<ellipse cx="${cx + 1.2}" cy="${cy + irisR * 0.52}" rx="${irisR * 0.58}" ry="${irisR * 0.28}" fill="${iris.highlight}" opacity="0.88"/>`
    + `<circle cx="${cx - irisR * 0.26}" cy="${cy - irisR * 0.34}" r="${Math.max(1.6, irisR * 0.28)}" fill="#FFFFFF"/>`
    + `<circle cx="${cx + irisR * 0.42}" cy="${cy + irisR * 0.14}" r="${Math.max(0.9, irisR * 0.13)}" fill="#FFFFFF" opacity="0.82"/>`
    + '</g>'
    + `<path d="${eyePath.split('Z')[0]}" fill="none" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, lidThickness)}" stroke-linecap="round"/>`
    + lashWing
  );
};

const renderEyebrowsSvg = (ctx: HeroRenderContext): string => {
  const { eyebrowStyle, hairColor } = ctx.appearance;
  const hair = HERO_HAIR_PALETTES[hairColor];

  const brow = (isLeft: boolean): string => {
    if (eyebrowStyle === 'arched') {
      return isLeft
        ? 'M82 78 Q91 71 99 77 Q92 75 82 81 Z'
        : 'M109 77 Q118 71 127 77 Q118 74.5 109 80 Z';
    }

    if (eyebrowStyle === 'refined') {
      return isLeft
        ? 'M82 79 Q91 73 99 78 Q92 76 82 81 Z'
        : 'M109 78 Q118 73 127 78 Q118 75.5 109 80 Z';
    }

    if (eyebrowStyle === 'fierce_angled') {
      return isLeft
        ? 'M81 74 L99 80 L98 85 L81 79 Z'
        : 'M109 80 L127 73 L127 78 L110 85 Z';
    }

    if (eyebrowStyle === 'notched_scar') {
      return isLeft
        ? 'M81 76 L91 78 L90 83 L81 81 Z M93.5 79 L99 81 L98 85 L92.8 83 Z'
        : 'M109 81 L126 75 L127 80 L110 85 Z';
    }

    // thick default
    return isLeft
      ? 'M80 76 L99 79 L98 84 L81 81 Z'
      : 'M109 79 L127 75 L127 80 L110 84 Z';
  };

  return (
    '<g data-part="eyebrows">'
    + `<path d="${brow(true)}" fill="${hair.shadow}" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.3)}" stroke-linejoin="round"/>`
    + `<path d="${brow(false)}" fill="${hair.shadow}" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.3)}" stroke-linejoin="round"/>`
    + '</g>'
  );
};

const renderNoseSvg = (ctx: HeroRenderContext): string => {
  const { noseShape, skinTone } = ctx.appearance;
  const skin = HERO_SKIN_PALETTES[skinTone];

  let path = 'M105 90 L108 99 Q105 102 100 100';

  if (noseShape === 'button') {
    path = 'M105 94 Q109 98 103 101 Q100 101 99 99';
  } else if (noseShape === 'broad') {
    path = 'M104 89 L109 99 Q105 103 98 100';
  } else if (noseShape === 'aquiline') {
    path = 'M104 88 Q111 94 108 100 Q103 102 100 99';
  } else if (noseShape === 'petite') {
    path = 'M106 94 Q108 98 104 100';
  }

  return (
    `<path d="${path}" fill="${skin.shadow}" fill-opacity="0.45" `
    + `stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.8)}" stroke-linecap="round" stroke-linejoin="round"/>`
  );
};

const renderMouthSvg = (ctx: HeroRenderContext): string => {
  const { mouthStyle } = ctx.appearance;

  if (mouthStyle === 'battle_grin') {
    return (
      '<path d="M93 108 Q104 110 116 107 C115 116, 108 119, 100 118 C95 117, 93 113, 93 108 Z" '
      + `fill="#FFF8EC" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.9)}" stroke-linejoin="round"/>`
      + `<path d="M96 112.5 Q105 114 114 111.5" fill="none" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.1)}"/>`
    );
  }

  if (mouthStyle === 'confident_smirk') {
    return (
      `<path d="M95 111 Q105 113 116 107.5" fill="none" stroke="${HERO_OUTLINE}" `
      + `stroke-width="${sw(ctx, 2.1)}" stroke-linecap="round"/>`
      + `<path d="M114 106 L117 108.5" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.4)}" stroke-linecap="round"/>`
    );
  }

  if (mouthStyle === 'defined_lips') {
    return (
      '<path d="M95 110 Q103 107.5 113 110 Q104 115 95 110 Z" fill="#C97367" '
      + `stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.5)}" stroke-linejoin="round"/>`
      + `<path d="M95 110 Q104 111 113 110" fill="none" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.35)}"/>`
    );
  }

  if (mouthStyle === 'warm_smile') {
    return (
      `<path d="M94 109 Q104 116 115 109" fill="none" stroke="${HERO_OUTLINE}" `
      + `stroke-width="${sw(ctx, 2.1)}" stroke-linecap="round"/>`
    );
  }

  if (mouthStyle === 'stoic') {
    return (
      `<path d="M96 111 L113 111" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 2.1)}" stroke-linecap="round"/>`
    );
  }

  // serious
  return (
    `<path d="M95 111 Q104 109 114 111" fill="none" stroke="${HERO_OUTLINE}" `
    + `stroke-width="${sw(ctx, 2.1)}" stroke-linecap="round"/>`
    + `<path d="M100 114 Q104 115.5 108 114" fill="none" stroke="${HERO_OUTLINE}" `
    + `stroke-width="${sw(ctx, 1.15)}" stroke-linecap="round" opacity="0.55"/>`
  );
};

const renderFacialScarSvg = (ctx: HeroRenderContext): string => {
  const { facialScar } = ctx.appearance;

  if (facialScar === 'none') {
    return '';
  }

  if (facialScar === 'cheek_cut') {
    return (
      `<path d="M80 99 L91 106" stroke="#8C3328" stroke-width="${sw(ctx, 2.2)}" stroke-linecap="round" opacity="0.88"/>`
      + '<path d="M80 100.3 L91 107.3" stroke="#FAD9CC" stroke-width="1.0" stroke-linecap="round" opacity="0.72"/>'
    );
  }

  if (facialScar === 'triple_claw') {
    return (
      '<path d="M77 95 L91 107 M81 92 L95 104 M85 89 L98 101" '
      + `stroke="#8A2D24" stroke-width="${sw(ctx, 1.9)}" stroke-linecap="round" opacity="0.86"/>`
      + '<path d="M77 96.2 L91 108.2 M81 93.2 L95 105.2" stroke="#FAD9CC" stroke-width="0.9" stroke-linecap="round" opacity="0.65"/>'
    );
  }

  if (facialScar === 'eye_slash') {
    return (
      `<path d="M89 69 L92 103" stroke="#8C3328" stroke-width="${sw(ctx, 2.2)}" stroke-linecap="round" opacity="0.88"/>`
      + '<path d="M90.3 69 L93.3 103" stroke="#FAD9CC" stroke-width="1.0" stroke-linecap="round" opacity="0.72"/>'
    );
  }

  if (facialScar === 'nose_bridge') {
    return (
      `<path d="M95 92 L113 89" stroke="#8C3328" stroke-width="${sw(ctx, 2.1)}" stroke-linecap="round" opacity="0.84"/>`
      + '<path d="M95 93.2 L113 90.2" stroke="#FAD9CC" stroke-width="0.9" stroke-linecap="round" opacity="0.7"/>'
    );
  }

  // war_paint_mask (matches reference panel 1 top-center fierce stripes)
  return (
    '<g opacity="0.82">'
    + '<path d="M68 86 Q88 94 102 88 Q116 94 134 86 L133 95 Q115 103 102 97 Q88 103 69 95 Z" fill="#2F2620"/>'
    + '<path d="M82 54 L94 74 M121 54 L110 74" stroke="#2F2620" stroke-width="4.2" stroke-linecap="round"/>'
    + '<path d="M77 101 L86 112 M126 101 L117 112" stroke="#2F2620" stroke-width="3.2" stroke-linecap="round"/>'
    + '</g>'
  );
};

const renderBeardSvg = (ctx: HeroRenderContext): string => {
  const { beardStyle, hairColor } = ctx.appearance;

  if (beardStyle === 'none') {
    return '';
  }

  const hair = HERO_HAIR_PALETTES[hairColor];
  const line = sw(ctx, 2.0);

  if (beardStyle === 'stubble') {
    return (
      '<path d="M76 101 C78 115, 89 124, 102 125 C115 125, 125 116, 128 102 '
      + `Q120 112 103 114 Q86 112 76 101 Z" fill="${hair.shadow}" opacity="0.28"/>`
      + '<circle cx="88" cy="117" r="0.9" fill="#3E2211" opacity="0.38"/>'
      + '<circle cx="96" cy="120" r="0.9" fill="#3E2211" opacity="0.38"/>'
      + '<circle cx="107" cy="119" r="0.9" fill="#3E2211" opacity="0.38"/>'
      + '<circle cx="115" cy="116" r="0.9" fill="#3E2211" opacity="0.38"/>'
    );
  }

  if (beardStyle === 'trimmed_short') {
    return (
      '<path d="M72 95 C73 114, 84 126, 103 128 C120 127, 130 115, 132 95 '
      + 'L126 95 C124 108, 117 115, 105 116 L97 116 C87 114, 80 107, 77 95 Z" '
      + `fill="${hair.base}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
      + `<path d="M90 107 Q104 102 118 107 Q104 111 90 107 Z" fill="${hair.shadow}" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.4)}"/>`
    );
  }

  if (beardStyle === 'spartan_braided') {
    return (
      '<path d="M71 95 C70 115, 81 128, 95 133 L97 148 L103 151 L109 148 L111 134 '
      + 'C125 129, 132 116, 133 95 L126 95 C124 108, 116 113, 105 113 '
      + `C94 113, 82 108, 78 95 Z" fill="${hair.base}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
      + `<path d="M92 107 Q104 102 118 107 Q104 112 92 107 Z" fill="${hair.shadow}" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.5)}"/>`
      + `<rect x="93" y="135" width="20" height="5" rx="2" fill="#C99738" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.5)}"/>`
      + `<path d="M98 122 L101 135 M108 122 L105 135" stroke="${hair.shadow}" stroke-width="1.8" stroke-linecap="round"/>`
      + `<path d="M84 113 Q88 123 94 127" stroke="${hair.highlight}" stroke-width="2" stroke-linecap="round" opacity="0.5"/>`
    );
  }

  if (beardStyle === 'goatee') {
    return (
      `<path d="M91 107 Q104 103 117 107 Q104 110 91 107 Z" fill="${hair.base}" stroke="${HERO_OUTLINE}" stroke-width="${sw(ctx, 1.4)}"/>`
      + '<path d="M94 114 C94 124, 98 131, 104 133 C110 131, 114 124, 114 114 '
      + `Q104 117 94 114 Z" fill="${hair.base}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
    );
  }

  // warrior_mustache
  return (
    '<path d="M85 109 C89 103, 98 102, 104 105 C110 102, 118 103, 122 109 '
    + 'C116 110, 111 108, 104 109 C97 108, 91 110, 85 109 Z" '
    + `fill="${hair.base}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
    + `<path d="M85 109 Q82 114 84 119 M122 109 Q124 114 122 118" stroke="${hair.shadow}" stroke-width="3" stroke-linecap="round"/>`
  );
};

export const renderHeadFaceSvg = (ctx: HeroRenderContext): string => {
  const skin = HERO_SKIN_PALETTES[ctx.appearance.skinTone];
  const m = ctx.metrics;
  const cx = HERO_CENTER_X;
  const facePath = getFacePath(ctx.appearance.faceShape);
  const clipId = `${ctx.idPrefix}-face-clip`;
  const line = sw(ctx, 2.8);

  const transform = `translate(${cx} ${124 + m.headOffsetY}) scale(${m.headScale}) translate(${-cx} -124)`;

  return (
    `<g data-part="head-face" transform="${transform}">`
    + `<defs><clipPath id="${clipId}"><path d="${facePath}"/></clipPath></defs>`
    // Back ear peeking in 3/4 view (left side of head = hero's right ear)
    + '<path d="M68 78 C58 76, 57 96, 67 98 C70 98, 72 92, 71 84 Z" '
    + `fill="${skin.base}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
    + `<path d="M64 83 C61 86, 62 92, 66 93" fill="none" stroke="${skin.shadow}" stroke-width="2" stroke-linecap="round"/>`
    // Face silhouette
    + `<path d="${facePath}" fill="${skin.base}" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
    // Warm 2-tone cel-shading along back edge & jaw
    + `<g clip-path="url(#${clipId})">`
    + `<path d="M122 39 L140 39 L140 130 L110 130 C123 114, 128 96, 126 74 C125 60, 124 48, 122 39 Z" fill="${skin.shadow}" opacity="0.58"/>`
    + `<path d="M66 105 C78 121, 96 125, 118 119 L116 128 L66 128 Z" fill="${skin.shadow}" opacity="0.46"/>`
    + `<ellipse cx="83" cy="64" rx="11" ry="6" fill="${skin.highlight}" opacity="0.55"/>`
    + `<ellipse cx="86" cy="100" rx="7.5" ry="3.5" fill="${skin.highlight}" opacity="0.42"/>`
    + renderFacialScarSvg(ctx)
    + '</g>'
    // Re-stroke jaw contour cleanly over clip
    + `<path d="${facePath}" fill="none" stroke="${HERO_OUTLINE}" stroke-width="${line}" stroke-linejoin="round"/>`
    // Eyes, brows, nose, mouth, beard
    + renderSingleEye(ctx, 90, 90, 8.2, 6.2, true)
    + renderSingleEye(ctx, 117, 89, 7.6, 5.9, false)
    + renderEyebrowsSvg(ctx)
    + renderNoseSvg(ctx)
    + renderMouthSvg(ctx)
    + renderBeardSvg(ctx)
    + '</g>'
  );
};
