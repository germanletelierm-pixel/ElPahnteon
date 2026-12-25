import type { GodName } from '@labrute/prisma';
import React from 'react';

type SealTier = 'blue' | 'red' | 'gold';

type PantheonGodSealProps = {
  god: GodName;
  tier: SealTier;
  unlocked: boolean;
  size?: number;
};

const SEAL_PALETTES: Record<SealTier, {
  rimOuter: string;
  rimInner: string;
  bgDark: string;
  bgMid: string;
  glow: string;
  glyph: string;
  glyphAccent: string;
}> = {
  blue: {
    rimOuter: '#B0C4DE',
    rimInner: '#4F7AA8',
    bgDark: '#102138',
    bgMid: '#1C4E80',
    glow: '#4FC3F7',
    glyph: '#E3F2FD',
    glyphAccent: '#42A5F5',
  },
  red: {
    rimOuter: '#E6B86A',
    rimInner: '#9E2A2B',
    bgDark: '#2B1014',
    bgMid: '#7F1D1D',
    glow: '#FF5252',
    glyph: '#FFEBEE',
    glyphAccent: '#FFB74D',
  },
  gold: {
    rimOuter: '#FFE082',
    rimInner: '#B8860B',
    bgDark: '#2B1F09',
    bgMid: '#8C6214',
    glow: '#FFD700',
    glyph: '#FFF8E1',
    glyphAccent: '#FFCA28',
  },
};

const LOCKED_PALETTE = {
  rimOuter: '#6B563E',
  rimInner: '#3E3124',
  bgDark: '#1D1712',
  bgMid: '#2D241C',
  glow: '#4A3A2B',
  glyph: '#9A8670',
  glyphAccent: '#6B563E',
};

