import {
  aggregatePantheonGodBonuses,
  BrutePetProgress,
  calculatePantheonPetStats,
  clampPetStars,
  getGodProgressLevelsMap,
  getGodUnlockedNodesMap,
  getPetXpForNextLevel,
  PANTHEON_PET_MAX_LEVEL,
  PANTHEON_PET_MAX_STARS,
  Pet,
} from '@labrute/core';
import type { Brute, PetName } from '@labrute/prisma';
import { Star } from '@mui/icons-material';
import {
  Box, LinearProgress, Stack, Tooltip, TooltipProps, Typography,
} from '@mui/material';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useBrute } from '../../hooks/useBrute';
import { PANTHEON_COLORS } from '../../pantheon/pantheonUiTheme';

export interface PetTooltipProps extends Omit<TooltipProps, 'title'> {
  pet?: Pet | null;
  tier?: number;
  brute?: Pick<Brute, 'hpValue' | 'strengthValue' | 'agilityValue' | 'speedValue'>;
  petProgress?: BrutePetProgress;
  ascended?: boolean;
  random?: boolean;
}

const getGenericPetLabel = (petName: PetName): string => {
  if (petName === 'bear') {
    return 'bear';
  }

  if (petName === 'panther') {
    return 'panther';
  }

  return 'dog1';
};

/**
 * Clean high-contrast parchment Pet tooltip: hides raw backend formulas, hpMalus,
 * bracketed multi-tier values, and internal RNG percentages.
 */
