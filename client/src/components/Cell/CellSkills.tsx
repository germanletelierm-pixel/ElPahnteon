import {
  getCalculatedBrute,
  PANTHEON_SKILL_MAX_LEVEL,
  skillList,
} from '@labrute/core';
import { SkillName } from '@labrute/prisma';
import {
  Box, Grid, PaperProps, useTheme,
} from '@mui/material';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAlert } from '../../hooks/useAlert';
import { useAuth } from '../../hooks/useAuth';
import { useBrute } from '../../hooks/useBrute';
import { useConfirm } from '../../hooks/useConfirm';
import { useServer } from '../../hooks/useServer';
import { BrutePlaqueButton } from '../../pantheon/BrutePlaqueButton';
import { SkillUpgradeDialog } from '../../pantheon/SkillUpgradeDialog';
import { catchError } from '../../utils/catchError';
import { PerkColor } from '../../utils/StatColor';
import { SkillTooltip } from '../Brute/SkillTooltip';
import { SkillIcon } from '../SkillIcon';

export const CellSkills = ({
  sx,
  selectCallback,
  hoverSelectAscend = false,
  selectedSkill = null,
  ...props
}: PaperProps & {
  selectCallback?: (skill: SkillName) => void,
  hoverSelectAscend?: boolean,
  selectedSkill?: SkillName | null,
}) => {
  const { t } = useTranslation();

  const {
    brute, owner, updateBrute,
  } = useBrute();

  const { modifiers, updateData } = useAuth();
  const Server = useServer();
  const Alert = useAlert();
  const Confirm = useConfirm();
  const theme = useTheme();

  const [hoveredSkill, setHoveredSkill] = useState<SkillName | null>(null);
  const [upgradeSkill, setUpgradeSkill] = useState<SkillName | null>(null);
  const [resetting, setResetting] = useState(false);

  const randomSkill = useMemo(
    () => (brute && !hoverSelectAscend ? brute.randomSkill : null),
    [brute, hoverSelectAscend],
  );

  const hasUpgradedSkill = useMemo(
    () => Boolean(
      brute && skillList.some((skill) => (brute.skills[skill.name] ?? 0) > 1),
    ),
    [brute],
  );

  const getFilter = (skill: SkillName) => {
    let filter = '';

    if (randomSkill === skill) {
      filter += ` drop-shadow(0 2px 0 ${PerkColor.Random}) drop-shadow(2px 0 0 ${PerkColor.Random}) drop-shadow(0 -2px 0 ${PerkColor.Random}) drop-shadow(-2px 0 0 ${PerkColor.Random})`;
    }

    if (brute?.ascendedSkills.includes(skill)
      || selectedSkill === skill
      || (hoverSelectAscend && hoveredSkill === skill && brute?.skills[skill])) {
      filter += ` drop-shadow(0 2px 0 ${PerkColor.Ascended}) drop-shadow(2px 0 0 ${PerkColor.Ascended}) drop-shadow(0 -2px 0 ${PerkColor.Ascended}) drop-shadow(-2px 0 0 ${PerkColor.Ascended})`;
    }

    return `${filter} drop-shadow(0px 2px 2px ${theme.palette.border.outer})`;
  };

  const canOpenUpgrade = selectCallback === undefined && Boolean(owner);

  const handleResetAllSkills = () => {
    if (!brute || resetting) {
      return;
    }

    Confirm.open(
      t('pantheon.skills.resetAllTitle'),
      t('pantheon.skills.resetAllConfirm'),
      () => {
        setResetting(true);

        Server.Pantheon.resetSkills(brute.name).then((response) => {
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
            t('pantheon.skills.resetAllSuccess', { count: response.resetCount }),
          );
        }).catch(catchError(Alert)).finally(() => {
          setResetting(false);
        });
      },
    );
  };

  const onSkillClick = (clicked: SkillName) => () => {
    const skillLevel = brute?.skills[clicked] ?? 0;

    if (!skillLevel) {
      return;
    }

    if (selectCallback !== undefined) {
      selectCallback(clicked);

      return;
    }

    if (owner) {
      setUpgradeSkill(clicked);
    }
  };

  return brute && (
    <>
      <Grid container spacing={1} sx={{
        pt: 1,
        ...sx,
      }} {...props}>
        {skillList.map((skill) => {
          const skillLevel = brute.skills[skill.name] ?? 0;
          const hasSkill = skillLevel > 0;

          const canUpgradeThis = canOpenUpgrade
            && hasSkill
            && skillLevel < PANTHEON_SKILL_MAX_LEVEL;

          return (
            <Grid
              item
              xs={12 / 7}
              key={skill.name}
              sx={{
                opacity: hasSkill
                  ? 1
                  : 0.4,
                position: 'relative',
              }}
              onClick={onSkillClick(skill.name)}
              onMouseEnter={() => setHoveredSkill(skill.name)}
              onMouseLeave={() => setHoveredSkill(null)}
            >
              <SkillTooltip
                skill={skill}
                tier={skillLevel || 1}
                ascended={brute.ascendedSkills.includes(skill.name)}
                random={randomSkill === skill.name}
                canUpgrade={canUpgradeThis}
              >
                <Box sx={{ position: 'relative' }}>
                  <SkillIcon
                    skill={skill.name}
                    tier={skillLevel || 1}
                    sx={{
                      filter: getFilter(skill.name),
                      cursor: (hoverSelectAscend && hasSkill) || (canOpenUpgrade && hasSkill)
                        ? 'pointer'
                        : 'default',
                      transition: 'filter 0.3s',
                    }}
                  />
                  {hasSkill && skillLevel >= 2 && (
                    <Box
                      aria-hidden="true"
                      sx={{
                        position: 'absolute',
                        right: -2,
                        bottom: 1,
                        minWidth: 14,
                        height: 14,
                        px: 0.3,
                        borderRadius: '4px',
                        bgcolor: skillLevel >= 3 ? '#3E2723' : '#5C3A21',
                        color: skillLevel >= 3 ? '#FFD54F' : '#FFF8E7',
                        border: `1px solid ${skillLevel >= 3 ? '#FFD54F' : '#D9C28E'}`,
                        fontSize: 9.5,
                        fontWeight: 900,
                        lineHeight: '12px',
                        textAlign: 'center',
                        pointerEvents: 'none',
                      }}
                    >
                      {skillLevel}
                    </Box>
                  )}
                </Box>
              </SkillTooltip>
            </Grid>
          );
        })}
      </Grid>
      {canOpenUpgrade && hasUpgradedSkill && (
        <Box sx={{
          mt: 1.25,
          display: 'flex',
          justifyContent: 'center',
        }}>
          <BrutePlaqueButton
            variant="leather"
            size="sm"
            disabled={resetting}
            onClick={handleResetAllSkills}
          >
            {t('pantheon.skills.resetAllBtn')}
          </BrutePlaqueButton>
        </Box>
      )}
      <SkillUpgradeDialog
        open={Boolean(upgradeSkill)}
        onClose={() => setUpgradeSkill(null)}
        skillName={upgradeSkill}
        currentLevel={upgradeSkill ? (brute.skills[upgradeSkill] ?? 1) : 1}
      />
    </>
  );
};
