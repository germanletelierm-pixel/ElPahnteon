import { PantheonPanelSkinDefinition } from '@labrute/core';
import { Box } from '@mui/material';
import React from 'react';
import { Text } from '../components/Text';

type ArenaHeaderCorniceProps = {
  panelSkin: PantheonPanelSkinDefinition;
  title: string;
  unlimitedLabel: string;
  fightsLeftLabel: string | null;
  cooldownLabel: string | null;
};

const renderRivetSx = (isMarble: boolean) => ({
  position: 'absolute' as const,
  top: '50%',
  transform: 'translateY(-50%)',
  width: 12,
  height: 12,
  borderRadius: '50%',
  pointerEvents: 'none' as const,
  zIndex: 3,
  display: {
    xs: 'none',
    md: 'block',
  },
  background: isMarble
    ? 'radial-gradient(circle at 35% 30%, #FFF3B0 0%, #D4AF37 52%, #8C6A1A 100%)'
    : 'radial-gradient(circle at 35% 30%, #E6C280 0%, #9E6E3B 55%, #4A2C14 100%)',
  border: `1.5px solid ${isMarble ? '#6E5010' : '#2C180A'}`,
  boxShadow: '0 1px 2px rgba(0, 0, 0, 0.35), inset 0 1px 1px rgba(255, 255, 255, 0.5)',
});

const OlympusArenaRibbon = ({ title }: { title: string }) => (
  <Box
    component="svg"
    viewBox="0 0 264 68"
    role="img"
    aria-label={title}
    sx={{
      display: 'block',
      width: {
        xs: 224,
        md: 248,
      },
      height: {
        xs: 58,
        md: 64,
      },
      filter: 'drop-shadow(0 4px 6px rgba(10, 22, 46, 0.4))',
    }}
  >
    <defs>
      <linearGradient id="olympusRibbonBody" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#3283CF" />
        <stop offset="48%" stopColor="#1B5B9E" />
        <stop offset="100%" stopColor="#113B6E" />
      </linearGradient>
      <linearGradient id="olympusRibbonTail" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1D5D9F" />
        <stop offset="100%" stopColor="#0E2F57" />
      </linearGradient>
      <linearGradient id="olympusGoldTrim" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFF0A8" />
        <stop offset="50%" stopColor="#D4AF37" />
        <stop offset="100%" stopColor="#8C6A1A" />
      </linearGradient>
      <linearGradient id="olympusArenaText" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFF7C4" />
        <stop offset="52%" stopColor="#F0C449" />
        <stop offset="100%" stopColor="#B88416" />
      </linearGradient>
    </defs>

    {/* Left folded swallowtail */}
    <path
      d="M4 19 L52 19 L52 54 L4 54 L18 36.5 Z"
      fill="url(#olympusRibbonTail)"
      stroke="url(#olympusGoldTrim)"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    <path
      d="M36 54 L52 46 L52 54 Z"
      fill="#0A203D"
    />

    {/* Right folded swallowtail */}
    <path
      d="M260 19 L212 19 L212 54 L260 54 L246 36.5 Z"
      fill="url(#olympusRibbonTail)"
      stroke="url(#olympusGoldTrim)"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    <path
      d="M228 54 L212 46 L212 54 Z"
      fill="#0A203D"
    />

    {/* Center imperial arched banner */}
    <path
      d="M38 11 Q132 3 226 11 L226 51 Q132 45 38 51 Z"
      fill="url(#olympusRibbonBody)"
      stroke="url(#olympusGoldTrim)"
      strokeWidth="3.5"
      strokeLinejoin="round"
    />
    <path
      d="M44 16 Q132 9 220 16 L220 45 Q132 40 44 45 Z"
      fill="none"
      stroke="#F5D77F"
      strokeWidth="1.2"
      strokeOpacity="0.85"
    />

    {/* Beveled gold serif ARENA title */}
    <text
      x="132"
      y="37"
      textAnchor="middle"
      fill="url(#olympusArenaText)"
      stroke="#0C2240"
      strokeWidth="3.5"
      paintOrder="stroke fill"
      style={{
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontWeight: 900,
        fontSize: '26px',
        letterSpacing: '2.5px',
      }}
    >
      {title.toUpperCase()}
    </text>
  </Box>
);

