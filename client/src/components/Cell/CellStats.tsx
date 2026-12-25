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
    <Box>
      <Box>
        <Box component="img" src={`/images/stats/${stat}.webp`} sx={{
          mr: 0.5,
          width: 11,
        }} alt={stat} />
        <Text bold component="span" sx={{ color: StatColor[stat] }}>{t(stat)} : {value}</Text>
      </Box>
      <Tooltip title={t(`${stat}.desc`)}>
        <Box>
          {excesses.map((excess) => (
            <Box
              key={excess}
              sx={{
                height: 20,
                width: 12,
                mr: 0.25,
                display: 'inline-block',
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
