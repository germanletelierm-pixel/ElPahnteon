import type { GodName } from '@labrute/prisma';
import { Box } from '@mui/material';
import { keyframes } from '@mui/system';
import React, { useId } from 'react';

const pulseSoft = keyframes`
  0%, 100% { opacity: 0.68; transform: scale(0.98); }
  50% { opacity: 1; transform: scale(1.03); }
`;

const flickerFast = keyframes`
  0%, 100% { opacity: 0.4; }
  20% { opacity: 1; }
  45% { opacity: 0.55; }
  70% { opacity: 0.95; }
  85% { opacity: 0.3; }
`;

const riseSlow = keyframes`
  0% { transform: translateY(10px); opacity: 0; }
  35% { opacity: 0.95; }
  100% { transform: translateY(-28px); opacity: 0; }
`;

const spinSlow = keyframes`
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
`;

const waveSway = keyframes`
  0%, 100% { transform: translateX(-3px) scaleY(0.96); opacity: 0.72; }
  50% { transform: translateX(3px) scaleY(1.05); opacity: 1; }
`;

const flameBreath = keyframes`
  0%, 100% { transform: scaleY(0.94) translateY(2px); opacity: 0.78; }
  50% { transform: scaleY(1.08) translateY(-2px); opacity: 1; }
`;

