import {
  BrutePetProgress,
  CalculatedBrute,
  calculatePantheonPetStats,
  clampPetStars,
  getPetStarAscendGoldCost,
  getPetStarMultipliers,
  getPetXpForNextLevel,
  PANTHEON_PET_MAX_LEVEL,
  PANTHEON_PET_MAX_STARS,
  PantheonAggregatedBonuses,
} from '@labrute/core';
import type { PetName } from '@labrute/prisma';
import {
  AutoAwesome, Bolt, Favorite, FlashOn, Pets, Speed, Star, Whatshot,
} from '@mui/icons-material';
import {
  Box, Chip, LinearProgress, Stack, Typography,
} from '@mui/material';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAlert } from '../hooks/useAlert';
import { useAuth } from '../hooks/useAuth';
import { useServer } from '../hooks/useServer';
import { catchError } from '../utils/catchError';
import { BrutePlaqueButton } from './BrutePlaqueButton';
import { PetIllustrationSvg } from './PetIllustrationSvg';
import { PANTHEON_COLORS } from './pantheonUiTheme';

const getPetBiomeBackground = (petName: PetName): string => {
  if (petName === 'bear') {
    return '/images/pets/bg_bear.png';
  }

  if (petName === 'panther') {
    return '/images/pets/bg_panther.png';
  }

  return '/images/pets/bg_dog.png';
};

// Realistic species proportions decoupled from pet level (1..50).
const getPetBiomeSpriteSize = (petName: PetName): number => {
  if (petName === 'bear') {
    return 114;
  }

  if (petName === 'panther') {
    return 82;
  }

  return 76;
};

const getPetBiomeShadowWidth = (petName: PetName): number => {
  if (petName === 'bear') {
    return 118;
  }

  if (petName === 'panther') {
    return 86;
  }

  return 78;
};

type PantheonPetsTabProps = {
  bruteName: string;
  isOwner: boolean;
  brute?: CalculatedBrute;
  ownedPets: PetName[];
  petProgress: readonly BrutePetProgress[];
  bonuses: PantheonAggregatedBonuses;
  onPetsUpdated?: (pets: BrutePetProgress[]) => void;
};

