import type {
  BruteForRender,
  PantheonHeroAppearance,
  PantheonHeroEquippedVisuals,
} from '@labrute/core';
import {
  Box, type BoxProps,
} from '@mui/material';
import React, {
  forwardRef, useId, useMemo,
} from 'react';
import {
  HERO_VIEWBOX_WIDTH,
} from './heroMetrics';
import {
  buildHeroInnerSvg,
  createHeroRenderContext,
  HERO_CROP_VIEWBOX,
  type HeroCropMode,
  resolveBruteHeroRenderProps,
} from './heroSvgBuilder';

export interface PantheonHeroSvgProps extends Omit<BoxProps, 'children'> {
  appearance?: PantheonHeroAppearance;
  brute?: BruteForRender;
  equippedVisuals?: PantheonHeroEquippedVisuals | null;
  looking?: 'left' | 'right';
  showGroundShadow?: boolean;
  crop?: HeroCropMode;
  label?: string;
}

const getCropAspectRatio = (crop: HeroCropMode): string => {
  if (crop === 'head') {
    return '1 / 1';
  }

  if (crop === 'bust') {
    return '144 / 128';
  }

  return '200 / 260';
};

export const PantheonHeroSvg = forwardRef<HTMLDivElement, PantheonHeroSvgProps>(({
  appearance,
  brute,
  equippedVisuals,
  looking = 'right',
  showGroundShadow = true,
  crop = 'full',
  label,
  sx,
  ...rest
}, ref) => {
  const reactId = useId();

  const resolved = useMemo(() => {
    if (appearance) {
      return {
        appearance,
        equippedVisuals: equippedVisuals ?? undefined,
      };
    }

    if (brute) {
      const fromBrute = resolveBruteHeroRenderProps(brute);

      return {
        appearance: fromBrute.appearance,
        equippedVisuals: equippedVisuals ?? fromBrute.equippedVisuals,
      };
    }

    return null;
  }, [appearance, brute, equippedVisuals]);

  const innerSvg = useMemo(() => {
    if (!resolved) {
      return '';
    }

    const ctx = createHeroRenderContext({
      appearance: resolved.appearance,
      equippedVisuals: resolved.equippedVisuals,
      idPrefix: `ph-${reactId}`,
    });

    return buildHeroInnerSvg(ctx, {
      showGroundShadow,
      crop,
    });
  }, [crop, reactId, resolved, showGroundShadow]);

  if (!resolved) {
    return null;
  }

  const altText = label ?? brute?.name ?? 'Hero';
  const viewBox = HERO_CROP_VIEWBOX[crop];
  const flipped = looking === 'left';

  return (
    <Box
      ref={ref}
      role="img"
      aria-label={altText}
      sx={{
        position: 'relative',
        display: 'block',
        width: '100%',
        aspectRatio: getCropAspectRatio(crop),
        overflow: crop === 'full' ? 'visible' : 'hidden',
        lineHeight: 0,
        userSelect: 'none',
        ...sx,
      }}
      {...rest}
    >
      <Box
        component="svg"
        xmlns="http://www.w3.org/2000/svg"
        viewBox={viewBox}
        sx={{
          display: 'block',
          width: '100%',
          height: '100%',
          overflow: crop === 'full' ? 'visible' : 'hidden',
        }}
      >
        <g
          transform={flipped ? `translate(${HERO_VIEWBOX_WIDTH} 0) scale(-1 1)` : undefined}
          dangerouslySetInnerHTML={{ __html: innerSvg }}
        />
      </Box>
    </Box>
  );
});