type CellAuraPreviewProps = {
  aura?: GodName | null;
  shiningArmor?: boolean;
};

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
      {/* Level 1000 Shining Divine Armor golden halo */}
      {shiningArmor && (
        <Box
          sx={{
            position: 'absolute',
            inset: 4,
            borderRadius: '8px',
            border: '1.5px solid rgba(255, 215, 0, 0.55)',
            boxShadow: 'inset 0 0 18px rgba(255, 215, 0, 0.35)',
            animation: `${pulseSoft} 2.6s ease-in-out infinite`,
          }}
        />
      )}

      {aura === 'zeus' && (
        <Box
          component="svg"
          viewBox="0 0 120 140"
          sx={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
          }}
        >
          <defs>
            <radialGradient id={`${uid}-zeus-glow`} cx="50%" cy="55%" r="50%">
              <stop offset="0%" stopColor="#4FC3F7" stopOpacity="0.48" />
              <stop offset="60%" stopColor="#0288D1" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#0288D1" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="60" cy="76" rx="48" ry="52" fill={`url(#${uid}-zeus-glow)`} />
          <g style={{
            transformOrigin: '60px 118px',
            animation: `${pulseSoft} 2s ease-in-out infinite`,
          }}>
            <ellipse
              cx="60"
              cy="118"
              rx="40"
              ry="10"
              fill="none"
              stroke="#4FC3F7"
              strokeWidth="2"
              strokeDasharray="6 4"
            />
            <ellipse
              cx="60"
              cy="118"
              rx="30"
              ry="7"
              fill="none"
              stroke="#FFF59D"
              strokeWidth="1.2"
              opacity="0.85"
            />
          </g>
          <g style={{ animation: `${flickerFast} 1.3s steps(3, end) infinite` }}>
            <polyline
              points="26,22 36,44 28,50 40,74 30,84 44,110"
              fill="none"
              stroke="#4FC3F7"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.5"
            />
            <polyline
              points="26,22 36,44 28,50 40,74 30,84 44,110"
              fill="none"
              stroke="#E1F5FE"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
          <g style={{ animation: `${flickerFast} 1.7s 0.4s steps(3, end) infinite` }}>
            <polyline
              points="96,28 84,52 93,58 79,82 89,94 76,112"
              fill="none"
              stroke="#4FC3F7"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.5"
            />
            <polyline
              points="96,28 84,52 93,58 79,82 89,94 76,112"
              fill="none"
              stroke="#FFF9C4"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
          <circle cx="34" cy="36" r="2" fill="#FFF9C4" />
          <circle cx="88" cy="40" r="2" fill="#E1F5FE" />
          <circle cx="94" cy="86" r="1.8" fill="#FFF9C4" />
        </Box>
      )}

      {aura === 'ares' && (
        <Box
          component="svg"
          viewBox="0 0 120 140"
          sx={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
          }}
        >
          <defs>
            <radialGradient id={`${uid}-ares-glow`} cx="50%" cy="74%" r="54%">
              <stop offset="0%" stopColor="#FF6D00" stopOpacity="0.58" />
              <stop offset="52%" stopColor="#D32F2F" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#B71C1C" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="60" cy="100" rx="52" ry="44" fill={`url(#${uid}-ares-glow)`} />
          <ellipse
            cx="60"
            cy="118"
            rx="42"
            ry="10"
            fill="rgba(211,47,47,0.22)"
            stroke="#FF5722"
            strokeWidth="2"
          />
          <g style={{
            transformOrigin: '60px 118px',
            animation: `${flameBreath} 1.4s ease-in-out infinite`,
          }}>
            <path
              d="M22,118 Q18,92 32,80 Q28,96 38,108 Q40,86 48,74 Q48,96 54,114 Z"
              fill="#E53935"
              opacity="0.72"
            />
            <path
              d="M98,118 Q102,90 86,78 Q92,94 82,106 Q78,84 72,72 Q72,96 66,114 Z"
              fill="#E53935"
              opacity="0.72"
            />
            <path
              d="M28,118 Q26,98 36,90 Q35,104 42,114 Z"
              fill="#FF9800"
              opacity="0.82"
            />
            <path
              d="M92,118 Q94,98 84,88 Q85,104 78,114 Z"
              fill="#FF9800"
              opacity="0.82"
            />
          </g>
          <g style={{ animation: `${riseSlow} 1.9s linear infinite` }}>
            <circle cx="30" cy="96" r="2.2" fill="#FFCA28" />
            <circle cx="88" cy="90" r="2.4" fill="#FF7043" />
          </g>
          <g style={{ animation: `${riseSlow} 2.3s 0.8s linear infinite` }}>
            <circle cx="42" cy="84" r="1.8" fill="#FF5722" />
            <circle cx="76" cy="100" r="2" fill="#FFD54F" />
          </g>
        </Box>
      )}

      {aura === 'gaia' && (
        <Box
          component="svg"
          viewBox="0 0 120 140"
          sx={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
          }}
        >
          <defs>
            <radialGradient id={`${uid}-gaia-glow`} cx="50%" cy="66%" r="52%">
              <stop offset="0%" stopColor="#66BB6A" stopOpacity="0.45" />
              <stop offset="65%" stopColor="#2E7D32" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#1B5E20" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="60" cy="92" rx="50" ry="48" fill={`url(#${uid}-gaia-glow)`} />
          <ellipse
            cx="60"
            cy="118"
            rx="42"
            ry="10"
            fill="rgba(46,125,50,0.22)"
            stroke="#66BB6A"
            strokeWidth="2"
          />
          <path
            d="M22,120 Q34,110 46,118 M98,120 Q86,110 74,118"
            fill="none"
            stroke="#8D6E63"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M28,116 Q16,90 42,74 Q64,60 88,78 Q104,92 92,114"
            fill="none"
            stroke="#81C784"
            strokeWidth="2.2"
            strokeDasharray="8 5"
            opacity="0.82"
          />
          <g style={{ animation: `${riseSlow} 2.6s linear infinite` }}>
            <path d="M26,98 Q32,92 34,98 Q30,104 26,98 Z" fill="#A5D6A7" />
            <path d="M84,94 Q90,88 94,94 Q88,100 84,94 Z" fill="#66BB6A" />
          </g>
          <g style={{ animation: `${riseSlow} 3.1s 1.1s linear infinite` }}>
            <path d="M40,80 Q46,74 48,80 Q44,86 40,80 Z" fill="#C8E6C9" />
            <circle cx="76" cy="84" r="2.2" fill="#A5D6A7" />
          </g>
        </Box>
      )}

      {aura === 'apollo' && (
        <Box
          component="svg"
          viewBox="0 0 120 140"
          sx={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
          }}
        >
          <defs>
            <radialGradient id={`${uid}-apollo-glow`} cx="50%" cy="46%" r="54%">
              <stop offset="0%" stopColor="#FFF59D" stopOpacity="0.6" />
              <stop offset="52%" stopColor="#FFA726" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#FB8C00" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`${uid}-apollo-beam`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFF9C4" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#FFD54F" stopOpacity="0.06" />
            </linearGradient>
          </defs>
          <polygon points="36,0 84,0 100,122 20,122" fill={`url(#${uid}-apollo-beam)`} />
          <g style={{
            transformOrigin: '60px 64px',
            animation: `${pulseSoft} 2.4s ease-in-out infinite`,
          }}>
            <circle cx="60" cy="64" r="44" fill={`url(#${uid}-apollo-glow)`} />
            <circle
              cx="60"
              cy="64"
              r="36"
              fill="none"
              stroke="#FFD54F"
              strokeWidth="1.5"
              strokeDasharray="4 6"
              opacity="0.85"
            />
          </g>
          <ellipse
            cx="60"
            cy="118"
            rx="40"
            ry="9.5"
            fill="rgba(255,213,79,0.22)"
            stroke="#FFD54F"
            strokeWidth="2"
          />
          <g style={{ animation: `${riseSlow} 2.4s linear infinite` }}>
            <circle cx="34" cy="96" r="2" fill="#FFFDE7" />
            <circle cx="86" cy="88" r="2.2" fill="#FFD54F" />
          </g>
        </Box>
      )}

      {aura === 'hades' && (
        <Box
          component="svg"
          viewBox="0 0 120 140"
          sx={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
          }}
        >
          <defs>
            <radialGradient id={`${uid}-hades-glow`} cx="50%" cy="74%" r="54%">
              <stop offset="0%" stopColor="#AB47BC" stopOpacity="0.55" />
              <stop offset="56%" stopColor="#4A148C" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#12001D" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="60" cy="98" rx="50" ry="44" fill={`url(#${uid}-hades-glow)`} />
          <ellipse
            cx="60"
            cy="118"
            rx="42"
            ry="10"
            fill="rgba(25,0,38,0.6)"
            stroke="#BA68C8"
            strokeWidth="2"
          />
          <path
            d="M30,118 L42,114 L50,121 M90,118 L78,113 L68,121"
            fill="none"
            stroke="#CE93D8"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <g style={{
            transformOrigin: '60px 118px',
            animation: `${flameBreath} 1.8s ease-in-out infinite`,
          }}>
            <path
              d="M22,118 Q18,90 36,78 Q30,98 40,108 Q42,88 50,78 Q48,98 54,116 Z"
              fill="#7B1FA2"
              opacity="0.72"
            />
            <path
              d="M98,118 Q102,90 84,78 Q90,98 80,108 Q78,88 70,78 Q72,98 66,116 Z"
              fill="#7B1FA2"
              opacity="0.72"
            />
            <path
              d="M29,116 Q28,100 37,92 Q36,104 42,114 Z"
              fill="#CE93D8"
              opacity="0.75"
            />
            <path
              d="M91,116 Q92,100 83,92 Q84,104 78,114 Z"
              fill="#CE93D8"
              opacity="0.75"
            />
          </g>
          <g style={{ animation: `${riseSlow} 2.4s linear infinite` }}>
            <circle cx="32" cy="88" r="2.2" fill="#E1BEE7" />
            <circle cx="88" cy="94" r="2" fill="#AB47BC" />
          </g>
        </Box>
      )}

      {aura === 'athena' && (
        <Box
          component="svg"
          viewBox="0 0 120 140"
          sx={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
          }}
        >
          <defs>
            <radialGradient id={`${uid}-athena-glow`} cx="50%" cy="56%" r="52%">
              <stop offset="0%" stopColor="#26C6DA" stopOpacity="0.34" />
              <stop offset="65%" stopColor="#FFD54F" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#00838F" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="60" cy="74" rx="48" ry="50" fill={`url(#${uid}-athena-glow)`} />
          <ellipse
            cx="60"
            cy="118"
            rx="40"
            ry="9.5"
            fill="rgba(38,198,218,0.16)"
            stroke="#FFD54F"
            strokeWidth="2"
          />
          <g style={{
            transformOrigin: '60px 70px',
            animation: `${spinSlow} 14s linear infinite`,
          }}>
            <polygon
              points="60,22 98,44 98,88 60,110 22,88 22,44"
              fill="rgba(38,198,218,0.10)"
              stroke="#26C6DA"
              strokeWidth="2"
              strokeDasharray="10 4"
            />
          </g>
          <g style={{
            transformOrigin: '60px 70px',
            animation: `${pulseSoft} 2.4s ease-in-out infinite`,
          }}>
            <polygon
              points="60,30 90,48 90,84 60,102 30,84 30,48"
              fill="none"
              stroke="#FFD54F"
              strokeWidth="1.5"
              opacity="0.82"
            />
          </g>
        </Box>
      )}

      {aura === 'poseidon' && (
        <Box
          component="svg"
          viewBox="0 0 120 140"
          sx={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
          }}
        >
          <defs>
            <radialGradient id={`${uid}-poseidon-glow`} cx="50%" cy="68%" r="54%">
              <stop offset="0%" stopColor="#00E5FF" stopOpacity="0.45" />
              <stop offset="60%" stopColor="#0288D1" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#01579B" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="60" cy="92" rx="50" ry="46" fill={`url(#${uid}-poseidon-glow)`} />
          <g style={{
            transformOrigin: '60px 118px',
            animation: `${waveSway} 2s ease-in-out infinite`,
          }}>
            <ellipse
              cx="60"
              cy="118"
              rx="43"
              ry="10.5"
              fill="rgba(0,229,255,0.22)"
              stroke="#00E5FF"
              strokeWidth="2"
            />
            <path
              d="M18,112 Q30,96 42,108 Q26,108 18,118 Z"
              fill="#4DD0E1"
              opacity="0.72"
            />
            <path
              d="M102,112 Q90,96 78,108 Q94,108 102,118 Z"
              fill="#4DD0E1"
              opacity="0.72"
            />
            <ellipse
              cx="60"
              cy="108"
              rx="34"
              ry="7"
              fill="none"
              stroke="#E0F7FA"
              strokeWidth="1.4"
              strokeDasharray="10 6"
            />
          </g>
          <g style={{ animation: `${riseSlow} 2.2s linear infinite` }}>
            <circle cx="28" cy="94" r="2.2" fill="#E0F7FA" />
            <circle cx="92" cy="88" r="2.4" fill="#80DEEA" />
          </g>
        </Box>
      )}
    </Box>
  );
};
