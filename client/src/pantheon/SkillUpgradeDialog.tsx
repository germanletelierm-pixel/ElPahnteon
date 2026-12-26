import {
  clampSkillLevel,
  getCalculatedBrute,
  getPantheonExtraSkillBonusLine,
  getSkillUpgradeGoldCost,
  PANTHEON_SKILL_MAX_LEVEL,
  skills,
} from '@labrute/core';
import type { SkillName } from '@labrute/prisma';
import {
  ArrowForward, Close, Star,
} from '@mui/icons-material';
import {
  Box, Chip, Dialog, IconButton, Stack, Typography,
} from '@mui/material';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SkillIcon } from '../components/SkillIcon';
import { useAlert } from '../hooks/useAlert';
import { useAuth } from '../hooks/useAuth';
import { useBrute } from '../hooks/useBrute';
import { useConfirm } from '../hooks/useConfirm';
import { useLanguage } from '../hooks/useLanguage';
import { useServer } from '../hooks/useServer';
import { catchError } from '../utils/catchError';
import { BrutePlaqueButton } from './BrutePlaqueButton';
import { PANTHEON_COLORS } from './pantheonUiTheme';

type SkillUpgradeDialogProps = {
  open: boolean;
  onClose: () => void;
  skillName: SkillName | null;
  currentLevel: number;
};

