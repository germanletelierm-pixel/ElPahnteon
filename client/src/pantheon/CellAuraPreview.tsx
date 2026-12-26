import type { GodName } from '@labrute/prisma';
import { Box } from '@mui/material';
import { keyframes } from '@mui/system';
import React, { useId } from 'react';

const pulseSoft = keyframes`
  0%, 100% { opacity: 0.78; transform: scale(0.97); }
  50% { opacity: 1; transform: scale(1.045); }
`;

const flickerFast = keyframes`
  0%, 100% { opacity: 0.45; }
  16% { opacity: 1; }
  38% { opacity: 0.5; }
  62% { opacity: 1; }
  82% { opacity: 0.25; }
`;

const riseSlow = keyframes`
  0% { transform: translateY(16px); opacity: 0; }
  25% { opacity: 1; }
  100% { transform: translateY(-54px); opacity: 0; }
`;

const spinSlow = keyframes`
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
`;

const spinReverse = keyframes`
  from { transform: rotate(360deg); }
  to { transform: rotate(0deg); }
`;

const waveSway = keyframes`
  0%, 100% { transform: translateX(-4px) scaleY(0.95); opacity: 0.82; }
  50% { transform: translateX(4px) scaleY(1.07); opacity: 1; }
`;

const kiBreath = keyframes`
  0%, 100% { transform: scaleX(0.96) scaleY(0.94) translateY(3px); opacity: 0.88; }
  50% { transform: scaleX(1.04) scaleY(1.06) translateY(-4px); opacity: 1; }
`;

const kiPulseWave = keyframes`
  0% { transform: scale(0.84); opacity: 0.78; }
  100% { transform: scale(1.24); opacity: 0; }
`;

const APOLLO_RAY_ANGLES = Array.from({ length: 12 }, (_, idx) => idx * 30);

/**
 * Full-body Saiyan / Ki mantle silhouettes (viewBox 120×200) wrapping head-to-toe
 * strictly BEHIND the original Brute sprite (zIndex: 1) so the face stays 100% clear.
 */
const OUTER_KI_PATH = [
  'M18,178',
  'L10,148 L18,136 L7,108 L19,94 L12,68 L27,58 L24,32 L40,36 L47,12 L60,26',
  'L73,12 L80,36 L96,32 L93,58 L108,68 L101,94 L113,108 L102,136 L110,148 L102,178 Z',
].join(' ');

const MID_KI_PATH = [
  'M24,178',
  'L18,150 L25,134 L16,108 L26,90 L22,66 L35,54 L34,36 L48,40 L60,18',
  'L72,40 L86,36 L85,54 L98,66 L94,90 L104,108 L95,134 L102,150 L96,178 Z',
].join(' ');

const INNER_KI_PATH = [
  'M30,178',
  'L26,152 L32,132 L26,106 L34,88 L32,66 L44,54 L50,36 L60,44',
  'L70,36 L76,54 L88,66 L86,88 L94,106 L88,132 L94,152 L90,178 Z',
].join(' ');

/**
 * 5-pointed death pentagram projected inside Hades's ground ellipse (cx=60, cy=176).
 */
const getPentagramPoints = (
  cx: number,
  cy: number,
  rx: number,
  ry: number,
): string => {
  const starOrder = [0, 2, 4, 1, 3, 0];

  return starOrder.map((idx) => {
    const angle = (-Math.PI / 2) + ((idx / 5) * Math.PI * 2);
    const x = (cx + (Math.cos(angle) * rx)).toFixed(1);
    const y = (cy + (Math.sin(angle) * ry)).toFixed(1);

    return `${x},${y}`;
  }).join(' ');
};

const HADES_PENTAGRAM_POINTS = getPentagramPoints(60, 176, 40, 11.5);

type CellAuraPreviewProps = {
  aura?: GodName | null;
  shiningArmor?: boolean;
};

/**
 * Full-body (viewBox 120×200) animated Super-Saiyan / Ki mantle Aura overlays for all 7 Gods.
 * Layered cleanly behind the original Brute sprite (zIndex: 1) so the face stays crisp.
 */
