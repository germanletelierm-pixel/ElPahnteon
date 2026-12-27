import type { GodName } from '@labrute/prisma';
import { Box } from '@mui/material';
import { keyframes } from '@mui/system';
import React from 'react';
import { getPantheonAuraSprite } from './auraSprites';

const pulseSoft = keyframes`
  0%, 100% { opacity: 0.72; transform: scale(0.97); }
  50% { opacity: 1; transform: scale(1.04); }
`;

const spriteScrollX = keyframes`
  from { transform: translate3d(0%, 0, 0); }
  to { transform: translate3d(-100%, 0, 0); }
`;

type CellAuraPreviewProps = {
  aura?: GodName | null;
  shiningArmor?: boolean;
};

const AURA_BASE_HEIGHT_PCT = 96;
const AURA_SCALE_FACTOR = 1.25;

/**
 * Renders all 7 official animated WebP aura spritesheets via GPU-composited steps()
 * scaled +25% with transform-origin locked to footAnchorRatio so the floor ring
 * stays aligned directly beneath the Brute's feet.
 * Always layered strictly behind the original Brute sprite (zIndex: 1).
 */
export const CellAuraPreview = ({
  aura = null,
  shiningArmor = false,
}: CellAuraPreviewProps) => {
  const spriteSpec = getPantheonAuraSprite(aura);

  if (!aura && !shiningArmor) {
    return null;
  }

  const durationSec = spriteSpec ? (spriteSpec.frameCount / spriteSpec.fps).toFixed(3) : '1.500';

  const bottomOffsetPct = spriteSpec
    ? ((1 - spriteSpec.footAnchorRatio) * AURA_BASE_HEIGHT_PCT)
    : 0;

  return (
    <Box
      aria-hidden="true"
      sx={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        overflow: 'visible',
        zIndex: 1,
      }}
    >
      {/* Level 1000 Shining Divine Armor golden border halo */}
      {shiningArmor && (
        <Box
          sx={{
            position: 'absolute',
            inset: 4,
            borderRadius: '8px',
            border: '2px solid rgba(255, 215, 0, 0.65)',
            boxShadow: 'inset 0 0 22px rgba(255, 215, 0, 0.42)',
            animation: `${pulseSoft} 2.6s ease-in-out infinite`,
          }}
        />
      )}

      {/* Official Animated WebP Spritesheets for all 7 Gods (+25% scale locked to foot anchor) */}
      {spriteSpec && (
        <Box
          data-aura-sprite={spriteSpec.god}
          sx={{
            position: 'absolute',
            left: '50%',
            bottom: `calc(20px - ${bottomOffsetPct.toFixed(2)}%)`,
            height: `${AURA_BASE_HEIGHT_PCT}%`,
            maxWidth: 'none',
            aspectRatio: `${spriteSpec.frameWidth} / ${spriteSpec.frameHeight}`,
            transform: `translateX(-50%) scale(${AURA_SCALE_FACTOR})`,
            transformOrigin: `50% ${(spriteSpec.footAnchorRatio * 100).toFixed(2)}%`,
            overflow: 'hidden',
          }}
        >
          <Box
            component="img"
            src={spriteSpec.src}
            alt=""
            draggable={false}
            sx={{
              display: 'block',
              height: '100%',
              width: `${spriteSpec.frameCount * 100}%`,
              maxWidth: 'none',
              userSelect: 'none',
              willChange: 'transform',
              animation: `${spriteScrollX} ${durationSec}s steps(${spriteSpec.frameCount}, end) infinite`,
            }}
          />
        </Box>
      )}
    </Box>
  );
};