const renderGodGlyph = (
  god: GodName,
  tier: SealTier,
  color: string,
  accent: string,
): React.ReactNode => {
  switch (god) {
    case 'zeus':
      if (tier === 'blue') {
        // Forked spark / lightning bolt.
        return (
          <g>
            <path
              d="M27 8L15 24h8l-4 16 14-18h-8l2-14z"
              fill={color}
              stroke={accent}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path
              d="M23 24l-8 8M25 22l9-5"
              stroke={accent}
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </g>
        );
      }

      if (tier === 'red') {
        // Storm cloud with double lightning.
        return (
          <g>
            <path
              d="M14 22a6 6 0 0 1 5-6 7 7 0 0 1 13 1 5 5 0 0 1 2 9H15a5 5 0 0 1-1-4z"
              fill={color}
              stroke={accent}
              strokeWidth="1.4"
            />
            <path
              d="M20 26l-3 6h4l-2 7 6-8h-4l2-5zM30 26l-3 5h3l-2 6 5-7h-3l2-4z"
              fill={accent}
              stroke={color}
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
          </g>
        );
      }

      return (
        <g>
          <path
            d="M24 7l5 10h8l-6 6 2 10-9-5-9 5 2-10-6-6h8l5-10z"
            fill={accent}
            opacity="0.35"
          />
          <path
            d="M26 7L14 24h8l-3 17 15-20h-8l0-14z"
            fill={color}
            stroke={accent}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </g>
      );

    case 'ares':
      if (tier === 'blue') {
        // Bloodied war blade.
        return (
          <g>
            <path
              d="M34 10L18 26l4 4 16-16 1-5-5 1z"
              fill={color}
              stroke={accent}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <path
              d="M14 24l10 10M18 30l-6 6M11 35l4 4"
              stroke={accent}
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <circle cx="29" cy="19" r="1.8" fill="#E53935" />
            <circle cx="24" cy="24" r="1.6" fill="#E53935" />
          </g>
        );
      }

      if (tier === 'red') {
        // Spartan helmet with crest.
        return (
          <g>
            <path
              d="M17 15c2-6 12-7 16 0 2 3 2 6 2 8l-3-2c-3-4-9-4-15-2v-4z"
              fill={accent}
              stroke={color}
              strokeWidth="1.2"
            />
            <path
              d="M15 21c0-5 18-5 18 0v10l-4 7-4-4v-9h-2v9l-4 4-4-7V21z"
              fill={color}
              stroke={accent}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <path d="M18 25h4M26 25h4" stroke="#2B1014" strokeWidth="2.2" />
          </g>
        );
      }

      return (
        <g>
          <path
            d="M13 13l22 22M35 13L13 35"
            stroke={color}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M16 32l-4 4M32 32l4 4M24 10v28"
            stroke={accent}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="24" cy="24" r="5" fill={accent} stroke={color} strokeWidth="1.4" />
        </g>
      );

    case 'gaia':
      if (tier === 'blue') {
        // Runic leaf / sprout.
        return (
          <g>
            <path
              d="M24 38V22"
              stroke={accent}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d="M24 26c-9-1-13-8-10-14 7 0 12 4 10 14z"
              fill={color}
              stroke={accent}
              strokeWidth="1.3"
            />
            <path
              d="M24 22c9-1 13-8 10-14-7 0-12 4-10 14z"
              fill={color}
              stroke={accent}
              strokeWidth="1.3"
            />
            <path d="M19 36h10" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          </g>
        );
      }

      if (tier === 'red') {
        // Emerging thorny roots.
        return (
          <g>
            <path
              d="M24 11v12M24 23c-5 2-9 6-12 14M24 23c5 2 9 6 12 14M24 23c-2 6-3 10-2 16M24 23c2 6 4 10 7 15"
              fill="none"
              stroke={color}
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <path
              d="M17 29l-4-2M31 29l4-2M20 17l-4-3M28 17l4-3"
              stroke={accent}
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx="24" cy="14" r="3.2" fill={accent} />
          </g>
        );
      }

      return (
        <g>
          <path
            d="M24 10c8 0 13 6 13 13 0 8-7 13-13 16-6-3-13-8-13-16 0-7 5-13 13-13z"
            fill={color}
            stroke={accent}
            strokeWidth="1.5"
          />
          <path
            d="M24 16v17M24 22l-6-4M24 26l6-4M19 31h10"
            stroke="#1B5E20"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      );

    case 'apollo':
      if (tier === 'blue') {
        // Radiant sun.
        return (
          <g>
            <circle cx="24" cy="24" r="7.5" fill={color} stroke={accent} strokeWidth="1.6" />
            <path
              d="M24 8v5M24 35v5M8 24h5M35 24h5M13 13l3.5 3.5M31.5 31.5L35 35M35 13l-3.5 3.5M16.5 31.5L13 35"
              stroke={color}
              strokeWidth="2.3"
              strokeLinecap="round"
            />
          </g>
        );
      }

      if (tier === 'red') {
        // Descending solar light pillar / spear.
        return (
          <g>
            <path d="M18 9h12l-3 18h-6L18 9z" fill={accent} opacity="0.55" />
            <path
              d="M24 7l3 22-3 11-3-11 3-22z"
              fill={color}
              stroke={accent}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <path
              d="M11 36h26M15 32h18"
              stroke={accent}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </g>
        );
      }

      return (
        <g>
          <path
            d="M24 7l4 8 9-3-3 9 7 5-8 4 1 9-8-5-8 5 1-9-8-4 7-5-3-9 9 3 4-8z"
            fill={accent}
            opacity="0.65"
          />
          <circle cx="24" cy="24" r="7" fill={color} stroke="#B8860B" strokeWidth="1.8" />
        </g>
      );

    case 'hades':
      if (tier === 'blue') {
        // Skull with toxic Styx drop (distinct from Ares).
        return (
          <g>
            <path
              d="M24 10c-6.5 0-11 4.5-11 10 0 3.7 1.8 6.4 4.5 8v5h13v-5c2.7-1.6 4.5-4.3 4.5-8 0-5.5-4.5-10-11-10z"
              fill={color}
              stroke={accent}
              strokeWidth="1.3"
            />
            <circle cx="19.5" cy="20" r="2.7" fill="#102138" />
            <circle cx="28.5" cy="20" r="2.7" fill="#102138" />
            <path d="M22.5 25h3l-1.5-2.5L22.5 25z" fill="#102138" />
            <path
              d="M34 26c0 0 4 4.5 4 7a4 4 0 0 1-8 0c0-2.5 4-7 4-7z"
              fill="#76FF03"
              stroke="#1B5E20"
              strokeWidth="1.1"
            />
          </g>
        );
      }

      if (tier === 'red') {
        // Spectral iron crown with violet hellfire (never Ares flame).
        return (
          <g>
            <path
              d="M17 17c1-4 4-6 7-9 3 3 6 5 7 9 3-1 5-4 5-6 2 5 1 10-2 12H14c-3-2-4-7-2-12 0 2 2 5 5 6z"
              fill="#BA68C8"
              opacity="0.9"
            />
            <path
              d="M12 31l2-13 6 6 4-8 4 8 6-6 2 13v5H12v-5z"
              fill="#3E2A4D"
              stroke="#E1BEE7"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path
              d="M24 22l2.5 4-2.5 4-2.5-4 2.5-4z"
              fill="#CE93D8"
            />
          </g>
        );
      }

      return (
        <g>
          <path
            d="M24 9v30M17 11v10a7 7 0 0 0 14 0V11M17 11l-3 5M31 11l3 5"
            fill="none"
            stroke={color}
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="24" r="4.5" fill="#AB47BC" stroke={accent} strokeWidth="1.4" />
        </g>
      );

    case 'athena':
      if (tier === 'blue') {
        // Geometric Aegis shield.
        return (
          <g>
            <path
              d="M24 9l12 4.5v10.5c0 7.5-5.2 13-12 15.5-6.8-2.5-12-8-12-15.5V13.5L24 9z"
              fill={color}
              stroke={accent}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M24 14v20M16.5 21h15"
              stroke="#0D386E"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <circle cx="24" cy="21" r="3.2" fill={accent} />
          </g>
        );
      }

      if (tier === 'red') {
        // Crossed tactical spear and shield.
        return (
          <g>
            <path
              d="M11 37L36 12"
              stroke={accent}
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <path d="M37 11l-5 1 4 4 1-5z" fill={color} />
            <path
              d="M24 14l9 3.5v8.5c0 5.8-4 10-9 12-5-2-9-6.2-9-12v-8.5L24 14z"
              fill={color}
              stroke={accent}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path d="M24 18v15M18.5 23.5h11" stroke="#4E1C1C" strokeWidth="1.8" />
          </g>
        );
      }

      return (
        <g>
          <path
            d="M24 8l13 5v11c0 8.5-5.6 14.5-13 17-7.4-2.5-13-8.5-13-17V13L24 8z"
            fill={color}
            stroke={accent}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M24 13l5 10-5 11-5-11 5-10z"
            fill={accent}
            stroke="#006064"
            strokeWidth="1.4"
          />
        </g>
      );

    case 'poseidon':
      if (tier === 'blue') {
        // Spiral tidal wave.
        return (
          <g>
            <path
              d="M9 28c5-8 10-14 18-14 6 0 10 4 10 9 0 4-3 7-7 7-3 0-5-2-5-4.5s2-4 4-3.5"
              fill="none"
              stroke={color}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <path
              d="M10 34c7 2 18 2 28-1"
              fill="none"
              stroke={accent}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </g>
        );
      }

      if (tier === 'red') {
        // Maelstrom trident.
        return (
          <g>
            <path
              d="M24 9v30M15 12v8a9 9 0 0 0 18 0v-8"
              fill="none"
              stroke={color}
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <path
              d="M24 7l3 5h-6l3-5zM15 10l2.5 4h-5L15 10zM33 10l2.5 4h-5L33 10z"
              fill={accent}
            />
            <path
              d="M11 33c4 2 8 3 13 3s9-1 13-3"
              fill="none"
              stroke={accent}
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </g>
        );
      }

      return (
        <g>
          <path
            d="M24 8v31M14 12v9a10 10 0 0 0 20 0v-9"
            fill="none"
            stroke={color}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle
            cx="24"
            cy="24"
            r="14"
            fill="none"
            stroke={accent}
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
        </g>
      );
  }
};

