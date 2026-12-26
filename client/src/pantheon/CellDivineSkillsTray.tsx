import {
  CalculatedBrute,
  getTotalDivinePointsForLevel,
  PANTHEON_FALLEN_GOD_RITUAL_WINS,
  PANTHEON_GOD_UNLOCK_LEVEL,
} from '@labrute/core';
import { WarningAmber } from '@mui/icons-material';
import {
  Box, LinearProgress, Stack, Typography,
} from '@mui/material';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { BrutePlaqueButton } from './BrutePlaqueButton';

type CellDivineSkillsTrayProps = {
  brute: CalculatedBrute;
  onOpenAltar: () => void;
};

/**
 * Clean single Pantheon plaque button on the Cell (no lightning icon, no redundant God-State box).
 * Shows the Fallen God recovery ritual progress only when inactive >= 14 days.
 */
export const CellDivineSkillsTray = ({
  brute,
  onOpenAltar,
}: CellDivineSkillsTrayProps) => {
  const { t } = useTranslation();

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
    </Stack>
  );
};
