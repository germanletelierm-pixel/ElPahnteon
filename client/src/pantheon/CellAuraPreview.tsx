import type { GodName } from '@labrute/prisma';
import { Box } from '@mui/material';
import { keyframes } from '@mui/system';
import React, { useId } from 'react';

const pulseSoft = keyframes`
  0%, 100% { opacity: 0.72; transform: scale(0.97); }
  50% { opacity: 1; transform: scale(1.04); }
`;

const flickerFast = keyframes`
  0%, 100% { opacity: 0.45; }
  18% { opacity: 1; }
  42% { opacity: 0.55; }
  66% { opacity: 1; }
  84% { opacity: 0.3; }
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

const spinReverse = keyframes`
  from { transform: rotate(360deg); }
  to { transform: rotate(0deg); }
`;

const waveSway = keyframes`
  0%, 100% { transform: translateX(-4px) scaleY(0.96); opacity: 0.78; }
  50% { transform: translateX(4px) scaleY(1.06); opacity: 1; }
`;

const flameBreath = keyframes`
  0%, 100% { transform: scaleY(0.92) translateY(3px); opacity: 0.82; }
  50% { transform: scaleY(1.1) translateY(-4px); opacity: 1; }
`;

type CellAuraPreviewProps = {
  aura?: GodName | null;
  shiningArmor?: boolean;
};

const APOLLO_RAY_ANGLES = Array.from({ length: 12 }, (_, idx) => idx * 30);

/**
 * Full-body (viewBox 120×200) animated 2D Aura overlays for all 7 Gods.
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
            border: '2px solid rgba(255, 215, 0, 0.65)',
            boxShadow: 'inset 0 0 22px rgba(255, 215, 0, 0.42)',
            animation: `${pulseSoft} 2.6s ease-in-out infinite`,
          }}
        />
      )}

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
            <radialGradient id={`${uid}-zeus-glow`} cx="50%" cy="54%" r="54%">
              <stop offset="0%" stopColor="#4FC3F7" stopOpacity="0.62" />
              <stop offset="55%" stopColor="#0288D1" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#0288D1" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="60" cy="112" rx="56" ry="82" fill={`url(#${uid}-zeus-glow)`} />
          <g style={{
            transformOrigin: '60px 176px',
            animation: `${pulseSoft} 1.9s ease-in-out infinite`,
          }}>
            <ellipse
              cx="60"
              cy="176"
              rx="48"
              ry="13"
              fill="rgba(41, 182, 246, 0.24)"
              stroke="#4FC3F7"
              strokeWidth="2.8"
              strokeDasharray="8 4"
            />
            <ellipse
              cx="60"
              cy="176"
              rx="35"
              ry="9"
              fill="none"
              stroke="#FFF59D"
              strokeWidth="1.6"
            />
          </g>
          {/* 6 thick multi-layer storm bolts around body flanks */}
          <g style={{ animation: `${flickerFast} 1.2s steps(3, end) infinite` }}>
            <polyline
              points="18,16 32,46 21,54 36,88 24,104 38,140 28,172"
              fill="none"
              stroke="#29B6F6"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.58"
            />
            <polyline
              points="18,16 32,46 21,54 36,88 24,104 38,140 28,172"
              fill="none"
              stroke="#FFF9C4"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <polyline
              points="44,10 38,34 48,44 36,68"
              fill="none"
              stroke="#4FC3F7"
              strokeWidth="3.2"
              opacity="0.6"
            />
            <polyline
              points="44,10 38,34 48,44 36,68"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1.3"
            />
          </g>
          <g style={{ animation: `${flickerFast} 1.5s 0.35s steps(3, end) infinite` }}>
            <polyline
              points="102,18 86,50 98,62 82,96 95,112 80,148 92,174"
              fill="none"
              stroke="#29B6F6"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.58"
            />
            <polyline
              points="102,18 86,50 98,62 82,96 95,112 80,148 92,174"
              fill="none"
              stroke="#FFF9C4"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <polyline
              points="76,12 84,36 74,48 86,74"
              fill="none"
              stroke="#4FC3F7"
              strokeWidth="3.2"
              opacity="0.6"
            />
            <polyline
              points="76,12 84,36 74,48 86,74"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1.3"
            />
          </g>
          <g style={{ animation: `${flickerFast} 1.9s 0.7s steps(3, end) infinite` }}>
            <polyline points="12,118 26,132 16,144 32,166" fill="none" stroke="#81D4FA" strokeWidth="2.4" />
            <polyline points="108,116 94,132 104,146 88,168" fill="none" stroke="#81D4FA" strokeWidth="2.4" />
          </g>
          <g style={{ animation: `${riseSlow} 2s linear infinite` }}>
            <circle cx="24" cy="112" r="2.8" fill="#FFF9C4" />
            <circle cx="96" cy="96" r="2.6" fill="#E1F5FE" />
            <circle cx="38" cy="48" r="2.2" fill="#FFFFFF" />
          </g>
        </Box>
      )}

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
            <radialGradient id={`${uid}-ares-glow`} cx="50%" cy="68%" r="58%">
              <stop offset="0%" stopColor="#FF6D00" stopOpacity="0.72" />
              <stop offset="50%" stopColor="#D32F2F" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#B71C1C" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="60" cy="134" rx="58" ry="68" fill={`url(#${uid}-ares-glow)`} />
          <ellipse
            cx="60"
            cy="176"
            rx="48"
            ry="13"
            fill="rgba(211, 47, 47, 0.34)"
            stroke="#FF5722"
            strokeWidth="2.8"
          />
          <g style={{
            transformOrigin: '60px 178px',
            animation: `${flameBreath} 1.25s ease-in-out infinite`,
          }}>
            <path
              d="M12,178 Q6,120 28,84 Q20,122 36,136 Q34,76 48,46 Q46,108 56,168 Z"
              fill="#C62828"
              opacity="0.82"
            />
            <path
              d="M108,178 Q114,118 92,80 Q100,122 84,136 Q86,74 72,44 Q74,108 64,168 Z"
              fill="#C62828"
              opacity="0.82"
            />
            <path
              d="M19,176 Q16,134 32,108 Q28,136 40,148 Q42,106 50,82 Q50,132 54,174 Z"
              fill="#FF6D00"
              opacity="0.88"
            />
            <path
              d="M101,176 Q104,132 88,106 Q92,134 80,148 Q78,104 70,80 Q70,132 66,174 Z"
              fill="#FF6D00"
              opacity="0.88"
            />
            <path
              d="M26,176 Q26,146 38,128 Q38,154 46,172 Z"
              fill="#FFD54F"
              opacity="0.85"
            />
            <path
              d="M94,176 Q94,146 82,128 Q82,154 74,172 Z"
              fill="#FFD54F"
              opacity="0.85"
            />
          </g>
          <g style={{ animation: `${riseSlow} 1.7s linear infinite` }}>
            <circle cx="24" cy="126" r="3" fill="#FFCA28" />
            <circle cx="94" cy="118" r="3.2" fill="#FF7043" />
            <circle cx="38" cy="82" r="2.2" fill="#FFD54F" />
          </g>
          <g style={{ animation: `${riseSlow} 2.2s 0.75s linear infinite` }}>
            <circle cx="82" cy="86" r="2.5" fill="#FFAB40" />
            <circle cx="30" cy="148" r="2.2" fill="#FF5722" />
            <circle cx="96" cy="152" r="2.6" fill="#FFE082" />
          </g>
        </Box>
      )}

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
            <radialGradient id={`${uid}-gaia-glow`} cx="50%" cy="62%" r="56%">
              <stop offset="0%" stopColor="#66BB6A" stopOpacity="0.56" />
              <stop offset="60%" stopColor="#2E7D32" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#1B5E20" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="60" cy="124" rx="56" ry="74" fill={`url(#${uid}-gaia-glow)`} />
          <ellipse
            cx="60"
            cy="176"
            rx="48"
            ry="13"
            fill="rgba(46, 125, 50, 0.30)"
            stroke="#66BB6A"
            strokeWidth="2.6"
          />
          {/* Thorny ground roots */}
          <path
            d="M12,182 Q28,160 44,176 M108,182 Q92,160 76,176 M22,172 Q36,154 50,168 M98,172 Q84,154 70,168"
            fill="none"
            stroke="#A1887F"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          {/* Double ascending emerald vine spiral */}
          <path
            d="M20,174 C10,136 106,128 96,90 C86,56 18,52 30,22"
            fill="none"
            stroke="#81C784"
            strokeWidth="3"
            strokeDasharray="10 5"
            opacity="0.9"
          />
          <path
            d="M100,174 C110,136 14,128 24,90 C34,56 102,52 90,22"
            fill="none"
            stroke="#43A047"
            strokeWidth="2.4"
            strokeDasharray="8 6"
            opacity="0.82"
          />
          <g style={{ animation: `${riseSlow} 2.4s linear infinite` }}>
            <path d="M22,138 Q30,126 36,138 Q28,148 22,138 Z" fill="#A5D6A7" />
            <path d="M84,126 Q94,114 98,128 Q90,136 84,126 Z" fill="#66BB6A" />
            <circle cx="32" cy="96" r="2.8" fill="#E8F5E9" />
          </g>
          <g style={{ animation: `${riseSlow} 2.9s 0.9s linear infinite` }}>
            <path d="M32,86 Q40,76 44,88 Q36,96 32,86 Z" fill="#C8E6C9" />
            <path d="M80,76 Q90,66 92,78 Q84,86 80,76 Z" fill="#81C784" />
            <circle cx="84" cy="112" r="2.6" fill="#C8E6C9" />
          </g>
        </Box>
      )}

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
            <radialGradient id={`${uid}-hades-glow`} cx="50%" cy="68%" r="58%">
              <stop offset="0%" stopColor="#AB47BC" stopOpacity="0.68" />
              <stop offset="52%" stopColor="#4A148C" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#12001D" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="60" cy="134" rx="58" ry="70" fill={`url(#${uid}-hades-glow)`} />
          <ellipse
            cx="60"
            cy="176"
            rx="48"
            ry="13"
            fill="rgba(25, 0, 38, 0.72)"
            stroke="#BA68C8"
            strokeWidth="2.6"
          />
          {/* Cracked underworld runes */}
          <path
            d="M18,178 L36,169 L48,182 M102,178 L84,169 L72,182 M42,174 L58,186"
            fill="none"
            stroke="#E1BEE7"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Dense multi-layered violet/magenta hellfire */}
          <g style={{
            transformOrigin: '60px 178px',
            animation: `${flameBreath} 1.65s ease-in-out infinite`,
          }}>
            <path
              d="M12,178 Q4,122 30,88 Q22,126 38,142 Q36,80 50,52 Q48,112 56,170 Z"
              fill="#6A1B9A"
              opacity="0.82"
            />
            <path
              d="M108,178 Q116,120 90,86 Q98,124 82,142 Q84,78 70,50 Q72,110 64,170 Z"
              fill="#6A1B9A"
              opacity="0.82"
            />
            <path
              d="M22,176 Q18,136 34,112 Q32,142 42,158 Z"
              fill="#CE93D8"
              opacity="0.82"
            />
            <path
              d="M98,176 Q102,136 86,112 Q88,142 78,158 Z"
              fill="#CE93D8"
              opacity="0.82"
            />
          </g>
          <g style={{ animation: `${riseSlow} 2.2s linear infinite` }}>
            <circle cx="28" cy="128" r="3.2" fill="#E1BEE7" />
            <circle cx="92" cy="116" r="2.8" fill="#AB47BC" />
            <circle cx="36" cy="86" r="2.4" fill="#F3E5F5" />
          </g>
        </Box>
      )}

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
            <radialGradient id={`${uid}-athena-glow`} cx="50%" cy="54%" r="54%">
              <stop offset="0%" stopColor="#26C6DA" stopOpacity="0.45" />
              <stop offset="60%" stopColor="#FFD54F" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#00838F" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="60" cy="108" rx="54" ry="76" fill={`url(#${uid}-athena-glow)`} />
          <ellipse
            cx="60"
            cy="176"
            rx="46"
            ry="12"
            fill="rgba(38, 198, 218, 0.24)"
            stroke="#FFD54F"
            strokeWidth="2.6"
          />
          {/* Outer rotating geometric hexagonal dome */}
          <g style={{
            transformOrigin: '60px 104px',
            animation: `${spinSlow} 14s linear infinite`,
          }}>
            <polygon
              points="60,36 106,62 106,142 60,168 14,142 14,62"
              fill="rgba(38, 198, 218, 0.14)"
              stroke="#26C6DA"
              strokeWidth="2.6"
              strokeDasharray="12 5"
            />
          </g>
          {/* Inner counter-rotating golden Aegis frame */}
          <g style={{
            transformOrigin: '60px 104px',
            animation: `${spinReverse} 11s linear infinite`,
          }}>
            <polygon
              points="60,50 94,70 94,136 60,156 26,136 26,70"
              fill="none"
              stroke="#FFD54F"
              strokeWidth="2"
              opacity="0.9"
            />
          </g>
          <g style={{ animation: `${pulseSoft} 2.4s ease-in-out infinite` }}>
            <circle cx="60" cy="36" r="3.5" fill="#FFD54F" />
            <circle cx="14" cy="104" r="3" fill="#4DD0E1" />
            <circle cx="106" cy="104" r="3" fill="#4DD0E1" />
          </g>
        </Box>
      )}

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
            <radialGradient id={`${uid}-poseidon-glow`} cx="50%" cy="62%" r="56%">
              <stop offset="0%" stopColor="#00E5FF" stopOpacity="0.58" />
              <stop offset="56%" stopColor="#0288D1" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#01579B" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="60" cy="126" rx="56" ry="74" fill={`url(#${uid}-poseidon-glow)`} />
          <g style={{
            transformOrigin: '60px 176px',
            animation: `${waveSway} 1.9s ease-in-out infinite`,
          }}>
            <ellipse
              cx="60"
              cy="176"
              rx="49"
              ry="13"
              fill="rgba(0, 229, 255, 0.30)"
              stroke="#00E5FF"
              strokeWidth="2.8"
            />
            <path
              d="M10,168 Q24,132 42,158 Q24,160 12,176 Z"
              fill="#4DD0E1"
              opacity="0.82"
            />
            <path
              d="M110,168 Q96,132 78,158 Q96,160 108,176 Z"
              fill="#4DD0E1"
              opacity="0.82"
            />
            {/* Twin swirling ocean currents rising along flanks */}
            <path
              d="M18,162 Q6,118 34,94 Q16,74 36,42"
              fill="none"
              stroke="#00E5FF"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeDasharray="14 6"
              opacity="0.85"
            />
            <path
              d="M102,162 Q114,118 86,94 Q104,74 84,42"
              fill="none"
              stroke="#80DEEA"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeDasharray="14 6"
              opacity="0.85"
            />
            <ellipse
              cx="60"
              cy="154"
              rx="38"
              ry="8.5"
              fill="none"
              stroke="#E0F7FA"
              strokeWidth="1.8"
              strokeDasharray="12 6"
            />
          </g>
          <g style={{ animation: `${riseSlow} 2s linear infinite` }}>
            <circle cx="24" cy="130" r="3" fill="#E0F7FA" />
            <circle cx="96" cy="120" r="3.2" fill="#80DEEA" />
            <circle cx="34" cy="82" r="2.2" fill="#FFFFFF" />
          </g>
        </Box>
      )}
    </Box>
  );
};