export const PantheonPetsTab = ({
  bruteName,
  isOwner,
  brute,
  ownedPets,
  petProgress,
  bonuses,
  onPetsUpdated,
}: PantheonPetsTabProps) => {
  const { t } = useTranslation();
  const Server = useServer();
  const Alert = useAlert();
  const { updateData } = useAuth();
  const [ascendingPet, setAscendingPet] = useState<PetName | null>(null);

  const handleAscendPet = async (petName: PetName) => {
    if (ascendingPet) {
      return;
    }

    setAscendingPet(petName);

    try {
      const response = await Server.Pantheon.ascendPet(bruteName, petName);

      updateData((prev) => (prev ? {
        ...prev,
        gold: response.userGold,
      } : null));

      if (onPetsUpdated) {
        onPetsUpdated(response.brutePets);
      }

      Alert.open(
        'success',
        t('pantheon.hub.petAscendSuccess', {
          pet: t(petName),
          stars: response.stars,
        }),
      );
    } catch (error) {
      catchError(Alert, error);
    } finally {
      setAscendingPet(null);
    }
  };

  const petBonus = bonuses.petBonusesPct;

  const upcomingBestiary = [
    {
      id: 'alpha_wolf',
      name: t('pantheon.hub.bestiaryWolf'),
      role: t('pantheon.hub.bestiaryWolfRole'),
      accent: '#546E7A',
    },
    {
      id: 'war_boar',
      name: t('pantheon.hub.bestiaryBoar'),
      role: t('pantheon.hub.bestiaryBoarRole'),
      accent: '#8D6E63',
    },
    {
      id: 'solar_griffin',
      name: t('pantheon.hub.bestiaryGriffin'),
      role: t('pantheon.hub.bestiaryGriffinRole'),
      accent: '#D4A017',
    },
  ];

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
              lg: 'repeat(3, 1fr)',
            },
            gap: 1.75,
          }}
        >
          {ownedPets.map((petName) => {
            const entry = petProgress.find((p) => p.pet === petName) ?? {
              pet: petName,
              level: 1,
              xp: 0,
              stars: 1,
            };

            const needed = getPetXpForNextLevel(entry.level);

            const pct = entry.level >= PANTHEON_PET_MAX_LEVEL || needed <= 0
              ? 100
              : Math.min(100, Math.round((entry.xp / needed) * 100));

            const stars = clampPetStars(entry.stars ?? 1);
            const starMult = getPetStarMultipliers(petName, stars);
            const hpStarPct = Math.round((starMult.hp - 1) * 100);
            const dmgStarPct = Math.round((starMult.damage - 1) * 100);
            const tier = brute?.pets[petName] ?? 1;

            const stats = calculatePantheonPetStats({
              brute,
              petName,
              tier,
              petLevel: entry.level,
              petStars: stars,
              bonuses,
            });

            const statItems = [
              {
                key: 'hp',
                label: t('pantheon.hub.petStats.hp'),
                value: stats.hp,
                color: '#1E6B27',
                icon: <Favorite sx={{
                  fontSize: 13,
                  color: '#2E7D32',
                }} />,
              },
              {
                key: 'attack',
                label: t('pantheon.hub.petStats.attack'),
                value: stats.attack,
                color: '#9B1C1C',
                icon: <Whatshot sx={{
                  fontSize: 13,
                  color: '#C62828',
                }} />,
              },
              {
                key: 'agility',
                label: t('pantheon.hub.petStats.agility'),
                value: stats.agility,
                color: '#8B5A00',
                icon: <FlashOn sx={{
                  fontSize: 13,
                  color: '#B8860B',
                }} />,
              },
              {
                key: 'speed',
                label: t('pantheon.hub.petStats.speed'),
                value: stats.speed,
                color: '#0D47A1',
                icon: <Speed sx={{
                  fontSize: 13,
                  color: '#1565C0',
                }} />,
              },
              {
                key: 'initiative',
                label: t('pantheon.hub.petStats.initiative'),
                value: stats.initiative,
                color: '#4A148C',
                icon: <Bolt sx={{
                  fontSize: 13,
                  color: '#6A1B9A',
                }} />,
              },
            ];

            return (
              <Box
                key={petName}
                sx={{
                  p: 1.5,
                  borderRadius: 2,
                  bgcolor: PANTHEON_COLORS.slotBg,
                  border: `2.5px solid ${stars >= 15 ? '#B8860B' : PANTHEON_COLORS.slotBorder}`,
                  boxShadow: stars >= 20
                    ? '0 0 14px rgba(212, 160, 23, 0.4), 0 4px 12px rgba(43, 24, 14, 0.2)'
                    : '0 4px 12px rgba(43, 24, 14, 0.16)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 1.15,
                }}
              >
                {/* Header: Generic name + ★ X/20 Ascension badge + Lv X/50 */}
                <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                  <Stack direction="row" spacing={0.65} alignItems="center">
                    <Typography sx={{
                      fontWeight: 900,
                      fontSize: 16.5,
                      color: PANTHEON_COLORS.textPrimary,
                    }}>
                      {t(petName)}
                    </Typography>
                    <Chip
                      size="small"
                      icon={<Star sx={{
                        fontSize: '14px !important',
                        color: '#FFD54F !important',
                      }} />}
                      label={`${stars}/${PANTHEON_PET_MAX_STARS}`}
                      sx={{
                        height: 22,
                        bgcolor: '#3E2723',
                        color: '#FFD54F',
                        border: '1.5px solid #D4A017',
                        fontWeight: 900,
                        fontSize: 11.5,
                      }}
                    />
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

                {/* Official natural habitat biome header with contact shadow */}
                <Box
                  sx={{
                    position: 'relative',
                    height: 164,
                    borderRadius: '10px',
                    border: `2.5px solid ${PANTHEON_COLORS.wood}`,
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'center',
                    pb: 1.5,
                    backgroundImage: `url(${getPetBiomeBackground(petName)})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    boxShadow: 'inset 0 0 18px rgba(0, 0, 0, 0.38)',
                  }}
                >
                  <Box
                    aria-hidden="true"
                    sx={{
                      position: 'absolute',
                      inset: 0,
                      background: 'linear-gradient(180deg, rgba(0,0,0,0.06) 0%, rgba(0,0,0,0.22) 100%)',
                      pointerEvents: 'none',
                    }}
                  />
                  {/* Soft contact shadow beneath pet paws */}
                  <Box
                    aria-hidden="true"
                    sx={{
                      position: 'absolute',
                      bottom: 12,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      width: getPetBiomeShadowWidth(petName),
                      height: 18,
                      borderRadius: '50%',
                      background: 'radial-gradient(ellipse, rgba(0,0,0,0.58) 0%, rgba(0,0,0,0) 75%)',
                      zIndex: 1,
                    }}
                  />
                  <Box sx={{
                    position: 'relative',
                    zIndex: 2,
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'center',
                    filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.45))',
                  }}>
                    <PetIllustrationSvg pet={petName} size={getPetBiomeSpriteSize(petName)} />
                  </Box>
                </Box>

                {/* Star bonus summary + clean XP progress bar */}
                <Box>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    sx={{ mb: 0.4 }}
                  >
                    <Typography sx={{
                      fontSize: 11,
                      fontWeight: 800,
                      color: '#7A4924',
                    }}>
                      {t('pantheon.hub.petStarBonus', {
                        hp: hpStarPct,
                        dmg: dmgStarPct,
                      })}
                    </Typography>
                    <Typography sx={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: PANTHEON_COLORS.textSecondary,
                    }}>
                      {entry.level >= PANTHEON_PET_MAX_LEVEL
                        ? 'MAX'
                        : `${entry.xp} / ${needed} XP`}
                    </Typography>
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={pct}
                    sx={{
                      height: 9,
                      borderRadius: 4,
                      bgcolor: '#D6BF8A',
                      border: '1px solid #8C6239',
                      '& .MuiLinearProgress-bar': {
                        bgcolor: entry.level >= PANTHEON_PET_MAX_LEVEL ? '#B8860B' : '#2E7D32',
                      },
                    }}
                  />
                </Box>

                {/* 5 sculpted combat stat tiles */}
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
                    gap: 0.6,
                    textAlign: 'center',
                  }}
                >
                  {statItems.map((item) => (
                    <Box
                      key={item.key}
                      sx={{
                        px: 0.35,
                        py: 0.65,
                        borderRadius: 1.25,
                        bgcolor: '#FBF1D6',
                        border: `1.5px solid ${PANTHEON_COLORS.slotBorder}`,
                        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.65), 0 2px 3px rgba(43,24,14,0.12)',
                      }}
                    >
                      <Box sx={{
                        display: 'flex',
                        justifyContent: 'center',
                        mb: 0.15,
                      }}>
                        {item.icon}
                      </Box>
                      <Typography sx={{
                        fontSize: 9.5,
                        fontWeight: 800,
                        color: PANTHEON_COLORS.textSecondary,
                        lineHeight: 1.1,
                      }}>
                        {item.label}
                      </Typography>
                      <Typography sx={{
                        fontSize: 13.5,
                        fontWeight: 900,
                        color: item.color,
                        mt: 0.2,
                      }}>
                        {item.value}
                      </Typography>
                    </Box>
                  ))}
                </Box>

                {/* Direct Star Ascension control (1★ -> 20★) */}
                {stars >= PANTHEON_PET_MAX_STARS ? (
                  <Box
                    sx={{
                      mt: 0.25,
                      py: 0.65,
                      px: 1,
                      borderRadius: 1.25,
                      textAlign: 'center',
                      bgcolor: '#3E2723',
                      border: '2px solid #FFD54F',
                      color: '#FFD54F',
                      fontWeight: 900,
                      fontSize: 12.5,
                      letterSpacing: 0.4,
                    }}
                  >
                    {t('pantheon.hub.petMaxStarsBadge')}
                  </Box>
                ) : isOwner && (
                  <Box sx={{ mt: 0.25 }}>
                    <BrutePlaqueButton
                      variant="divine"
                      size="sm"
                      fullWidth
                      disabled={Boolean(ascendingPet)}
                      onClick={() => {
                        void handleAscendPet(petName);
                      }}
                    >
                      {t('pantheon.hub.petAscendBtn', {
                        from: stars,
                        to: stars + 1,
                        cost: getPetStarAscendGoldCost(stars),
                      })}
                    </BrutePlaqueButton>
                  </Box>
                )}
              </Box>
            );
          })}
        </Box>
      )}

      {/* Upcoming Bestiary section ready for future pets/unlocks */}
      <Box
        sx={{
          mt: 2.5,
          p: 1.75,
          borderRadius: 2,
          bgcolor: '#EFE0B9',
          border: `2px solid ${PANTHEON_COLORS.slotBorder}`,
        }}
      >
        <Stack direction="row" spacing={1} alignItems="center" mb={1.25}>
          <AutoAwesome sx={{ color: PANTHEON_COLORS.wood }} />
          <Typography sx={{
            fontWeight: 900,
            fontSize: 15,
            color: PANTHEON_COLORS.textPrimary,
          }}>
            {t('pantheon.hub.upcomingPetsTitle')}
          </Typography>
        </Stack>
        <Typography sx={{
          fontSize: 12.5,
          fontWeight: 700,
          color: PANTHEON_COLORS.textSecondary,
          mb: 1.5,
        }}>
          {t('pantheon.hub.upcomingPetsSubtitle')}
        </Typography>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(3, 1fr)',
            },
            gap: 1.5,
          }}
        >
          {upcomingBestiary.map((entry) => (
            <Box
              key={entry.id}
              sx={{
                p: 1.5,
                borderRadius: 2,
                bgcolor: PANTHEON_COLORS.slotEmpty,
                border: `1.5px dashed ${PANTHEON_COLORS.slotEmptyBorder}`,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                gap: 0.75,
              }}
            >
              <Box
                sx={{
                  width: 58,
                  height: 58,
                  borderRadius: '50%',
                  bgcolor: '#2A1E14',
                  border: `2px solid ${entry.accent}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: 'inset 0 0 10px rgba(0, 0, 0, 0.7)',
                }}
              >
                <Pets sx={{
                  fontSize: 30,
                  color: entry.accent,
                  opacity: 0.9,
                }} />
              </Box>
              <Typography sx={{
                fontWeight: 900,
                fontSize: 14,
                color: PANTHEON_COLORS.textPrimary,
              }}>
                {entry.name}
              </Typography>
              <Typography sx={{
                fontSize: 12,
                fontWeight: 700,
                color: PANTHEON_COLORS.textSecondary,
              }}>
                {entry.role}
              </Typography>
              <Chip
                size="small"
                label={t('pantheon.hub.upcomingBadge')}
                sx={{
                  bgcolor: PANTHEON_COLORS.wood,
                  color: '#FFF8E7',
                  fontWeight: 800,
                  fontSize: 10.5,
                }}
              />
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );
};
