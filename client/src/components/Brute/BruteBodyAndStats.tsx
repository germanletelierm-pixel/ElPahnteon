import { CalculatedBrute, readableHPFormula } from '@labrute/core';
import {
  Box, BoxProps, Divider, Stack, Tooltip,
} from '@mui/material';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StatColor } from '../../utils/StatColor';
import { CellStats } from '../Cell/CellStats';
import { Text } from '../Text';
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
      display="flex"
      flexDirection="row"
      justifyContent={isMd ? 'center' : 'space-between'}
      {...rest}
    >
      {/* BRUTE */}
      <Box flexGrow={centered ? 0 : 1} sx={{
        width: centered ? 115 : 'fit-content',
        mt: 2,
      }}>
        <Box
          width={80}
          mx="auto"
          sx={brute.isGodState && !brute.isFallenGod ? {
            position: 'relative',
            borderRadius: '50%',
            p: 0.75,
            background: 'radial-gradient(circle, rgba(255,215,0,0.45) 0%, rgba(255,248,225,0.18) 55%, rgba(255,215,0,0) 75%)',
            boxShadow: '0 0 18px rgba(255, 215, 0, 0.75)',
            animation: 'pantheonDivineAura 2.4s ease-in-out infinite',
            '@keyframes pantheonDivineAura': {
              '0%': {
                boxShadow: '0 0 12px rgba(255, 215, 0, 0.55)',
              },
              '50%': {
                boxShadow: '0 0 26px rgba(255, 238, 88, 0.95)',
              },
              '100%': {
                boxShadow: '0 0 12px rgba(255, 215, 0, 0.55)',
              },
            },
          } : undefined}
        >
          <BruteRender brute={brute} />
        </Box>
      </Box>
      <Stack spacing={1} sx={{ minWidth: 153 }}>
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
          <Box>
            <BruteHP hp={brute.hpValue} />
            <Text bold sx={{
              display: 'inline-block',
              ml: 1,
              color: StatColor.hp,
            }}>{t('healthPoints')}</Text>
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
