import {
  aggregatePantheonGodBonuses,
  CalculatedBrute,
  getGodProgressLevelsMap,
  getGodUnlockedNodesMap,
  getTotalDivinePointsForLevel,
  PANTHEON_FALLEN_GOD_RITUAL_WINS,
  PANTHEON_GOD_UNLOCK_LEVEL,
  PantheonDivineSkillTier,
} from '@labrute/core';
import type { GodName } from '@labrute/prisma';
import {
  AutoAwesome, Bolt, LocalFireDepartment, Shield, Spa,
  WarningAmber, WaterDrop, WbSunny, Whatshot,
} from '@mui/icons-material';
import {
  Box, Button, LinearProgress, Stack, Tooltip, Typography,
} from '@mui/material';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../hooks/useLanguage';
import { PANTHEON_COLORS, PANTHEON_UI } from './pantheonUiTheme';

const TIER_STYLES: Record<PantheonDivineSkillTier, {
  border: string;
  bg: string;
  glow: string;
  color: string;
}> = {
  blue: {
    border: '#1E88E5',
    bg: '#1565C0',
    glow: '0 0 8px rgba(30, 136, 229, 0.5)',
    color: '#E3F2FD',
  },
  red: {
    border: '#EF5350',
    bg: '#C62828',
    glow: '0 0 8px rgba(211, 47, 47, 0.5)',
    color: '#FFEBEE',
  },
  gold: {
    border: '#FFD700',
    bg: '#B8860B',
    glow: '0 0 10px rgba(255, 215, 0, 0.65)',
    color: '#FFF8E1',
  },
};

const GodMedalGlyph = ({ god }: { god: GodName }) => {
  switch (god) {
    case 'zeus':
      return <Bolt sx={{ fontSize: 20 }} />;
    case 'ares':
      return <Whatshot sx={{ fontSize: 20 }} />;
    case 'gaia':
      return <Spa sx={{ fontSize: 20 }} />;
    case 'apollo':
      return <WbSunny sx={{ fontSize: 20 }} />;
    case 'hades':
      return <LocalFireDepartment sx={{ fontSize: 20 }} />;
    case 'athena':
      return <Shield sx={{ fontSize: 20 }} />;
    case 'poseidon':
      return <WaterDrop sx={{ fontSize: 20 }} />;
  }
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

  const groupedByTier = useMemo(() => ({
    blue: aggregated.unlockedSkills.filter((skill) => skill.tier === 'blue'),
    red: aggregated.unlockedSkills.filter((skill) => skill.tier === 'red'),
    gold: aggregated.unlockedSkills.filter((skill) => skill.tier === 'gold'),
  }), [aggregated.unlockedSkills]);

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
              p: 0.75,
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
              fontSize: 10.5,
              textTransform: 'uppercase',
            }}>
              {t('pantheon.gods.divineArmorActive')}
            </Typography>
            <Typography sx={{
              color: '#2B180E',
              fontWeight: 900,
              fontSize: 12,
            }}>
              {aggregated.activeSupreme.name[localeKey]}
            </Typography>
          </Box>
        </Tooltip>
      )}

      {/* Compact Square Medals grouped by Blue / Red / Gold */}
      {aggregated.unlockedSkills.length > 0 ? (
        <Stack spacing={0.75}>
          {(['blue', 'red', 'gold'] as const).map((tier) => {
            const list = groupedByTier[tier];

            if (list.length === 0) {
              return null;
            }

            const style = TIER_STYLES[tier];

            return (
              <Stack
                key={tier}
                direction="row"
                flexWrap="wrap"
                gap={0.6}
                justifyContent="center"
              >
                {list.map((skill) => (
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
                    <Box
                      onClick={onOpenAltar}
                      sx={{
                        width: 36,
                        height: 36,
                        borderRadius: '8px',
                        bgcolor: style.bg,
                        border: `2px solid ${style.border}`,
                        boxShadow: style.glow,
                        color: style.color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        transition: 'transform 120ms ease',
                        '&:hover': { transform: 'scale(1.12)' },
                      }}
                    >
                      <GodMedalGlyph god={skill.god} />
                    </Box>
                  </Tooltip>
                ))}
              </Stack>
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