const ClassicWoodArenaCrest = ({ title }: { title: string }) => (
  <Box
    component="svg"
    viewBox="0 0 264 66"
    role="img"
    aria-label={title}
    sx={{
      display: 'block',
      width: {
        xs: 224,
        md: 248,
      },
      height: {
        xs: 56,
        md: 62,
      },
      filter: 'drop-shadow(0 4px 5px rgba(32, 16, 4, 0.44))',
    }}
  >
    <defs>
      <linearGradient id="woodCrestBody" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#B8864D" />
        <stop offset="50%" stopColor="#8C5B2B" />
        <stop offset="100%" stopColor="#5C3817" />
      </linearGradient>
      <linearGradient id="woodCrestWing" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#7A4E27" />
        <stop offset="100%" stopColor="#462810" />
      </linearGradient>
      <linearGradient id="woodArenaText" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFF7DC" />
        <stop offset="55%" stopColor="#E6BC70" />
        <stop offset="100%" stopColor="#B8823A" />
      </linearGradient>
    </defs>

    {/* Left & right carved wings */}
    <path
      d="M12 18 L52 14 L52 52 L16 49 L26 33 Z"
      fill="url(#woodCrestWing)"
      stroke="#3B210D"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    <path
      d="M252 18 L212 14 L212 52 L248 49 L238 33 Z"
      fill="url(#woodCrestWing)"
      stroke="#3B210D"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />

    {/* Center carved trapezoidal plaque */}
    <path
      d="M36 9 L228 9 L216 56 L48 56 Z"
      fill="url(#woodCrestBody)"
      stroke="#3B210D"
      strokeWidth="3.2"
      strokeLinejoin="round"
    />
    <path
      d="M44 15 L220 15 L210 50 L54 50 Z"
      fill="none"
      stroke="#E6C280"
      strokeWidth="1.4"
      strokeOpacity="0.82"
    />

    {/* Corner bronze rivets */}
    <circle cx="49" cy="18" r="2.6" fill="#E6C280" stroke="#3B210D" strokeWidth="1" />
    <circle cx="215" cy="18" r="2.6" fill="#E6C280" stroke="#3B210D" strokeWidth="1" />
    <circle cx="57" cy="46" r="2.6" fill="#E6C280" stroke="#3B210D" strokeWidth="1" />
    <circle cx="207" cy="46" r="2.6" fill="#E6C280" stroke="#3B210D" strokeWidth="1" />

    <text
      x="132"
      y="41"
      textAnchor="middle"
      fill="url(#woodArenaText)"
      stroke="#2B1608"
      strokeWidth="3.5"
      paintOrder="stroke fill"
      style={{
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontWeight: 900,
        fontSize: '26px',
        letterSpacing: '2.5px',
      }}
    >
      {title.toUpperCase()}
    </text>
  </Box>
);

