import {
  aggregatePantheonGodBonuses,
  CalculatedBrute,
  getGodProgressLevelsMap,
  getGodUnlockedNodesMap,
  getTotalDivinePointsForLevel,
  PANTHEON_FALLEN_GOD_RITUAL_WINS,
  PANTHEON_GOD_UNLOCK_LEVEL,
} from '@labrute/core';
import { Bolt, WarningAmber } from '@mui/icons-material';
import {
  Box, LinearProgress, Stack, Tooltip, Typography,
} from '@mui/material';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../hooks/useLanguage';
import { BrutePlaqueButton } from './BrutePlaqueButton';

type CellDivineSkillsTrayProps = {
  brute: CalculatedBrute;
  onOpenAltar: () => void;
};

/**
 * Compact Pantheon entry point on the Cell: renders the single antique-gold hand-drawn
 * plaque button plus (only when ascended to God State) the active Supreme Skill plaque
 * or Fallen God recovery progress.
 */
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

  const godUnlockedNodes = useMemo(
    () => getGodUnlockedNodesMap(brute.godProgress),
    [brute.godProgress],
  );

  const aggregated = useMemo(
    () => aggregatePantheonGodBonuses(godLevels, {
      isGodState: brute.isGodState,
      isFallenGod: brute.isFallenGod,
      supremeSkill: brute.supremeSkill,
      godUnlockedNodes,
    }),
    [brute.isFallenGod, brute.isGodState, brute.supremeSkill, godLevels, godUnlockedNodes],
  );

  const spentPoints = useMemo(
    () => (brute.godProgress?.reduce((sum, row) => sum + row.level, 0) ?? 0),
    [brute.godProgress],
  );

  const totalPoints = getTotalDivinePointsForLevel(brute.level);
  const availablePoints = Math.max(0, totalPoints - spentPoints);
  const unlocked = brute.level >= PANTHEON_GOD_UNLOCK_LEVEL;

  let buttonLabel = t('pantheon.hub.openPantheonBtn');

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
    <Stack spacing={0.85} sx={{ mt: 1.5 }}>
      <BrutePlaqueButton
        variant="divine"
        fullWidth
        badgeDot={unlocked && availablePoints > 0}
        icon={<Bolt sx={{ fontSize: 18 }} />}
        onClick={onOpenAltar}
      >
        {buttonLabel}
      </BrutePlaqueButton>

      {/* Fallen God alert banner + Recovery Ritual X/5 */}
      {brute.isGodState && brute.isFallenGod && (
        <Box
          sx={{
            p: 0.9,
            borderRadius: 1.25,
            bgcolor: '#FFEBEE',
            border: '2px solid #8B1E1E',
            boxShadow: '2px 2px 0px rgba(43, 24, 14, 0.25)',
          }}
        >
          <Typography
            sx={{
              color: '#8B1E1E',
              fontWeight: 800,
              fontSize: 11,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 0.4,
              mb: 0.35,
            }}
          >
            <WarningAmber sx={{ fontSize: 14 }} />
            {t('pantheon.gods.fallenGodTitle')}
          </Typography>
          <Typography sx={{
            color: '#5A1B1B',
            fontWeight: 700,
            fontSize: 10.5,
            textAlign: 'center',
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

      {/* Active Supreme Skill / Shining Divine Armor compact plaque */}
      {brute.isGodState && !brute.isFallenGod && aggregated.activeSupreme && (
        <Tooltip title={aggregated.activeSupreme.description[localeKey]}>
          <Box
            onClick={onOpenAltar}
            sx={{
              px: 1.25,
              py: 0.65,
              borderRadius: 1.25,
              cursor: 'pointer',
              background: 'linear-gradient(135deg, #FFF8E1 0%, #FFE082 100%)',
              border: '2px solid #8B6508',
              boxShadow: '2px 2px 0px rgba(43, 24, 14, 0.28)',
              textAlign: 'center',
            }}
          >
            <Typography sx={{
              color: '#5C3A0E',
              fontWeight: 800,
              fontSize: 10,
              lineHeight: 1.15,
              textTransform: 'uppercase',
            }}>
              {t('pantheon.gods.divineArmorActive')}
            </Typography>
            <Typography sx={{
              color: '#2B180E',
              fontWeight: 900,
              fontSize: 12,
              lineHeight: 1.25,
            }}>
              {aggregated.activeSupreme.name[localeKey]}
            </Typography>
          </Box>
        </Tooltip>
      )}
    </Stack>
  );
};
