import {
  BrutesGetOpponentsResponse,
  FightStat,
  getCalculatedBrute,
  PantheonRankedDivisionDefinition,
} from '@labrute/core';
import {
  Box, Divider,
} from '@mui/material';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArenaStat } from '../components/Arena/ArenaStat';
import { BruteHP } from '../components/Brute/BruteHP';
import { PantheonHeroSvg } from './hero/PantheonHeroSvg';
import { BruteName } from '../components/Brute/BruteName';
import { BruteSmallPetList } from '../components/Brute/BruteSmallPetList';
import { BruteSmallSkillList } from '../components/Brute/BruteSmallSkillList';
import { BruteSmallWeaponList } from '../components/Brute/BruteSmallWeaponList';
import { Text } from '../components/Text';

type CalculatedOpponent = ReturnType<
  typeof getCalculatedBrute<BrutesGetOpponentsResponse[0]>
>;

type ArenaOpponentCardProps = {
  opponent: CalculatedOpponent;
  division: PantheonRankedDivisionDefinition;
  isMarble: boolean;
  displayDetails?: boolean;
  onClick: () => void;
};

const MARBLE_MEANDER_SVG = encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="10" viewBox="0 0 24 10">'
  + '<rect width="24" height="10" fill="#F2E7CA"/>'
  + '<path d="M0 1H24M0 9H24" stroke="#B08A2E" stroke-width="0.9"/>'
  + '<path d="M1 7.5V2.5H8.5V6.5H4.5V4.2H6.6M10.5 7.5V2.5H12.5V7.5'
  + 'M14.5 7.5V2.5H22V6.5H18V4.2H20.1" fill="none" stroke="#9C741A" stroke-width="1.25"/>'
  + '</svg>',
);

const WOOD_TRIM_SVG = encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="10" viewBox="0 0 24 10">'
  + '<rect width="24" height="10" fill="#8C5B2E"/>'
  + '<path d="M0 1H24M0 9H24" stroke="#3D220D" stroke-width="1.1"/>'
  + '<path d="M2 5H22M6 2.5V7.5M18 2.5V7.5" stroke="#C89D5A" stroke-width="1.1"/>'
  + '</svg>',
);

type CornerPos = 'topLeft' | 'bottomLeft' | 'bottomRight';

const CORNER_ROTATION: Record<CornerPos, string> = {
  topLeft: 'rotate(0deg)',
  bottomLeft: 'rotate(-90deg)',
  bottomRight: 'rotate(180deg)',
};

const CORNER_PLACEMENT: Record<CornerPos, {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
}> = {
  topLeft: {
    top: -2,
    left: -2,
  },
  bottomLeft: {
    bottom: -2,
    left: -2,
  },
  bottomRight: {
    bottom: -2,
    right: -2,
  },
};

const CardCornerAccent = ({
  position,
  isMarble,
}: {
  position: CornerPos;
  isMarble: boolean;
}) => (
  <Box
    component="svg"
    viewBox="0 0 22 22"
    aria-hidden="true"
    sx={{
      position: 'absolute',
      zIndex: 4,
      width: 20,
      height: 20,
      pointerEvents: 'none',
      transform: CORNER_ROTATION[position],
      ...CORNER_PLACEMENT[position],
    }}
  >
    {isMarble ? (
      <>
        <path
          d="M0 0 L22 0 L0 22 Z"
          fill="#D4AF37"
          stroke="#7A5B14"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M2.5 2.5 L15.5 2.5 L2.5 15.5 Z"
          fill="#1E62A8"
          stroke="#FFF0A8"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
      </>
    ) : (
      <>
        <path
          d="M0 0 L20 0 L0 20 Z"
          fill="#7C522B"
          stroke="#2E1808"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <circle
          cx="6"
          cy="6"
          r="2.1"
          fill="#E2BE7C"
          stroke="#2E1808"
          strokeWidth="0.9"
        />
      </>
    )}
  </Box>
);