export const ArenaHeaderCornice = ({
  panelSkin,
  title,
  unlimitedLabel,
  fightsLeftLabel,
  cooldownLabel,
}: ArenaHeaderCorniceProps) => {
  const isMarble = panelSkin.id === 'olympus_marble';
  const rivetSx = renderRivetSx(isMarble);

  return (
    <Box
      sx={{
        position: 'relative',
        display: 'grid',
        gridTemplateColumns: {
          xs: 'minmax(0, 1fr)',
          md: 'minmax(0, 1fr) auto minmax(0, 1fr)',
        },
        alignItems: 'center',
        gap: {
          xs: '8px',
          md: '12px',
        },
        minHeight: {
          xs: 'auto',
          md: 56,
        },
        px: {
          xs: 2,
          md: 4.5,
        },
        py: {
          xs: 1.25,
          md: 0,
        },
        borderTopLeftRadius: '10px',
        borderTopRightRadius: '10px',
        overflow: 'visible',
        backgroundImage: `url(${panelSkin.headerFriezeImage})`,
        backgroundRepeat: 'repeat-x',
        backgroundPosition: 'center',
        backgroundSize: 'auto 56px',
        backgroundColor: isMarble ? '#EFE7D4' : '#C9AA79',
        borderTop: isMarble ? '2px solid #FBF7EC' : '2px solid #D8B77C',
        borderBottom: isMarble ? '3px solid #B08A2E' : '3px solid #4A2C14',
        boxShadow: isMarble
          ? 'inset 0 2px 0 rgba(255,255,255,0.85), inset 0 -3px 6px rgba(130,96,24,0.22), '
            + '0 3px 8px rgba(15,28,52,0.12)'
          : 'inset 0 2px 0 rgba(255,235,190,0.45), inset 0 -3px 6px rgba(35,18,6,0.28), '
            + '0 3px 8px rgba(25,12,4,0.2)',
      }}
    >
      {/* Left & right metallic cornice rivets */}
      <Box aria-hidden="true" sx={{
        ...rivetSx,
        left: 14,
      }} />
      <Box aria-hidden="true" sx={{
        ...rivetSx,
        right: 14,
      }} />

      {/* Left track: keeps ARENA dead-center & displays live cooldown badge when active */}
      <Box
        sx={{
          gridColumn: {
            xs: 1,
            md: 1,
          },
          gridRow: {
            xs: 3,
            md: 1,
          },
          justifySelf: {
            xs: 'center',
            md: 'start',
          },
          display: 'flex',
          alignItems: 'center',
          minWidth: 0,
        }}
      >
        {cooldownLabel && (
          <Box
            sx={{
              px: 1.75,
              py: 0.45,
              background: 'linear-gradient(180deg, #E26925 0%, #B5430B 100%)',
              border: '2px solid #FFE082',
              boxShadow: '0 2px 6px rgba(0, 0, 0, 0.3)',
              clipPath: 'polygon(8px 0%, calc(100% - 8px) 0%, 100% 50%, '
                + 'calc(100% - 8px) 100%, 8px 100%, 0% 50%)',
            }}
          >
            <Text
              bold
              sx={{
                color: '#FFFFFF',
                fontSize: 12,
                whiteSpace: 'nowrap',
                lineHeight: 1.1,
              }}
            >
              {cooldownLabel}
            </Text>
          </Box>
        )}
      </Box>

      {/* Center track: protruding heraldic ARENA ribbon/crest */}
      <Box
        sx={{
          position: 'relative',
          zIndex: 4,
          gridColumn: {
            xs: 1,
            md: 2,
          },
          gridRow: {
            xs: 1,
            md: 1,
          },
          justifySelf: 'center',
          my: {
            xs: 0,
            md: '-9px',
          },
          pointerEvents: 'none',
        }}
      >
        {isMarble ? (
          <OlympusArenaRibbon title={title} />
        ) : (
          <ClassicWoodArenaCrest title={title} />
        )}
      </Box>

      {/* Right track: beveled/octagonal unlimited badge on the EXACT same horizontal line */}
      <Box
        sx={{
          position: 'relative',
          zIndex: 2,
          gridColumn: {
            xs: 1,
            md: 3,
          },
          gridRow: {
            xs: 2,
            md: 1,
          },
          justifySelf: {
            xs: 'center',
            md: 'end',
          },
          minWidth: 0,
        }}
      >
        {fightsLeftLabel ? (
          <Box
            sx={{
              p: '2px',
              background: isMarble
                ? 'linear-gradient(180deg, #F5D77F 0%, #9E7418 100%)'
                : 'linear-gradient(180deg, #E2BE7C 0%, #6E4722 100%)',
              clipPath: 'polygon(10px 0%, calc(100% - 10px) 0%, 100% 50%, '
                + 'calc(100% - 10px) 100%, 10px 100%, 0% 50%)',
              filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.32))',
            }}
          >
            <Box
              sx={{
                px: 2.25,
                py: 0.55,
                background: 'linear-gradient(180deg, #A32828 0%, #6B1414 100%)',
                clipPath: 'polygon(9px 0%, calc(100% - 9px) 0%, 100% 50%, '
                  + 'calc(100% - 9px) 100%, 9px 100%, 0% 50%)',
              }}
            >
              <Text
                bold
                sx={{
                  color: '#FFF8E7',
                  fontSize: 12.5,
                  whiteSpace: 'nowrap',
                  lineHeight: 1.1,
                }}
              >
                {fightsLeftLabel}
              </Text>
            </Box>
          </Box>
        ) : (
          <Box
            sx={{
              p: '2px',
              background: isMarble
                ? 'linear-gradient(180deg, #F5D77F 0%, #9E7418 100%)'
                : 'linear-gradient(180deg, #E2BE7C 0%, #7A5226 100%)',
              clipPath: 'polygon(10px 0%, calc(100% - 10px) 0%, 100% 50%, '
                + 'calc(100% - 10px) 100%, 10px 100%, 0% 50%)',
              filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))',
            }}
          >
            <Box
              sx={{
                px: 2.15,
                py: 0.55,
                background: isMarble
                  ? 'linear-gradient(180deg, #2C84C9 0%, #17538C 100%)'
                  : 'linear-gradient(180deg, #4B8053 0%, #2C5432 100%)',
                boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.32)',
                clipPath: 'polygon(9px 0%, calc(100% - 9px) 0%, 100% 50%, '
                  + 'calc(100% - 9px) 100%, 9px 100%, 0% 50%)',
              }}
            >
              <Text
                bold
                sx={{
                  color: '#FFFDF5',
                  fontSize: {
                    xs: 11.5,
                    md: 12.25,
                  },
                  whiteSpace: 'nowrap',
                  lineHeight: 1.15,
                  textShadow: '0 1px 2px rgba(0, 0, 0, 0.45)',
                }}
              >
                {unlimitedLabel}
              </Text>
            </Box>
          </Box>
        )}
      </Box>
    </Box>
  );
};
