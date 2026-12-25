import {
  aggregatePantheonGodBonuses,
  CalculatedBrute,
  getGodProgressLevelsMap,
  getTotalDivinePointsForLevel,
  PANTHEON_FALLEN_GOD_RITUAL_WINS,
  PANTHEON_GOD_UNLOCK_LEVEL,
  PantheonDivineSkillTier,
} from '@labrute/core';
import {
  AutoAwesome, Bolt, WarningAmber,
} from '@mui/icons-material';
import {
  Box, Button, Chip, LinearProgress, Stack, Tooltip, Typography,
} from '@mui/material';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../hooks/useLanguage';
import { PANTHEON_COLORS, PANTHEON_UI } from './pantheonUiTheme';

const TIER_STYLES: Record<PantheonDivineSkillTier, {
  border: string;
  bg: string;
  glow: string;
  badgeBg: string;
  badgeText: string;
}> = {
  blue: {
    border: '#1E88E5',
    bg: '#E3F2FD',
    glow: '0 0 8px rgba(30, 136, 229, 0.35)',
    badgeBg: '#1565C0',
    badgeText: '#FFFFFF',
  },
  red: {
    border: '#D32F2F',
    bg: '#FFEBEE',
    glow: '0 0 8px rgba(211, 47, 47, 0.35)',
    badgeBg: '#C62828',
    badgeText: '#FFFFFF',
  },
  gold: {
    border: '#D4AF37',
    bg: '#FFF8E1',
    glow: '0 0 10px rgba(212, 175, 55, 0.5)',
    badgeBg: '#B8860B',
    badgeText: '#FFFFFF',
  },
};

type CellDivineSkillsTrayProps = {
  brute: CalculatedBrute;
  onOpenAltar: () => void;
};

