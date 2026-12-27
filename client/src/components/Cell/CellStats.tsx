import {
  Box, BoxProps, Tooltip,
} from '@mui/material';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Text } from '../Text';
import { StatColor } from '../../utils/StatColor';
import { resolveStatBarBlockColor } from '../../pantheon/plaqueAndStatHelpers';

export { resolveStatBarBlockColor };

const excesses = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

interface CellStatsProps extends BoxProps {
  value: number;
  stat: 'strength' | 'agility' | 'speed';
}

export const CellStats = ({
  value,
  stat,
}: CellStatsProps) => {
  const { t } = useTranslation();

  return (
    <Box sx={{
      minWidth: 0,
      width: '100%',
    }}>
      <Box sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 0.5,
        whiteSpace: 'nowrap',
      }}>
        <Box
          component="img"
          src={`/images/stats/${stat}.webp`}
          sx={{
            width: 11,
            flexShrink: 0,
          }}
          alt={stat}
        />
        <Text
          bold
          component="span"
          sx={{
            color: StatColor[stat],
            whiteSpace: 'nowrap',
            fontSize: 13.5,
          }}
        >
          {t(stat)} : {value}
        </Text>
      </Box>
      <Tooltip title={t(`${stat}.desc`)}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(10, minmax(0, 1fr))',
            gap: '3px',
            width: '100%',
            maxWidth: 172,
            mt: 0.25,
          }}
        >
          {excesses.map((excess) => (
            <Box
              key={excess}
              sx={{
                height: 18,
                width: '100%',
                boxSizing: 'border-box',
                border: '2px solid',
                borderColor: 'divider',
                bgcolor: (theme) => resolveStatBarBlockColor(theme.palette.heat, value, excess),
              }}
            />
          ))}
        </Box>
      </Tooltip>
    </Box>
  );
};
