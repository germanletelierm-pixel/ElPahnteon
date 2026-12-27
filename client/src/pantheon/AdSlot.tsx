import {
  Box, BoxProps, Chip, Paper, Stack,
} from '@mui/material';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Text } from '../components/Text';

export type AdSlotPlacement = 'home' | 'cell' | 'fight';

export const PANTHEON_ADS_CONFIG = {
  enabled: true,
  hideForVip: true,
} as const;

export type AdSlotProps = {
  placement: AdSlotPlacement;
  enabled?: boolean;
  hideForVip?: boolean;
  isVip?: boolean;
  sx?: BoxProps['sx'];
};

export const AdSlot = ({
  placement,
  enabled = PANTHEON_ADS_CONFIG.enabled,
  hideForVip = PANTHEON_ADS_CONFIG.hideForVip,
  isVip = false,
  sx,
}: AdSlotProps) => {
  const { t } = useTranslation();

  if (!enabled || (hideForVip && isVip)) {
    return null;
  }

  return (
    <Box
      data-pantheon-ad-slot={placement}
      sx={{
        maxWidth: placement === 'home' ? 460 : '100%',
        width: '100%',
        boxSizing: 'border-box',
        mx: 'auto',
        ...sx,
      }}
    >
      <Paper
        variant="outlined"
        sx={{
          p: 1.5,
          bgcolor: 'background.paperLight',
          border: '2px solid',
          borderColor: 'secondary.main',
          borderRadius: 1.5,
          boxShadow: '2px 2px 0 rgba(0, 0, 0, 0.25)',
        }}
      >
        <Stack spacing={0.75} alignItems="center" textAlign="center">
          <Chip
            size="small"
            color="warning"
            label={t(`pantheon.adSlot.${placement}.badge`)}
            sx={{ fontWeight: 'bold' }}
          />
          <Text bold smallCaps color="secondary">
            {t(`pantheon.adSlot.${placement}.title`)}
          </Text>
          <Text variant="body2" color="text.primary">
            {t(`pantheon.adSlot.${placement}.body`)}
          </Text>
        </Stack>
      </Paper>
    </Box>
  );
};
