import {
  BrutePetProgress,
  getPetVisualScale,
  getPetXpForNextLevel,
  PANTHEON_PET_MAX_LEVEL,
  PantheonAggregatedBonuses,
} from '@labrute/core';
import type { PetName } from '@labrute/prisma';
import { Pets } from '@mui/icons-material';
import {
  Box, Chip, LinearProgress, Stack, Typography,
} from '@mui/material';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { PANTHEON_COLORS } from './pantheonUiTheme';

const getPetMilestone = (level: number): number | null => {
  if (level >= 45) {
    return 45;
  }

  if (level >= 30) {
    return 30;
  }

  if (level >= 15) {
    return 15;
  }

  return null;
};

type PantheonPetsTabProps = {
  ownedPets: PetName[];
  petProgress: readonly BrutePetProgress[];
  bonuses: PantheonAggregatedBonuses;
};

export const PantheonPetsTab = ({
  ownedPets,
  petProgress,
  bonuses,
}: PantheonPetsTabProps) => {
  const { t } = useTranslation();

  const petBonus = bonuses.petBonusesPct;

  return (
    <Box
      sx={{
        flex: 1,
        minHeight: 0,
        overflowY: 'auto',
        p: 2,
        bgcolor: PANTHEON_COLORS.parchment,
        color: PANTHEON_COLORS.textPrimary,
      }}
    >
      {/* Mode limits + Divine Pet Synergy summary */}
      <Box
        sx={{
          p: 1.5,
          mb: 2,
          borderRadius: 2,
          bgcolor: '#EFE0B9',
          border: `2px solid ${PANTHEON_COLORS.slotBorder}`,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
        }}
      >
        <Typography sx={{
          fontWeight: 800,
          fontSize: 13.5,
          color: PANTHEON_COLORS.textPrimary,
        }}>
          {t('pantheon.hub.petsModeLimits')}
        </Typography>
        <Stack direction="row" spacing={0.75} flexWrap="wrap" alignItems="center">
          <Typography sx={{
            fontWeight: 800,
            fontSize: 12,
            color: PANTHEON_COLORS.textSecondary,
          }}>
            {t('pantheon.hub.petsDivineSynergy')}:
          </Typography>
          <Chip size="small" label={`+${petBonus.hpPct}% PV`} sx={{
            fontWeight: 800,
            bgcolor: '#D4EDDA',
            border: '1px solid #2E7D32',
            color: '#144419',
          }} />
          <Chip size="small" label={`+${petBonus.damagePct}% DMG`} sx={{
            fontWeight: 800,
            bgcolor: '#FADBD8',
            border: '1px solid #C62828',
            color: '#781515',
          }} />
          <Chip size="small" label={`+${petBonus.speedPct}% SPD`} sx={{
            fontWeight: 800,
            bgcolor: '#D6E9FF',
            border: '1px solid #1565C0',
            color: '#0D386E',
          }} />
          <Chip size="small" label={`+${petBonus.agilityPct}% AGI`} sx={{
            fontWeight: 800,
            bgcolor: '#FFF2C2',
            border: '1px solid #B8860B',
            color: '#5C3D00',
          }} />
        </Stack>
      </Box>

      {ownedPets.length === 0 ? (
        <Box sx={{
          p: 4,
          textAlign: 'center',
          bgcolor: '#EFE0B9',
          borderRadius: 2,
          border: `1.5px dashed ${PANTHEON_COLORS.slotEmptyBorder}`,
        }}>
          <Pets sx={{
            fontSize: 40,
            color: PANTHEON_COLORS.textSecondary,
            mb: 1,
          }} />
          <Typography sx={{
            fontWeight: 700,
            fontSize: 14,
            color: PANTHEON_COLORS.textSecondary,
          }}>
            {t('pantheon.hub.petsNoOwned')}
          </Typography>
        </Box>
      ) : (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(2, 1fr)',
              md: 'repeat(3, 1fr)',
            },
            gap: 1.5,
          }}
        >
          {ownedPets.map((petName) => {
            const entry = petProgress.find((p) => p.pet === petName) ?? {
              pet: petName,
              level: 1,
              xp: 0,
            };

            const needed = getPetXpForNextLevel(entry.level);

            const pct = entry.level >= PANTHEON_PET_MAX_LEVEL || needed <= 0
              ? 100
              : Math.min(100, Math.round((entry.xp / needed) * 100));

            const milestone = getPetMilestone(entry.level);
            const scale = getPetVisualScale(entry.level);

            return (
              <Box
                key={petName}
                sx={{
                  p: 1.5,
                  borderRadius: 2,
                  bgcolor: PANTHEON_COLORS.slotBg,
                  border: `2px solid ${milestone !== null ? '#B8860B' : PANTHEON_COLORS.slotBorder}`,
                  boxShadow: '0 3px 10px rgba(43, 24, 14, 0.14)',
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center" mb={0.75}>
                  <Stack direction="row" spacing={0.75} alignItems="center">
                    <Pets sx={{ color: PANTHEON_COLORS.wood }} />
                    <Typography sx={{
                      fontWeight: 900,
                      fontSize: 16,
                      color: PANTHEON_COLORS.textPrimary,
                    }}>
                      {t(petName)}
                    </Typography>
                  </Stack>
                  <Chip
                    size="small"
                    label={t('pantheon.petLevelShort', {
                      level: entry.level,
                      max: PANTHEON_PET_MAX_LEVEL,
                    })}
                    sx={{
                      bgcolor: PANTHEON_COLORS.wood,
                      color: PANTHEON_COLORS.headerText,
                      fontWeight: 800,
                    }}
                  />
                </Stack>

                <Typography sx={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: PANTHEON_COLORS.textSecondary,
                  mb: 0.75,
                }}>
                  {milestone !== null
                    ? t('pantheon.hub.petsTierLabel', {
                      tier: milestone,
                      scale: scale.toFixed(2),
                    })
                    : t('pantheon.hub.petsBaseTier')}
                </Typography>

                <LinearProgress
                  variant="determinate"
                  value={pct}
                  sx={{
                    height: 9,
                    borderRadius: 4,
                    bgcolor: '#D6BF8A',
                    '& .MuiLinearProgress-bar': {
                      bgcolor: entry.level >= PANTHEON_PET_MAX_LEVEL ? '#B8860B' : '#2E7D32',
                    },
                  }}
                />
                <Typography sx={{
                  mt: 0.5,
                  fontSize: 11,
                  fontWeight: 700,
                  color: PANTHEON_COLORS.textSecondary,
                  textAlign: 'right',
                }}>
                  {entry.level >= PANTHEON_PET_MAX_LEVEL
                    ? 'MAX'
                    : `${entry.xp} / ${needed} XP`}
                </Typography>
              </Box>
            );
          })}
        </Box>
      )}
    </Box>
  );
};