export const CellDivineSkillsTray = ({
  brute,
  onOpenAltar,
}: CellDivineSkillsTrayProps) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const localeKey = language === 'es' ? 'es' : 'en';

  const godLevels = useMemo(
    () => getGodProgressLevelsMap(brute.godProgress),
    [brute.godProgress],
  );

  const aggregated = useMemo(
    () => aggregatePantheonGodBonuses(godLevels, {
      isGodState: brute.isGodState,
      isFallenGod: brute.isFallenGod,
      supremeSkill: brute.supremeSkill,
    }),
    [brute.isFallenGod, brute.isGodState, brute.supremeSkill, godLevels],
  );

  const spentPoints = useMemo(
    () => (brute.godProgress?.reduce((sum, row) => sum + row.level, 0) ?? 0),
    [brute.godProgress],
  );

  const totalPoints = getTotalDivinePointsForLevel(brute.level);
  const availablePoints = Math.max(0, totalPoints - spentPoints);
  const unlocked = brute.level >= PANTHEON_GOD_UNLOCK_LEVEL;

  let buttonLabel = t('pantheon.gods.buttonOpen');

  if (!unlocked) {
    buttonLabel = t('pantheon.gods.buttonLocked', { level: PANTHEON_GOD_UNLOCK_LEVEL });
  } else if (availablePoints > 0) {
    buttonLabel = t('pantheon.gods.buttonWithPoints', { points: availablePoints });
  }

  const ritualPct = Math.min(
    100,
    Math.round(((brute.fallenGodRitualWins ?? 0) / PANTHEON_FALLEN_GOD_RITUAL_WINS) * 100),
  );

  return (
    <Box
      sx={{
        mt: 2,
        p: 1.25,
        borderRadius: 2,
        bgcolor: PANTHEON_COLORS.parchment,
        border: `2px solid ${PANTHEON_COLORS.wood}`,
        boxShadow: '0 3px 10px rgba(43, 24, 14, 0.2)',
      }}
    >
      <Typography
        sx={{
          bgcolor: PANTHEON_COLORS.wood,
          color: PANTHEON_COLORS.headerText,
          fontWeight: 800,
          fontSize: 12,
          textAlign: 'center',
          borderRadius: 1,
          py: 0.4,
          px: 1,
          mb: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 0.5,
        }}
      >
        <AutoAwesome sx={{ fontSize: 14 }} />
        {t('pantheon.gods.trayTitle')}
      </Typography>

      <Button
        fullWidth
        size="small"
        startIcon={<Bolt sx={{ fontSize: 17 }} />}
        onClick={onOpenAltar}
        sx={{
          ...PANTHEON_UI.cellGoldBtn,
          mb: 1,
        }}
      >
        {buttonLabel}
      </Button>

      {/* Fallen God alert banner + Recovery Ritual X/5 */}
      {brute.isGodState && brute.isFallenGod && (
        <Box
          sx={{
            mb: 1,
            p: 1,
            borderRadius: 1.5,
            bgcolor: '#FFEBEE',
            border: '1.5px solid #C62828',
          }}
        >
          <Typography
            sx={{
              color: '#8B1E1E',
              fontWeight: 800,
              fontSize: 11.5,
              display: 'flex',
              alignItems: 'center',
              gap: 0.5,
              mb: 0.5,
            }}
          >
            <WarningAmber sx={{ fontSize: 15 }} />
            {t('pantheon.gods.fallenGodTitle')}
          </Typography>
          <Typography sx={{
            color: '#5A1B1B',
            fontWeight: 700,
            fontSize: 11,
            mb: 0.4,
          }}>
            {t('pantheon.gods.fallenGodRitual', {
              wins: brute.fallenGodRitualWins ?? 0,
              required: PANTHEON_FALLEN_GOD_RITUAL_WINS,
            })}
          </Typography>
          <LinearProgress
            variant="determinate"
            value={ritualPct}
            color="error"
            sx={{
              height: 6,
              borderRadius: 3,
            }}
          />
        </Box>
      )}

      {/* Supreme / Shining Divine Armor emblem */}
      {aggregated.shiningArmorActive && aggregated.activeSupreme && (
        <Tooltip title={aggregated.activeSupreme.description[localeKey]}>
          <Box
            sx={{
              mb: 1,
              p: 0.85,
              borderRadius: 1.5,
              background: 'linear-gradient(135deg, #FFF8E1 0%, #FFE082 100%)',
              border: '2px solid #B8860B',
              boxShadow: '0 0 12px rgba(255, 215, 0, 0.55)',
              textAlign: 'center',
            }}
          >
            <Typography sx={{
              color: '#5C3A0E',
              fontWeight: 800,
              fontSize: 11,
              textTransform: 'uppercase',
            }}>
              {t('pantheon.gods.divineArmorActive')}
            </Typography>
            <Typography sx={{
              color: '#2B180E',
              fontWeight: 800,
              fontSize: 12.5,
            }}>
              {aggregated.activeSupreme.name[localeKey]}
            </Typography>
          </Box>
        </Tooltip>
      )}

      {/* Unlocked divine skills differentiated by Blue / Red / Gold */}
      {aggregated.unlockedSkills.length > 0 ? (
        <Stack direction="row" flexWrap="wrap" gap={0.6} justifyContent="center">
          {aggregated.unlockedSkills.map((skill) => {
            const style = TIER_STYLES[skill.tier];

            return (
              <Tooltip
                key={skill.id}
                title={(
                  <Box sx={{ p: 0.25 }}>
                    <Typography sx={{
                      fontWeight: 800,
                      fontSize: 12,
                    }}>
                      {skill.name[localeKey]}
                    </Typography>
                    <Typography sx={{ fontSize: 11 }}>
                      {skill.description[localeKey]}
                    </Typography>
                  </Box>
                )}
              >
                <Chip
                  size="small"
                  label={skill.name[localeKey]}
                  sx={{
                    height: 22,
                    fontSize: 10.5,
                    fontWeight: 800,
                    bgcolor: style.bg,
                    color: PANTHEON_COLORS.textPrimary,
                    border: `1.5px solid ${style.border}`,
                    boxShadow: style.glow,
                    '& .MuiChip-label': { px: 0.75 },
                  }}
                />
              </Tooltip>
            );
          })}
        </Stack>
      ) : (
        <Typography
          sx={{
            color: PANTHEON_COLORS.textSecondary,
            fontSize: 11,
            textAlign: 'center',
            lineHeight: 1.35,
          }}
        >
          {t('pantheon.gods.noSkillsYet')}
        </Typography>
      )}
    </Box>
  );
};
