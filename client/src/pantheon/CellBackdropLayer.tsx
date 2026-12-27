import {
  getPantheonCellTheme,
  getPantheonPanelSkin,
  PantheonCellThemeId,
  PantheonPanelSkinId,
} from '@labrute/core';
import { Box } from '@mui/material';
import React, { useEffect, useState } from 'react';

type CellBackdropLayerProps = {
  themeId?: PantheonCellThemeId | string | null;
  panelSkinId?: PantheonPanelSkinId | string | null;
  usePanelSkinBackdrop?: boolean;
};

/**
 * Non-destructive panoramic backdrop rendered behind the Cell/Arena layout.
 * Uses the active panel skin backdrop (Coliseo Clásico / Templo del Olimpo) when enabled,
 * or probes /images/themes/<id>.webp with a procedural colosseum arch fallback.
 */
export const CellBackdropLayer = ({
  themeId,
  panelSkinId,
  usePanelSkinBackdrop = false,
}: CellBackdropLayerProps) => {
  const theme = getPantheonCellTheme(themeId);
  const skin = getPantheonPanelSkin(panelSkinId);
  const resolvedImagePath = usePanelSkinBackdrop ? skin.backdropImage : theme.imagePath;
  const [imageReady, setImageReady] = useState(false);

  useEffect(() => {
    let active = true;

    setImageReady(false);

    const img = new window.Image();

    img.onload = () => {
      if (active) {
        setImageReady(true);
      }
    };

    img.onerror = () => {
      if (active) {
        setImageReady(false);
      }
    };

    img.src = resolvedImagePath;

    return () => {
      active = false;
    };
  }, [resolvedImagePath]);

  const { palette } = theme;

  return (
    <Box
      aria-hidden="true"
      sx={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
        background: palette.skyGradient,
      }}
    >
      {/* Optional custom WebP panoramic artwork */}
      {imageReady && (
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `url("${resolvedImagePath}")`,
            backgroundSize: 'cover',
            backgroundPosition: 'center top',
            backgroundRepeat: 'no-repeat',
          }}
        />
      )}

      {/* Atmospheric horizon glow */}
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          background: palette.horizonGlow,
        }}
      />

      {/* Procedural panoramic colosseum arches framing left/right margins */}
      {!imageReady && (
        <Box
          component="svg"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMax slice"
          sx={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            opacity: 0.72,
          }}
        >
          {/* Distant curved amphitheatre wall */}
          <path
            d="M0 320 Q360 250 720 270 Q1080 250 1440 320 L1440 900 L0 900 Z"
            fill={palette.archSilhouetteColor}
            opacity={0.45}
          />
          {/* Left colonnade arches */}
          {[40, 150, 260].map((x) => (
            <g key={`l-${x}`}>
              <path
                d={`M${x} 900 L${x} 390 Q${x + 42} 310 ${x + 84} 390 L${x + 84} 900 Z`}
                fill={palette.archSilhouetteColor}
                opacity={0.62}
              />
              <rect
                x={x + 6}
                y={400}
                width={10}
                height={480}
                fill={palette.columnHighlight}
              />
              <path
                d={`M${x + 18} 900 L${x + 18} 450 Q${x + 42} 390 ${x + 66} 450 L${x + 66} 900 Z`}
                fill="rgba(0,0,0,0.28)"
              />
            </g>
          ))}
          {/* Right colonnade arches */}
          {[1096, 1206, 1316].map((x) => (
            <g key={`r-${x}`}>
              <path
                d={`M${x} 900 L${x} 390 Q${x + 42} 310 ${x + 84} 390 L${x + 84} 900 Z`}
                fill={palette.archSilhouetteColor}
                opacity={0.62}
              />
              <rect
                x={x + 68}
                y={400}
                width={10}
                height={480}
                fill={palette.columnHighlight}
              />
              <path
                d={`M${x + 18} 900 L${x + 18} 450 Q${x + 42} 390 ${x + 66} 450 L${x + 66} 900 Z`}
                fill="rgba(0,0,0,0.28)"
              />
            </g>
          ))}
          {/* Decorative upper frieze lines */}
          <line
            x1="0"
            y1="340"
            x2="1440"
            y2="340"
            stroke={palette.accentColor}
            strokeWidth="3"
            opacity="0.35"
          />
          <line
            x1="0"
            y1="352"
            x2="1440"
            y2="352"
            stroke={palette.columnHighlight}
            strokeWidth="2"
            opacity="0.3"
          />
          {/* Subtle arena sand floor curve */}
          <path
            d="M0 780 Q720 715 1440 780 L1440 900 L0 900 Z"
            fill={palette.vignetteColor}
            opacity={0.55}
          />
        </Box>
      )}

      {/* Soft perimeter vignette keeping the central parchment crisp and legible */}
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          background:
            `radial-gradient(ellipse at 50% 45%, transparent 44%, ${palette.vignetteColor} 100%)`,
        }}
      />
    </Box>
  );
};
