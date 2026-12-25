import type { PantheonWeekendEventState } from '@labrute/core';
import { AutoAwesome, Schedule } from '@mui/icons-material';
import {
  Box, Chip, Stack, Typography,
} from '@mui/material';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../hooks/useLanguage';
import { PANTHEON_COLORS } from './pantheonUiTheme';

const formatCountdown = (targetIso: string): string => {
  const diffMs = Math.max(0, new Date(targetIso).getTime() - Date.now());
  const totalHours = Math.floor(diffMs / (60 * 60 * 1000));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;

  if (days > 0) {
    return `${days}d ${hours}h`;
  }

  const minutes = Math.floor((diffMs % (60 * 60 * 1000)) / (60 * 1000));

  return `${hours}h ${minutes}m`;
};

type WeekendEventBannerProps = {
  weekendEvent?: PantheonWeekendEventState | null;
};

/**
 * Compact parchment strip displaying the active rotating weekend event or countdown
 * to the next Friday–Sunday UTC event window.
 */
export const WeekendEventBanner = ({ weekendEvent }: WeekendEventBannerProps) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const localeKey = language === 'es' ? 'es' : 'en';

  if (!weekendEvent) {
    return null;
  }

  const {
    active, event, startsAtIso, endsAtIso,
  } = weekendEvent;

  const countdown = formatCountdown(active ? endsAtIso : startsAtIso);

  return (
    <Box
      sx={{
        mb: 1,
        px: 1.75,
        py: 0.75,
        borderRadius: 1.5,
        bgcolor: active ? '#FFF1C2' : PANTHEON_COLORS.parchment,
        border: `2px solid ${active ? event.badgeColor : PANTHEON_COLORS.woodBorder}`,
        boxShadow: active
          ? '0 3px 10px rgba(43, 24, 14, 0.25)'
          : '0 2px 6px rgba(43, 24, 14, 0.16)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 1,
      }}
    >
      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
        <Chip
          size="small"
          icon={active
            ? <AutoAwesome sx={{
              fontSize: '14px !important',
              color: '#FFFFFF !important',
            }} />
            : <Schedule sx={{
              fontSize: '14px !important',
              color: '#FFFFFF !important',
            }} />}
          label={active
            ? t('pantheon.weekend.activeBadge')
            : t('pantheon.weekend.upcomingBadge')}
          sx={{
            height: 22,
            fontSize: 10.5,
            fontWeight: 900,
            bgcolor: active ? event.badgeColor : PANTHEON_COLORS.wood,
            color: '#FFFFFF',
          }}
        />
        <Typography sx={{
          color: PANTHEON_COLORS.textPrimary,
          fontWeight: 900,
          fontSize: 13,
        }}>
          {event.name[localeKey]}
        </Typography>
        <Typography sx={{
          color: PANTHEON_COLORS.textSecondary,
          fontWeight: 700,
          fontSize: 12,
        }}>
          {event.description[localeKey]}
        </Typography>
      </Stack>
      <Typography sx={{
        color: PANTHEON_COLORS.textPrimary,
        fontWeight: 800,
        fontSize: 11.5,
        whiteSpace: 'nowrap',
      }}>
        {active
          ? t('pantheon.weekend.endsIn', { time: countdown })
          : t('pantheon.weekend.startsIn', { time: countdown })}
      </Typography>
    </Box>
  );
};