export const PantheonGodSeal = ({
  god,
  tier,
  unlocked,
  size = 46,
}: PantheonGodSealProps) => {
  const palette = unlocked ? SEAL_PALETTES[tier] : LOCKED_PALETTE;
  const gradId = `seal-${god}-${tier}-${unlocked ? 'on' : 'off'}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      style={{
        display: 'block',
        filter: unlocked ? `drop-shadow(0 0 7px ${palette.glow})` : 'drop-shadow(0 2px 4px rgba(0,0,0,0.65))',
      }}
    >
      <defs>
        <radialGradient id={`${gradId}-bg`} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor={palette.bgMid} />
          <stop offset="100%" stopColor={palette.bgDark} />
        </radialGradient>
        <linearGradient id={`${gradId}-rim`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={palette.rimOuter} />
          <stop offset="50%" stopColor={palette.rimInner} />
          <stop offset="100%" stopColor={palette.rimOuter} />
        </linearGradient>
      </defs>

      {/* Beveled metallic octagonal seal frame */}
      <polygon
        points="14,2 34,2 46,14 46,34 34,46 14,46 2,34 2,14"
        fill={`url(#${gradId}-rim)`}
        stroke="#1C130C"
        strokeWidth="2"
      />
      <polygon
        points="16,5 32,5 43,16 43,32 32,43 16,43 5,32 5,16"
        fill={`url(#${gradId}-bg)`}
        stroke={palette.rimOuter}
        strokeWidth="1.2"
        strokeOpacity={unlocked ? 0.9 : 0.45}
      />

      {renderGodGlyph(god, tier, palette.glyph, palette.glyphAccent)}
    </svg>
  );
};