export const ArenaOpponentCard = ({
  opponent,
  division,
  isMarble,
  displayDetails = false,
  onClick,
}: ArenaOpponentCardProps) => {
  const { t } = useTranslation();

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onClick();
    }
  };

  return (
    <Box
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      sx={{
        position: 'relative',
        width: '100%',
        minHeight: displayDetails ? 174 : 138,
        boxSizing: 'border-box',
        borderRadius: '8px',
        cursor: 'pointer',
        userSelect: 'none',
        textAlign: 'left',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        background: isMarble
          ? 'linear-gradient(180deg, #FDFBF5 0%, #F1E9D6 100%)'
          : 'linear-gradient(180deg, #FAF0D3 0%, #E7CE9B 100%)',
        border: isMarble ? '2.5px solid #C69B33' : '2.5px solid #6E4522',
        boxShadow: isMarble
          ? 'inset 0 0 0 1.5px rgba(245,223,153,0.9), 0 4px 10px rgba(16,30,56,0.16)'
          : 'inset 0 0 0 1.5px rgba(214,174,114,0.68), 0 4px 10px rgba(40,20,8,0.22)',
        transition: 'border-color 0.16s ease, transform 0.16s ease, box-shadow 0.16s ease',
        '&:hover': {
          borderColor: isMarble ? '#1E62A8' : '#D85A1A',
          transform: 'translateY(-1.5px)',
          boxShadow: isMarble
            ? 'inset 0 0 0 1.5px #FFF0A8, 0 6px 14px rgba(18,54,102,0.26)'
            : 'inset 0 0 0 1.5px #F2CE8A, 0 6px 14px rgba(56,24,8,0.32)',
        },
        '&:focus-visible': {
          outline: `3px solid ${isMarble ? '#1E62A8' : '#D85A1A'}`,
          outlineOffset: '2px',
        },
      }}
    >
      {/* Ornate corner accents (top-left, bottom-left, bottom-right) */}
      <CardCornerAccent position="topLeft" isMarble={isMarble} />
      <CardCornerAccent position="bottomLeft" isMarble={isMarble} />
      <CardCornerAccent position="bottomRight" isMarble={isMarble} />

      {/* Top-right Ranked PNG shield socket */}
      <Box
        component="img"
        src={division.shieldImage}
        alt={division.id}
        sx={{
          position: 'absolute',
          top: -8,
          right: -8,
          zIndex: 5,
          width: 38,
          height: 38,
          objectFit: 'contain',
          pointerEvents: 'none',
          filter: 'drop-shadow(0 3px 5px rgba(0, 0, 0, 0.46))',
        }}
      />

      {/* Inner clipped layer for Greek-key trim & Brute sprite */}
      <Box
        sx={{
          position: 'relative',
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          borderRadius: '6px',
          overflow: 'hidden',
          pt: 1.15,
          pb: '14px',
          pl: 1.5,
          pr: 1,
        }}
      >
        {/* Top subtle filigree rule */}
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 3,
            bgcolor: isMarble ? 'rgba(212,175,55,0.4)' : 'rgba(110,69,34,0.28)',
            pointerEvents: 'none',
          }}
        />

        {/* Stats & Identity column (reserves clear space on the right for sprite & shield) */}
        <Box
          sx={{
            position: 'relative',
            zIndex: 2,
            pr: '92px',
            minWidth: 0,
          }}
        >
          <Text
            bold
            sx={{
              color: isMarble ? '#1B2D48' : '#2B180E',
              fontSize: 14,
              lineHeight: 1.15,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            <BruteName brute={opponent} />
          </Text>

          <Text
            bold
            smallCaps
            sx={{
              color: isMarble ? '#4A586E' : '#5A3E28',
              fontSize: 11.5,
              lineHeight: 1.25,
              mb: 0.4,
            }}
          >
            {t('level')}
            <Text
              component="span"
              bold
              sx={{
                color: isMarble ? '#1E62A8' : '#A64112',
                fontSize: 12,
              }}
            >
              {` ${opponent.level}`}
            </Text>
            {opponent.eventId ? (
              <Box
                component="img"
                src="/images/event.webp"
                alt=""
                sx={{
                  verticalAlign: 'sub',
                  height: 16,
                  ml: 0.5,
                }}
              />
            ) : (
              <Box
                component="img"
                src={`/images/rankings/lvl_${opponent.ranking}.webp`}
                alt=""
                sx={{
                  verticalAlign: 'middle',
                  height: 15,
                  ml: 0.5,
                }}
              />
            )}
          </Text>

          {/* Untouched BruteHP heart & 3 ArenaStat bars */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              maxWidth: 132,
              gap: 0.65,
            }}
          >
            <BruteHP hp={opponent.hpValue} />
            <Box sx={{
              flex: 1,
              minWidth: 0,
            }}>
              <ArenaStat
                stat={FightStat.STRENGTH}
                value={opponent.strengthValue}
                hideSkillText
              />
              <ArenaStat
                stat={FightStat.AGILITY}
                value={opponent.agilityValue}
                hideSkillText
              />
              <ArenaStat
                stat={FightStat.SPEED}
                value={opponent.speedValue}
                hideSkillText
              />
            </Box>
          </Box>

          {displayDetails && (
            <>
              <Divider
                sx={{
                  my: 0.6,
                  borderColor: isMarble ? 'rgba(198,155,51,0.5)' : 'rgba(110,69,34,0.35)',
                }}
              />
              <BruteSmallWeaponList weapons={opponent.weapons} pt={0.5} />
              <BruteSmallSkillList skills={opponent.skills} />
              <BruteSmallPetList brute={opponent} pets={opponent.pets} />
            </>
          )}
        </Box>

        {/* Modular Pantheon rival hero (full head & body framed above meander) */}
        <Box
          sx={{
            position: 'absolute',
            right: 8,
            bottom: 4,
            width: 96,
            height: 126,
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            pointerEvents: 'none',
            zIndex: 2,
          }}
        >
          <Box sx={{ width: 92 }}>
            <PantheonHeroSvg brute={opponent} looking="left" showGroundShadow={false} />
          </Box>
        </Box>

        {/* Repeating Greek-key meander (marble) or carved wood trim (classic) */}
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: 10,
            zIndex: 3,
            pointerEvents: 'none',
            backgroundImage: isMarble
              ? `url("data:image/svg+xml,${MARBLE_MEANDER_SVG}")`
              : `url("data:image/svg+xml,${WOOD_TRIM_SVG}")`,
            backgroundRepeat: 'repeat-x',
            backgroundSize: '24px 10px',
          }}
        />
      </Box>
    </Box>
  );
};