export const SkillUpgradeDialog = ({
  open,
  onClose,
  skillName,
  currentLevel,
}: SkillUpgradeDialogProps) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const localeKey = language === 'es' ? 'es' : 'en';
  const Server = useServer();
  const Alert = useAlert();
  const Confirm = useConfirm();
  const { brute, updateBrute } = useBrute();
  const { modifiers, updateData } = useAuth();
  const [busy, setBusy] = useState(false);

  if (!skillName || !brute) {
    return null;
  }

  const skill = skills[skillName];
  const clamped = clampSkillLevel(currentLevel);
  const isMax = clamped >= PANTHEON_SKILL_MAX_LEVEL;
  const nextLevel = Math.min(PANTHEON_SKILL_MAX_LEVEL, clamped + 1);
  const goldCost = getSkillUpgradeGoldCost(skillName, clamped);
  const currentBonus = getPantheonExtraSkillBonusLine(skillName, clamped, localeKey);
  const nextBonus = !isMax ? getPantheonExtraSkillBonusLine(skillName, nextLevel, localeKey) : null;

  const handleUpgrade = async () => {
    if (busy || isMax) {
      return;
    }

    setBusy(true);

    try {
      const response = await Server.Pantheon.upgradeSkill(brute.name, skillName);
      const calculated = getCalculatedBrute(response.brute, modifiers);

      updateBrute(calculated);
      updateData((prev) => (prev ? {
        ...prev,
        gold: response.userGold,
        brutes: prev.brutes.map((b) => (b.id === brute.id ? {
          ...b,
          ...calculated,
        } : b)),
      } : null));

      Alert.open(
        'success',
        t('pantheon.skills.upgradeSuccess', {
          skill: t(skillName),
          level: response.level,
          max: PANTHEON_SKILL_MAX_LEVEL,
        }),
      );

      if (response.level >= PANTHEON_SKILL_MAX_LEVEL) {
        onClose();
      }
    } catch (error) {
      catchError(Alert, error);
    } finally {
      setBusy(false);
    }
  };

  const handleResetSingle = () => {
    if (busy || clamped <= 1) {
      return;
    }

    Confirm.open(
      t('pantheon.skills.resetSingleTitle'),
      t('pantheon.skills.resetSingleConfirm', { skill: t(skillName) }),
      () => {
        setBusy(true);

        Server.Pantheon.resetSkills(brute.name, skillName).then((response) => {
          const calculated = getCalculatedBrute(response.brute, modifiers);

          updateBrute(calculated);
          updateData((prev) => (prev ? {
            ...prev,
            gold: response.userGold,
            brutes: prev.brutes.map((b) => (b.id === brute.id ? {
              ...b,
              ...calculated,
            } : b)),
          } : null));

          Alert.open(
            'success',
            t('pantheon.skills.resetSingleSuccess', { skill: t(skillName) }),
          );
        }).catch(catchError(Alert)).finally(() => {
          setBusy(false);
        });
      },
    );
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{
        sx: {
          bgcolor: PANTHEON_COLORS.parchment,
          border: `3px solid ${PANTHEON_COLORS.wood}`,
          boxShadow: '0 14px 36px rgba(30, 15, 5, 0.6)',
          borderRadius: 2,
          overflow: 'hidden',
        },
      }}
    >
      {/* Header */}
      <Box sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        px: 2,
        py: 1.25,
        bgcolor: PANTHEON_COLORS.wood,
        borderBottom: `2px solid ${PANTHEON_COLORS.woodDark}`,
      }}>
        <Typography sx={{
          color: PANTHEON_COLORS.headerText,
          fontWeight: 900,
          fontSize: 16.5,
        }}>
          {t('pantheon.skills.dialogTitle')}
        </Typography>
        <IconButton
          size="small"
          onClick={onClose}
          sx={{ color: PANTHEON_COLORS.headerText }}
        >
          <Close fontSize="small" />
        </IconButton>
      </Box>

      {/* Body */}
      <Box sx={{
        p: 2,
        color: PANTHEON_COLORS.textPrimary,
      }}>
        <Stack direction="row" spacing={1.5} alignItems="center" mb={1.5}>
          <SkillIcon
            skill={skill.name}
            tier={clamped}
            sx={{
              width: 58,
              height: 58,
              borderRadius: 1.5,
              border: `2px solid ${PANTHEON_COLORS.wood}`,
              flexShrink: 0,
            }}
          />
          <Box sx={{ flex: 1 }}>
            <Typography sx={{
              fontWeight: 900,
              fontSize: 17,
              color: PANTHEON_COLORS.textPrimary,
            }}>
              {t(skillName)}
            </Typography>
            <Typography sx={{
              fontSize: 12,
              fontWeight: 600,
              color: PANTHEON_COLORS.textSecondary,
              mt: 0.25,
            }}>
              {t(`${skillName}.desc`)}
            </Typography>
          </Box>
        </Stack>

        <Box sx={{
          p: 1.5,
          borderRadius: 1.5,
          bgcolor: PANTHEON_COLORS.slotBg,
          border: `1.5px solid ${PANTHEON_COLORS.slotBorder}`,
          mb: 2,
        }}>
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            justifyContent="center"
            mb={1}
          >
            <Chip
              size="small"
              label={t('pantheon.skills.levelBadge', {
                level: clamped,
                max: PANTHEON_SKILL_MAX_LEVEL,
              })}
              sx={{
                bgcolor: isMax ? '#3E2723' : '#7A4924',
                color: isMax ? '#FFD54F' : '#FFF8E7',
                fontWeight: 900,
              }}
            />
            {!isMax && (
              <>
                <ArrowForward sx={{
                  color: PANTHEON_COLORS.wood,
                  fontSize: 18,
                }} />
                <Chip
                  size="small"
                  icon={<Star sx={{
                    fontSize: '14px !important',
                    color: '#FFD54F !important',
                  }} />}
                  label={t('pantheon.skills.levelBadge', {
                    level: nextLevel,
                    max: PANTHEON_SKILL_MAX_LEVEL,
                  })}
                  sx={{
                    bgcolor: '#3E2723',
                    color: '#FFD54F',
                    border: '1px solid #D4A017',
                    fontWeight: 900,
                  }}
                />
              </>
            )}
          </Stack>

          {currentBonus && (
            <Typography sx={{
              fontSize: 12,
              fontWeight: 700,
              color: PANTHEON_COLORS.textSecondary,
              textAlign: 'center',
            }}>
              {`${t('pantheon.skills.currentEffect')}: ${currentBonus}`}
            </Typography>
          )}
          {!isMax && nextBonus && (
            <Typography sx={{
              fontSize: 12.5,
              fontWeight: 900,
              color: '#1E6B27',
              textAlign: 'center',
              mt: 0.4,
            }}>
              {`${t('pantheon.skills.nextEffect')}: ${nextBonus}`}
            </Typography>
          )}
          {isMax && (
            <Typography sx={{
              fontSize: 13,
              fontWeight: 900,
              color: '#8B5A00',
              textAlign: 'center',
              mt: 0.4,
            }}>
              {t('pantheon.skills.maxReached')}
            </Typography>
          )}
        </Box>

        <Stack direction="row" spacing={1.25} justifyContent="flex-end" flexWrap="wrap">
          {clamped > 1 && (
            <BrutePlaqueButton
              variant="forge"
              size="sm"
              disabled={busy}
              onClick={handleResetSingle}
            >
              {t('pantheon.skills.resetSingleBtn')}
            </BrutePlaqueButton>
          )}
          <BrutePlaqueButton
            variant="parchment"
            size="sm"
            onClick={onClose}
          >
            {t('pantheon.close')}
          </BrutePlaqueButton>
          {!isMax && (
            <BrutePlaqueButton
              variant="divine"
              size="sm"
              disabled={busy}
              onClick={() => {
                void handleUpgrade();
              }}
            >
              {t('pantheon.skills.upgradeBtn', {
                level: nextLevel,
                max: PANTHEON_SKILL_MAX_LEVEL,
                cost: goldCost,
              })}
            </BrutePlaqueButton>
          )}
        </Stack>
      </Box>
    </Dialog>
  );
};
