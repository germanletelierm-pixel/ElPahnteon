import { CalculatedBrute, readableHPFormula } from '@labrute/core';
import {
  Box, BoxProps, Divider, Stack, Tooltip,
} from '@mui/material';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StatColor } from '../../utils/StatColor';
import { CellStats } from '../Cell/CellStats';
import { Text } from '../Text';
import { CellAuraPreview } from '../../pantheon/CellAuraPreview';
import { BruteRender } from './Body/BruteRender';
import { BruteHP } from './BruteHP';

interface BruteBodyAndStatsProps extends BoxProps {
  brute: CalculatedBrute;
  isMd?: boolean;
  centered?: boolean;
}

export const BruteBodyAndStats = ({
  brute,
  isMd,
  centered = false,
  ...rest
}: BruteBodyAndStatsProps) => {
  const { t } = useTranslation();

  return (
    <Box
      position="relative"
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: 'minmax(0, 1fr)',
          sm: centered ? 'auto auto' : '176px minmax(0, 1fr)',
        },
        gap: '12px',
        alignItems: 'center',
        justifyContent: isMd || centered ? 'center' : 'stretch',
        width: '100%',
        boxSizing: 'border-box',
        ...rest.sx,
      }}
    >
      {/* BRUTE INSIDE FRAMED ARENA/TEMPLE PEDESTAL (full-body, aura headroom) */}
      <Box
        display="flex"
        justifyContent="center"
        sx={{
          minWidth: 0,
          width: 176,
          mx: 'auto',
        }}
      >
        <Box
          sx={{
            position: 'relative',
            width: 176,
            minHeight: 294,
            px: 1,
            pt: 4,
            pb: '28px',
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            borderRadius: '10px',
            border: '3px solid #5C3A21',
            outline: '1px solid #C49A45',
            overflow: 'hidden',
            background: 'radial-gradient(circle at 50% 58%, #4A3524 0%, #271B12 68%, #150E09 100%)',
            boxShadow: 'inset 0 0 20px rgba(0, 0, 0, 0.72), 0 4px 10px rgba(43, 24, 14, 0.30)',
            boxSizing: 'border-box',
          }}
        >
          {/* Arena stone/sand floor ellipse */}
          <Box
            aria-hidden="true"
            sx={{
              position: 'absolute',
              bottom: 36,
              left: '50%',
              transform: 'translateX(-50%)',
              width: 128,
              height: 28,
              borderRadius: '50%',
              background: 'radial-gradient(ellipse, #7A5838 0%, #3E2A19 65%, rgba(21,14,9,0) 100%)',
              border: '1px solid rgba(196, 154, 69, 0.32)',
              zIndex: 0,
            }}
          />
          <CellAuraPreview
            aura={brute.equippedAura ?? null}
            shiningArmor={Boolean(brute.isGodState && !brute.isFallenGod)}
          />
          {/* BruteRender's looking="right" body/foot axis sits at ~60.5% of box width */}
          <Box
            sx={{
              position: 'relative',
              zIndex: 2,
              width: 78,
              mx: 'auto',
              transform: 'translateX(-10.5%)',
            }}
          >
            <BruteRender brute={brute} />
          </Box>
        </Box>
      </Box>
      <Stack spacing={1} sx={{
        minWidth: 0,
        width: '100%',
      }}>
        {/* HP */}
        <Tooltip title={(
          <>
            <code>{readableHPFormula(t('level'), t('stat'), t('modifier'))}</code>
            <Divider />
            <code>
              {readableHPFormula(brute.level, brute.hpStat, +brute.hpModifier.toPrecision(2))}
            </code>
          </>
        )}
        >
          <Box sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.75,
            minWidth: 0,
          }}>
            <BruteHP hp={brute.hpValue} />
            <Text
              bold
              sx={{
                color: StatColor.hp,
                whiteSpace: 'nowrap',
                fontSize: 13,
                pr: 0.5,
              }}
            >
              {t('healthPoints')}
            </Text>
          </Box>
        </Tooltip>
        {/* STRENGTH */}
        <CellStats value={brute.strengthValue} stat="strength" />
        {/* AGILITY */}
        <CellStats value={brute.agilityValue} stat="agility" />
        {/* SPEED */}
        <CellStats value={brute.speedValue} stat="speed" />
      </Stack>
    </Box>
  );
};