export const PetTooltip = ({
  pet,
  brute: specificBrute,
  petProgress: specificProgress,
  tier = 1,
  ascended = false,
  random = false,
  children,
  ...rest
}: PetTooltipProps) => {
  const { t } = useTranslation();
  const { brute: authedBrute } = useBrute();

  const brute = specificBrute || authedBrute;

  const petProgress = useMemo<BrutePetProgress | null>(() => {
    if (!pet) {
      return null;
    }

    if (specificProgress) {
      return specificProgress;
    }

    return authedBrute?.brutePets?.find((entry) => entry.pet === pet.name) ?? {
      pet: pet.name,
      level: 1,
      xp: 0,
      stars: 1,
    };
  }, [authedBrute?.brutePets, pet, specificProgress]);

  const divineBonuses = useMemo(() => {
    if (!authedBrute || specificBrute) {
      return undefined;
    }

    return aggregatePantheonGodBonuses(
      getGodProgressLevelsMap(authedBrute.godProgress),
      {
        isGodState: authedBrute.isGodState,
        isFallenGod: authedBrute.isFallenGod,
        supremeSkill: authedBrute.supremeSkill,
        godUnlockedNodes: getGodUnlockedNodesMap(authedBrute.godProgress),
      },
    );
  }, [authedBrute, specificBrute]);

  const petStars = clampPetStars(petProgress?.stars ?? 1);
  const petLevel = petProgress?.level ?? 1;
  const petXpNext = getPetXpForNextLevel(petLevel);

  const petXpPercent = petLevel >= PANTHEON_PET_MAX_LEVEL || petXpNext <= 0
    ? 100
    : Math.min(100, Math.round(((petProgress?.xp ?? 0) / petXpNext) * 100));

  const calculatedStats = useMemo(() => {
    if (!pet || !brute) {
      return null;
    }

    const ownerForCalc = brute === authedBrute && authedBrute
      ? authedBrute
      : {
        ...brute,
        skills: {},
        equippedTitle: null,
      };

    return calculatePantheonPetStats({
      brute: ownerForCalc,
      petName: pet.name,
      tier,
      petLevel,
      petStars,
      bonuses: divineBonuses,
    });
  }, [authedBrute, brute, divineBonuses, pet, petLevel, petStars, tier]);

  const statTile = (label: string, value: number, accent: string) => (
    <Box
      sx={{
        px: 0.9,
        py: 0.5,
        borderRadius: 1,
        bgcolor: '#EAD39C',
        border: `1px solid ${PANTHEON_COLORS.slotBorder}`,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}
    >
      <Typography sx={{
        fontSize: 11,
        fontWeight: 700,
        color: PANTHEON_COLORS.textSecondary,
      }}>
        {label}
      </Typography>
      <Typography sx={{
        fontSize: 12.5,
        fontWeight: 900,
        color: accent,
      }}>
        {value}
      </Typography>
    </Box>
  );

  return (
    <Tooltip
      {...rest}
      title={(pet && brute && calculatedStats) ? (
        <Box sx={{ p: 0.5 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
            <Typography sx={{
              fontWeight: 900,
              fontSize: 14.5,
              color: PANTHEON_COLORS.textPrimary,
            }}>
              {t(getGenericPetLabel(pet.name))}
            </Typography>
            <Box
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.25,
                px: 0.7,
                py: 0.15,
                borderRadius: 1,
                bgcolor: PANTHEON_COLORS.wood,
                color: '#FFD54F',
                fontWeight: 900,
                fontSize: 11.5,
              }}
            >
              <Star sx={{
                fontSize: 13,
                color: '#FFD54F',
              }} />
              <span>{petStars}/{PANTHEON_PET_MAX_STARS}</span>
            </Box>
          </Stack>

          <Box sx={{ my: 0.75 }}>
            <Box sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              mb: 0.25,
            }}>
              <Typography sx={{
                fontSize: 11,
                fontWeight: 800,
                color: PANTHEON_COLORS.textPrimary,
              }}>
                {t('pantheon.petLevelShort', {
                  level: petLevel,
                  max: PANTHEON_PET_MAX_LEVEL,
                })}
              </Typography>
              <Typography sx={{
                fontSize: 10.5,
                fontWeight: 700,
                color: PANTHEON_COLORS.textSecondary,
              }}>
                {petLevel >= PANTHEON_PET_MAX_LEVEL
                  ? 'MAX'
                  : `${petProgress?.xp ?? 0}/${petXpNext} XP`}
              </Typography>
            </Box>
            <LinearProgress
              variant="determinate"
              value={petXpPercent}
              sx={{
                height: 5,
                borderRadius: 2.5,
                bgcolor: '#D6BC85',
                '& .MuiLinearProgress-bar': {
                  bgcolor: petLevel >= PANTHEON_PET_MAX_LEVEL ? '#D4A017' : '#2E7D32',
                },
              }}
            />
          </Box>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 0.6,
            }}
          >
            {statTile(t('pantheon.hub.petStats.hp'), calculatedStats.hp, '#2E7D32')}
            {statTile(t('pantheon.hub.petStats.attack'), calculatedStats.attack, '#B53D1E')}
            {statTile(t('pantheon.hub.petStats.agility'), calculatedStats.agility, '#1565C0')}
            {statTile(t('pantheon.hub.petStats.speed'), calculatedStats.speed, '#6A1B9A')}
          </Box>

          {ascended && (
            <Typography sx={{
              display: 'block',
              mt: 0.6,
              fontSize: 10,
              fontWeight: 700,
              color: PANTHEON_COLORS.textSecondary,
            }}>
              {t('perk.ascended.pet')}
            </Typography>
          )}
          {random && (
            <Typography sx={{
              display: 'block',
              mt: 0.4,
              fontSize: 10,
              fontWeight: 700,
              color: PANTHEON_COLORS.textSecondary,
            }}>
              {t('perk.random.pet')}
            </Typography>
          )}
        </Box>
      ) : ''}
      componentsProps={{
        tooltip: {
          sx: {
            bgcolor: PANTHEON_COLORS.parchment,
            border: `2px solid ${PANTHEON_COLORS.wood}`,
            boxShadow: '0 8px 20px rgba(30, 15, 5, 0.45)',
            borderRadius: 1.5,
            minWidth: 230,
          },
        },
        popper: { sx: { width: 250 } },
      }}
    >
      {children}
    </Tooltip>
  );
};
