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
      <Tooltip
        componentsProps={{
          tooltip: {
            sx: {
              bgcolor: '#F6E7C1',
              color: '#2B180E',
              border: '2px solid #5C3A21',
              borderRadius: 1.5,
              boxShadow: '0 8px 20px rgba(30, 15, 5, 0.45)',
              p: 1.1,
              maxWidth: 230,
            },
          },
        }}
        title={(
          <Box sx={{ color: '#2B180E' }}>
            <Text bold sx={{
              fontSize: 13,
              fontWeight: 900,
              color: StatColor[stat],
              mb: 0.35,
            }}>
              {`${t(stat)}: ${value}`}
            </Text>
            <Text sx={{
              fontSize: 11.5,
              fontWeight: 600,
              color: '#5A3E28',
              lineHeight: 1.35,
            }}>
              {t(`${stat}.desc`)}
            </Text>
          </Box>
        )}
      >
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
