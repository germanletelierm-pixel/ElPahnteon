import type { GodName } from '@labrute/prisma';
import { Box } from '@mui/material';
import { keyframes } from '@mui/system';
import React, { useId } from 'react';
import { getPantheonAuraSprite } from './auraSprites';

const pulseSoft = keyframes`
  0%, 100% { opacity: 0.72; transform: scale(0.97); }
  50% { opacity: 1; transform: scale(1.04); }
`;

const riseSlow = keyframes`
  0% { transform: translateY(14px); opacity: 0; }
  30% { opacity: 0.98; }
  100% { transform: translateY(-48px); opacity: 0; }
`;

const spinSlow = keyframes`
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
`;

const spriteScrollX = keyframes`
  from { transform: translate3d(0%, 0, 0); }
  to { transform: translate3d(-100%, 0, 0); }
`;

const APOLLO_RAY_ANGLES = Array.from({ length: 12 }, (_, idx) => idx * 30);

type CellAuraPreviewProps = {
  aura?: GodName | null;
  shiningArmor?: boolean;
};

/**
 * Renders the 6 official animated WebP aura spritesheets via GPU-composited steps()
 * and restores Apollo's clean pre-F4.1 12-ray solar halo.
 * Always layered strictly behind the original Brute sprite (zIndex: 1).
 */
export const CellAuraPreview = ({
  aura = null,
  shiningArmor = false,
}: CellAuraPreviewProps) => {
  const rawId = useId();
  const uid = rawId.replace(/:/g, '');
  const spriteSpec = getPantheonAuraSprite(aura);

  if (!aura && !shiningArmor) {
    return null;
  }

  // Place the hollow ground ring at footAnchorRatio right under the Brute's feet (~18px from bottom).
  const durationSec = spriteSpec ? (spriteSpec.frameCount / spriteSpec.fps).toFixed(3) : '1.500';
  const bottomOffsetPct = spriteSpec ? ((1 - spriteSpec.footAnchorRatio) * 100) : 0;

  return (
    <Box
      aria-hidden="true"
      sx={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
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

      {/* Official Animated WebP Spritesheets (Zeus, Ares, Gaia, Hades, Athena, Poseidon) */}
      {spriteSpec && (
        <Box
          data-aura-sprite={spriteSpec.god}
          sx={{
            position: 'absolute',
            left: '50%',
            bottom: `calc(18px - ${(bottomOffsetPct * 0.96).toFixed(2)}%)`,
            height: '96%',
            maxWidth: '112%',
            aspectRatio: `${spriteSpec.frameWidth} / ${spriteSpec.frameHeight}`,
            transform: 'translateX(-50%)',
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

      {/* Restored clean Apollo 12-ray solar halo (pre-F4.1 design, zero Saiyan flame mantle) */}
      {aura === 'apollo' && (
        <Box
          component="svg"
          viewBox="0 0 120 200"
          sx={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
          }}
        >
          <defs>
            <radialGradient id={`${uid}-apollo-glow`} cx="50%" cy="40%" r="56%">
              <stop offset="0%" stopColor="#FFFDE7" stopOpacity="0.72" />
              <stop offset="50%" stopColor="#FFD54F" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#FB8C00" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`${uid}-apollo-beam`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFF9C4" stopOpacity="0.62" />
              <stop offset="100%" stopColor="#FFD54F" stopOpacity="0.06" />
            </linearGradient>
          </defs>
          <polygon points="32,0 88,0 108,180 12,180" fill={`url(#${uid}-apollo-beam)`} />
          <circle cx="60" cy="76" r="54" fill={`url(#${uid}-apollo-glow)`} />
          {/* 12-ray 360° rotating solar halo */}
          <g style={{
            transformOrigin: '60px 76px',
            animation: `${spinSlow} 18s linear infinite`,
          }}>
            {APOLLO_RAY_ANGLES.map((deg) => (
              <line
                key={deg}
                x1="60"
                y1="76"
                x2="60"
                y2="14"
                stroke="#FFD54F"
                strokeWidth={deg % 60 === 0 ? 3 : 1.7}
                strokeLinecap="round"
                opacity="0.72"
                transform={`rotate(${deg} 60 76)`}
              />
            ))}
            <circle
              cx="60"
              cy="76"
              r="38"
              fill="none"
              stroke="#FFF59D"
              strokeWidth="2.2"
              strokeDasharray="6 5"
            />
          </g>
          <ellipse
            cx="60"
            cy="176"
            rx="46"
            ry="12"
            fill="rgba(255, 213, 79, 0.28)"
            stroke="#FFD54F"
            strokeWidth="2.4"
          />
          <g style={{ animation: `${riseSlow} 2.3s linear infinite` }}>
            <circle cx="28" cy="138" r="2.8" fill="#FFFDE7" />
            <circle cx="92" cy="126" r="3" fill="#FFD54F" />
            <circle cx="42" cy="108" r="2" fill="#FFFFFF" />
          </g>
        </Box>
      )}
    </Box>
  );
};