export const CellAuraPreview = ({
  aura = null,
  shiningArmor = false,
}: CellAuraPreviewProps) => {
  const rawId = useId();
  const uid = rawId.replace(/:/g, '');

  if (!aura && !shiningArmor) {
    return null;
  }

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
            border: '2px solid rgba(255, 215, 0, 0.72)',
            boxShadow: 'inset 0 0 24px rgba(255, 215, 0, 0.45)',
            animation: `${pulseSoft} 2.6s ease-in-out infinite`,
          }}
        />
      )}

      {/* ZEUS — Super Saiyan 2 Electric Blue / White Ki Mantle + Thick Zigzag Bolts */}
      {aura === 'zeus' && (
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
            <radialGradient id={`${uid}-zeus-glow`} cx="50%" cy="54%" r="58%">
              <stop offset="0%" stopColor="#E1F5FE" stopOpacity="0.82" />
              <stop offset="42%" stopColor="#29B6F6" stopOpacity="0.54" />
              <stop offset="100%" stopColor="#01579B" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`${uid}-zeus-ki`} x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#0288D1" stopOpacity="0.92" />
              <stop offset="55%" stopColor="#4FC3F7" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.65" />
            </linearGradient>
          </defs>
          <ellipse cx="60" cy="108" rx="58" ry="88" fill={`url(#${uid}-zeus-glow)`} />
          {/* Spiky SSJ2 full-body Ki mantle */}
          <g style={{
            transformOrigin: '60px 176px',
            animation: `${kiBreath} 0.95s ease-in-out infinite`,
          }}>
            <path d={OUTER_KI_PATH} fill={`url(#${uid}-zeus-ki)`} stroke="#E1F5FE" strokeWidth="1.8" opacity="0.88" />
            <path d={MID_KI_PATH} fill="#81D4FA" opacity="0.72" />
            <path d={INNER_KI_PATH} fill="#FFFFFF" opacity="0.58" />
          </g>
          {/* Intense electric ground rune ring */}
          <g style={{
            transformOrigin: '60px 176px',
            animation: `${pulseSoft} 1.4s ease-in-out infinite`,
          }}>
            <ellipse
              cx="60"
              cy="176"
              rx="51"
              ry="13.5"
              fill="rgba(41, 182, 246, 0.34)"
              stroke="#4FC3F7"
              strokeWidth="3.2"
              strokeDasharray="10 4"
            />
            <ellipse
              cx="60"
              cy="176"
              rx="37"
              ry="9.5"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2"
            />
          </g>
          {/* Thick zigzag SSJ2 arcs around crown, torso, and feet */}
          <g style={{ animation: `${flickerFast} 0.85s steps(3, end) infinite` }}>
            <polyline
              points="14,16 32,48 18,58 38,94 20,112 38,144 24,174"
              fill="none"
              stroke="#03A9F4"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.7"
            />
            <polyline
              points="14,16 32,48 18,58 38,94 20,112 38,144 24,174"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <polyline
              points="44,8 36,30 50,38 38,60"
              fill="none"
              stroke="#FFF9C4"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
          </g>
          <g style={{ animation: `${flickerFast} 1.05s 0.28s steps(3, end) infinite` }}>
            <polyline
              points="106,16 88,48 102,60 82,94 100,114 82,146 96,174"
              fill="none"
              stroke="#03A9F4"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.7"
            />
            <polyline
              points="106,16 88,48 102,60 82,94 100,114 82,146 96,174"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <polyline
              points="76,8 84,30 70,38 82,60"
              fill="none"
              stroke="#FFF9C4"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
          </g>
          <g style={{ animation: `${riseSlow} 1.5s linear infinite` }}>
            <circle cx="22" cy="116" r="2.8" fill="#FFFFFF" />
            <circle cx="98" cy="100" r="2.8" fill="#FFF9C4" />
            <circle cx="42" cy="48" r="2.3" fill="#E1F5FE" />
          </g>
        </Box>
      )}

      {/* ARES — Fierce Crimson / Fire-Red Saiyan Flame Mantle + Shockwaves + Fast Embers */}
      {aura === 'ares' && (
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
            <radialGradient id={`${uid}-ares-glow`} cx="50%" cy="62%" r="60%">
              <stop offset="0%" stopColor="#FFD54F" stopOpacity="0.78" />
              <stop offset="40%" stopColor="#FF1744" stopOpacity="0.62" />
              <stop offset="100%" stopColor="#7F0000" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`${uid}-ares-ki`} x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#B71C1C" stopOpacity="0.96" />
              <stop offset="42%" stopColor="#FF1744" stopOpacity="0.92" />
              <stop offset="78%" stopColor="#FF6D00" stopOpacity="0.86" />
              <stop offset="100%" stopColor="#FFD54F" stopOpacity="0.74" />
            </linearGradient>
          </defs>
          <ellipse cx="60" cy="116" rx="60" ry="84" fill={`url(#${uid}-ares-glow)`} />
          {/* Expanding red Ki shockwave rings */}
          <ellipse
            cx="60"
            cy="176"
            rx="46"
            ry="13"
            fill="none"
            stroke="#FF1744"
            strokeWidth="2.5"
            style={{
              transformOrigin: '60px 176px',
              animation: `${kiPulseWave} 1.4s ease-out infinite`,
            }}
          />
          <ellipse
            cx="60"
            cy="176"
            rx="52"
            ry="14"
            fill="rgba(183, 28, 28, 0.5)"
            stroke="#FF6D00"
            strokeWidth="3.2"
          />
          {/* Aggressive full-body crimson Saiyan flame mantle */}
          <g style={{
            transformOrigin: '60px 178px',
            animation: `${kiBreath} 0.9s ease-in-out infinite`,
          }}>
            <path d={OUTER_KI_PATH} fill={`url(#${uid}-ares-ki)`} stroke="#FFD54F" strokeWidth="1.4" opacity="0.95" />
            <path d={MID_KI_PATH} fill="#FF3D00" opacity="0.85" />
            <path d={INNER_KI_PATH} fill="#FFAB00" opacity="0.72" />
          </g>
          {/* Fast rising embers & sparks */}
          <g style={{ animation: `${riseSlow} 1.15s linear infinite` }}>
            <circle cx="18" cy="132" r="3.2" fill="#FFD54F" />
            <circle cx="102" cy="124" r="3.4" fill="#FF5722" />
            <circle cx="34" cy="78" r="2.6" fill="#FFEA00" />
            <circle cx="88" cy="72" r="2.6" fill="#FF6D00" />
          </g>
          <g style={{ animation: `${riseSlow} 1.45s 0.55s linear infinite` }}>
            <circle cx="28" cy="154" r="2.6" fill="#FF1744" />
            <circle cx="94" cy="148" r="2.8" fill="#FFE082" />
            <circle cx="48" cy="48" r="2.4" fill="#FFD54F" />
            <circle cx="76" cy="52" r="2.4" fill="#FF3D00" />
          </g>
        </Box>
      )}

      {/* GAIA — Intense Emerald Vital Flame Mantle + Spiraling Leaves + Living Roots */}
      {aura === 'gaia' && (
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
            <radialGradient id={`${uid}-gaia-glow`} cx="50%" cy="60%" r="58%">
              <stop offset="0%" stopColor="#69F0AE" stopOpacity="0.72" />
              <stop offset="52%" stopColor="#00C853" stopOpacity="0.44" />
              <stop offset="100%" stopColor="#1B5E20" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`${uid}-gaia-ki`} x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#1B5E20" stopOpacity="0.92" />
              <stop offset="55%" stopColor="#00C853" stopOpacity="0.86" />
              <stop offset="100%" stopColor="#B9F6CA" stopOpacity="0.72" />
            </linearGradient>
          </defs>
          <ellipse cx="60" cy="116" rx="58" ry="82" fill={`url(#${uid}-gaia-glow)`} />
          <g style={{
            transformOrigin: '60px 178px',
            animation: `${kiBreath} 1.35s ease-in-out infinite`,
          }}>
            <path d={OUTER_KI_PATH} fill={`url(#${uid}-gaia-ki)`} stroke="#B9F6CA" strokeWidth="1.5" opacity="0.88" />
            <path d={MID_KI_PATH} fill="#00E676" opacity="0.62" />
            <path d={INNER_KI_PATH} fill="#CCFF90" opacity="0.45" />
          </g>
          <ellipse
            cx="60"
            cy="176"
            rx="50"
            ry="13"
            fill="rgba(27, 94, 32, 0.42)"
            stroke="#69F0AE"
            strokeWidth="2.8"
          />
          {/* Living roots embracing the base */}
          <path
            d="M10,182 Q26,156 44,176 M110,182 Q94,156 76,176 M22,172 Q36,150 52,168 M98,172 Q84,150 68,168"
            fill="none"
            stroke="#8D6E63"
            strokeWidth="4"
            strokeLinecap="round"
          />
          {/* Ascending emerald vine spirals */}
          <path
            d="M18,174 C8,136 108,128 98,88 C88,54 18,50 32,20"
            fill="none"
            stroke="#B9F6CA"
            strokeWidth="3"
            strokeDasharray="10 5"
            opacity="0.92"
          />
          <path
            d="M102,174 C112,136 12,128 22,88 C32,54 102,50 88,20"
            fill="none"
            stroke="#00E676"
            strokeWidth="2.6"
            strokeDasharray="8 6"
            opacity="0.86"
          />
          <g style={{ animation: `${riseSlow} 1.95s linear infinite` }}>
            <path d="M20,138 Q30,124 36,138 Q28,148 20,138 Z" fill="#B9F6CA" />
            <path d="M84,124 Q94,112 98,126 Q90,136 84,124 Z" fill="#69F0AE" />
            <circle cx="32" cy="92" r="2.8" fill="#E8F5E9" />
          </g>
          <g style={{ animation: `${riseSlow} 2.35s 0.75s linear infinite` }}>
            <path d="M30,82 Q40,70 44,84 Q36,94 30,82 Z" fill="#CCFF90" />
            <path d="M80,72 Q90,62 94,74 Q84,84 80,72 Z" fill="#69F0AE" />
          </g>
        </Box>
      )}

      {/* APOLLO — Preserved 12-Ray Solar Halo Behind Head + Rising Golden Solar Mantle */}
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
            <radialGradient id={`${uid}-apollo-glow`} cx="50%" cy="40%" r="58%">
              <stop offset="0%" stopColor="#FFFDE7" stopOpacity="0.82" />
              <stop offset="50%" stopColor="#FFD54F" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#FB8C00" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`${uid}-apollo-beam`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFF9C4" stopOpacity="0.62" />
              <stop offset="100%" stopColor="#FFD54F" stopOpacity="0.08" />
            </linearGradient>
            <linearGradient id={`${uid}-apollo-ki`} x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#FFA000" stopOpacity="0.88" />
              <stop offset="60%" stopColor="#FFD54F" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#FFFDE7" stopOpacity="0.65" />
            </linearGradient>
          </defs>
          <polygon points="30,0 90,0 110,180 10,180" fill={`url(#${uid}-apollo-beam)`} />
          <g style={{
            transformOrigin: '60px 176px',
            animation: `${kiBreath} 1.3s ease-in-out infinite`,
          }}>
            <path d={OUTER_KI_PATH} fill={`url(#${uid}-apollo-ki)`} opacity="0.62" />
            <path d={INNER_KI_PATH} fill="#FFFDE7" opacity="0.44" />
          </g>
          <circle cx="60" cy="76" r="54" fill={`url(#${uid}-apollo-glow)`} />
          {/* Preserved approved 12-ray 360° rotating solar halo */}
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
                strokeWidth={deg % 60 === 0 ? 3.2 : 1.8}
                strokeLinecap="round"
                opacity="0.82"
                transform={`rotate(${deg} 60 76)`}
              />
            ))}
            <circle
              cx="60"
              cy="76"
              r="38"
              fill="none"
              stroke="#FFF59D"
              strokeWidth="2.4"
              strokeDasharray="6 5"
            />
          </g>
          <ellipse
            cx="60"
            cy="176"
            rx="48"
            ry="12.5"
            fill="rgba(255, 213, 79, 0.34)"
            stroke="#FFD54F"
            strokeWidth="2.6"
          />
          <g style={{ animation: `${riseSlow} 1.95s linear infinite` }}>
            <circle cx="24" cy="138" r="2.8" fill="#FFFDE7" />
            <circle cx="96" cy="126" r="3" fill="#FFD54F" />
            <circle cx="40" cy="108" r="2.2" fill="#FFFFFF" />
          </g>
        </Box>
      )}

      {/* HADES — Ground Death Star / Pentagram + Rising Violet-Black Spectral Flame Mantle */}
      {aura === 'hades' && (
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
            <radialGradient id={`${uid}-hades-glow`} cx="50%" cy="64%" r="60%">
              <stop offset="0%" stopColor="#CE93D8" stopOpacity="0.68" />
              <stop offset="48%" stopColor="#4A148C" stopOpacity="0.66" />
              <stop offset="100%" stopColor="#0E0018" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`${uid}-hades-ki`} x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#12001D" stopOpacity="0.96" />
              <stop offset="45%" stopColor="#6A1B9A" stopOpacity="0.9" />
              <stop offset="82%" stopColor="#AB47BC" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#EA80FC" stopOpacity="0.64" />
            </linearGradient>
          </defs>
          <ellipse cx="60" cy="118" rx="60" ry="82" fill={`url(#${uid}-hades-glow)`} />
          {/* Dark violet/black spectral flame mantle */}
          <g style={{
            transformOrigin: '60px 178px',
            animation: `${kiBreath} 1.25s ease-in-out infinite`,
          }}>
            <path d={OUTER_KI_PATH} fill={`url(#${uid}-hades-ki)`} stroke="#E1BEE7" strokeWidth="1.4" opacity="0.94" />
            <path d={MID_KI_PATH} fill="#38006B" opacity="0.82" />
            <path d={INNER_KI_PATH} fill="#CE93D8" opacity="0.54" />
          </g>
          {/* Preserved & enhanced Death Star / Pentagram on the ground */}
          <ellipse
            cx="60"
            cy="176"
            rx="49"
            ry="13.5"
            fill="rgba(18, 0, 29, 0.88)"
            stroke="#EA80FC"
            strokeWidth="2.8"
          />
          <polyline
            points={HADES_PENTAGRAM_POINTS}
            fill="none"
            stroke="#E1BEE7"
            strokeWidth="1.9"
            strokeLinejoin="round"
            opacity="0.95"
          />
          <g style={{ animation: `${riseSlow} 1.75s linear infinite` }}>
            <circle cx="24" cy="128" r="3.2" fill="#EA80FC" />
            <circle cx="96" cy="116" r="3" fill="#AB47BC" />
            <circle cx="36" cy="84" r="2.6" fill="#F3E5F5" />
          </g>
          <g style={{ animation: `${riseSlow} 2.1s 0.7s linear infinite` }}>
            <circle cx="84" cy="96" r="2.6" fill="#EA80FC" />
            <circle cx="30" cy="150" r="2.4" fill="#CE93D8" />
          </g>
        </Box>
      )}

      {/* ATHENA — Gold-Turquoise Protective Ki Mantle + Crisp Hexagonal Aegis Barrier */}
      {aura === 'athena' && (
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
            <radialGradient id={`${uid}-athena-glow`} cx="50%" cy="54%" r="58%">
              <stop offset="0%" stopColor="#80DEEA" stopOpacity="0.62" />
              <stop offset="56%" stopColor="#FFD54F" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#006064" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`${uid}-athena-ki`} x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#00838F" stopOpacity="0.86" />
              <stop offset="55%" stopColor="#26C6DA" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#FFD54F" stopOpacity="0.66" />
            </linearGradient>
          </defs>
          <ellipse cx="60" cy="108" rx="56" ry="82" fill={`url(#${uid}-athena-glow)`} />
          <g style={{
            transformOrigin: '60px 176px',
            animation: `${kiBreath} 1.4s ease-in-out infinite`,
          }}>
            <path d={OUTER_KI_PATH} fill={`url(#${uid}-athena-ki)`} stroke="#FFD54F" strokeWidth="1.5" opacity="0.74" />
            <path d={INNER_KI_PATH} fill="#E0F7FA" opacity="0.38" />
          </g>
          <ellipse
            cx="60"
            cy="176"
            rx="48"
            ry="12.5"
            fill="rgba(38, 198, 218, 0.32)"
            stroke="#FFD54F"
            strokeWidth="2.8"
          />
          <g style={{
            transformOrigin: '60px 104px',
            animation: `${spinSlow} 14s linear infinite`,
          }}>
            <polygon
              points="60,30 109,58 109,144 60,172 11,144 11,58"
              fill="rgba(38, 198, 218, 0.16)"
              stroke="#26C6DA"
              strokeWidth="3"
              strokeDasharray="12 5"
            />
          </g>
          <g style={{
            transformOrigin: '60px 104px',
            animation: `${spinReverse} 11s linear infinite`,
          }}>
            <polygon
              points="60,46 96,68 96,138 60,160 24,138 24,68"
              fill="none"
              stroke="#FFD54F"
              strokeWidth="2.3"
              opacity="0.95"
            />
          </g>
          <g style={{ animation: `${pulseSoft} 2s ease-in-out infinite` }}>
            <circle cx="60" cy="30" r="3.6" fill="#FFD54F" />
            <circle cx="11" cy="102" r="3.2" fill="#4DD0E1" />
            <circle cx="109" cy="102" r="3.2" fill="#4DD0E1" />
          </g>
        </Box>
      )}

      {/* POSEIDON — Surging Cyan Water-Vortex Ki Mantle + Bright Sea Foam + Base Waves */}
      {aura === 'poseidon' && (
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
            <radialGradient id={`${uid}-poseidon-glow`} cx="50%" cy="60%" r="58%">
              <stop offset="0%" stopColor="#E0F7FA" stopOpacity="0.68" />
              <stop offset="48%" stopColor="#00E5FF" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#01579B" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`${uid}-poseidon-ki`} x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#01579B" stopOpacity="0.92" />
              <stop offset="50%" stopColor="#00B0FF" stopOpacity="0.86" />
              <stop offset="100%" stopColor="#E0F7FA" stopOpacity="0.72" />
            </linearGradient>
          </defs>
          <ellipse cx="60" cy="120" rx="58" ry="82" fill={`url(#${uid}-poseidon-glow)`} />
          <g style={{
            transformOrigin: '60px 176px',
            animation: `${kiBreath} 1.2s ease-in-out infinite`,
          }}>
            <path d={OUTER_KI_PATH} fill={`url(#${uid}-poseidon-ki)`} stroke="#E0F7FA" strokeWidth="1.6" opacity="0.88" />
            <path d={MID_KI_PATH} fill="#00E5FF" opacity="0.64" />
            <path d={INNER_KI_PATH} fill="#E0F7FA" opacity="0.45" />
          </g>
          <g style={{
            transformOrigin: '60px 176px',
            animation: `${waveSway} 1.55s ease-in-out infinite`,
          }}>
            <ellipse
              cx="60"
              cy="176"
              rx="51"
              ry="13.5"
              fill="rgba(0, 229, 255, 0.36)"
              stroke="#00E5FF"
              strokeWidth="3.2"
            />
            <ellipse
              cx="60"
              cy="152"
              rx="42"
              ry="9.5"
              fill="none"
              stroke="#E0F7FA"
              strokeWidth="2.2"
              strokeDasharray="14 6"
            />
            <path d="M8,168 Q22,126 42,158 Q24,160 12,176 Z" fill="#80DEEA" opacity="0.92" />
            <path d="M112,168 Q98,126 78,158 Q96,160 108,176 Z" fill="#80DEEA" opacity="0.92" />
            <path
              d="M16,162 Q4,116 34,90 Q14,70 36,34"
              fill="none"
              stroke="#E0F7FA"
              strokeWidth="3.6"
              strokeLinecap="round"
              strokeDasharray="14 6"
              opacity="0.92"
            />
            <path
              d="M104,162 Q116,116 86,90 Q106,70 84,34"
              fill="none"
              stroke="#00E5FF"
              strokeWidth="3.6"
              strokeLinecap="round"
              strokeDasharray="14 6"
              opacity="0.92"
            />
          </g>
          <g style={{ animation: `${riseSlow} 1.65s linear infinite` }}>
            <circle cx="22" cy="130" r="3.2" fill="#FFFFFF" />
            <circle cx="98" cy="118" r="3.4" fill="#80DEEA" />
            <circle cx="34" cy="78" r="2.6" fill="#E0F7FA" />
          </g>
        </Box>
      )}
    </Box>
  );
};
