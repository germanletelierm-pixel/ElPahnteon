import {
  clampSkillLevel,
  entries,
  ExtraTieredSkillData,
  FightStat,
  getPantheonExtraSkillBonusLine,
  getPantheonPositiveSkillModifiers,
  getScaledStat,
  getSkillUpgradeGoldCost,
  PANTHEON_SKILL_MAX_LEVEL,
  Skill,
} from '@labrute/core';
import {
  Box, Chip, Divider, Tooltip, TooltipProps, Typography,
} from '@mui/material';
import React, { Fragment, useMemo } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import { PANTHEON_COLORS } from '../../pantheon/pantheonUiTheme';
import { StatColor } from '../../utils/StatColor';
import { Text } from '../Text';
import { FightModifier } from '@labrute/prisma';
import { SkillIcon } from '../SkillIcon';

// Describe sabotage + Distinguish regen from bandage
const statName = (stat: FightStat) => {
  if (stat === 'sabotage') {
    return 'sabotageStat';
  }

  if (stat === 'regeneration') {
    return 'regenerationStat';
  }

  return stat;
};

const formatSingleSkillStat = ({
  chaos,
  skill,
  type,
  stat,
  values,
  tier,
}: {
  chaos: boolean;
  skill: Skill['name'];
  type: 'flat' | 'percent';
  stat: FightStat;
  values: number[];
  tier: number;
}): string => {
  const index = Math.max(0, Math.min(values.length - 1, tier - 1));
  const raw = values[index] ?? values[0] ?? 0;
  const sign = raw < 0 ? '-' : '+';
  const absVal = Math.abs(raw);

  if (type === 'flat') {
    const scaled = getScaledStat({
      chaos,
      skill,
      type,
      stat,
      value: absVal,
    });

    return `${sign}${scaled}`;
  }

  const scaledPct = (
    getScaledStat({
      chaos,
      skill,
      type,
      stat,
      value: absVal,
      precision: 2,
    }) * 100
  ).toFixed(0);

  return `${sign}${scaledPct}%`;
};

const formatSingleExtraStat = (skill: Skill['name'], tier: number): string => {
  const extraData = ExtraTieredSkillData[skill];

  if (!extraData) {
    return '';
  }

  const index = Math.max(0, Math.min(extraData.length - 1, tier - 1));
  const raw = extraData[index] ?? extraData[0] ?? 0;

  if (raw > -1 && raw < 1) {
    return `${(raw * 100).toFixed(0)}%`;
  }

  return String(raw);
};

export type SkillTooltipProps = Omit<TooltipProps, 'title'> & {
  skill?: Skill | null;
  tier?: number;
  ascended?: boolean;
  random?: boolean;
  canUpgrade?: boolean;
};

export const SkillTooltip = ({
  skill,
  tier = 1,
  ascended = false,
  random = false,
  canUpgrade = false,
  children,
  ...rest
}: SkillTooltipProps) => {
  const { t, i18n } = useTranslation();
  const { language } = useLanguage();
  const { modifiers } = useAuth();

  const chaos = useMemo(() => !!modifiers[FightModifier.chaos], [modifiers]);
  const clampedTier = clampSkillLevel(tier);
  const localeKey = language === 'es' ? 'es' : 'en';

  const extraBonusLine = skill
    ? getPantheonExtraSkillBonusLine(skill.name, clampedTier, localeKey)
    : null;

  const nextCost = skill && canUpgrade && clampedTier < PANTHEON_SKILL_MAX_LEVEL
    ? getSkillUpgradeGoldCost(skill.name, clampedTier)
    : 0;

  const singleUses = skill?.uses
    ? skill.uses[Math.max(0, Math.min(skill.uses.length - 1, clampedTier - 1))] ?? skill.uses[0]
    : undefined;

  return (
    <Tooltip
      {...rest}
      title={skill ? (
        <Box sx={{ color: PANTHEON_COLORS.textPrimary }}>
          <Box sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            mb: 0.75,
          }}>
            <SkillIcon
              skill={skill.name}
              tier={clampedTier}
              sx={{
                width: 48,
                height: 48,
                flexShrink: 0,
                borderRadius: 1,
                border: `1.5px solid ${PANTHEON_COLORS.wood}`,
              }}
            />
            <Box sx={{
              flex: 1,
              minWidth: 0,
            }}>
              <Box sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 0.5,
                flexWrap: 'wrap',
              }}>
                <Text bold h5 sx={{
                  color: PANTHEON_COLORS.textPrimary,
                  lineHeight: 1.15,
                  fontSize: 15,
                }}>
                  {t(skill.name)}
                </Text>
                {ascended && (
                  <Box component="img" sx={{
                    width: 15,
                    height: 15,
                  }} src="/images/ear.gif" />
                )}
              </Box>
              <Chip
                size="small"
                label={t('pantheon.skills.levelBadge', {
                  level: clampedTier,
                  max: PANTHEON_SKILL_MAX_LEVEL,
                })}
                sx={{
                  mt: 0.35,
                  height: 19,
                  fontSize: 10.5,
                  fontWeight: 900,
                  bgcolor: clampedTier >= PANTHEON_SKILL_MAX_LEVEL ? '#3E2723' : '#7A4924',
                  color: clampedTier >= PANTHEON_SKILL_MAX_LEVEL ? '#FFD54F' : '#FFF8E7',
                  border: `1px solid ${clampedTier >= PANTHEON_SKILL_MAX_LEVEL ? '#FFD54F' : '#3D220E'}`,
                }}
              />
            </Box>
          </Box>
          <Divider sx={{ borderColor: 'rgba(92, 58, 33, 0.32)' }} />
          <Text sx={{
            mt: 0.85,
            mb: 0.65,
            fontSize: 12,
            color: PANTHEON_COLORS.textSecondary,
            lineHeight: 1.35,
          }}>
            {t(`${skill.name}.desc`)}
          </Text>
          {entries(getPantheonPositiveSkillModifiers(skill.name)).map(([stat, modifier]) => (
            <Fragment key={stat}>
              {!!modifier.flat && (
                <Text bold subtitle2 sx={{
                  color: StatColor[stat] ?? PANTHEON_COLORS.textPrimary,
                  lineHeight: 1.25,
                  fontSize: 12,
                }}>
                  {formatSingleSkillStat({
                    chaos,
                    skill: skill.name,
                    type: 'flat',
                    stat,
                    values: modifier.flat,
                    tier: clampedTier,
                  })}
                  <Box component="img" sx={{
                    width: 11,
                    height: 11,
                    mx: 0.5,
                    verticalAlign: 'middle',
                  }} src={`/images/stats/${stat}.webp`} />
                  {modifier.opponent ? t(`opponent-${stat}`) : t(statName(stat))}
                  {(typeof modifier.weaponType !== 'undefined') && ` (${modifier.weaponType ? t('weaponType', { type: t(modifier.weaponType) }) : t('noWeaponType')})`}
                  {modifier.details && ` ${t(modifier.details)}`}
                </Text>
              )}
              {!!modifier.percent && (
                <Text bold subtitle2 sx={{
                  color: StatColor[stat] ?? PANTHEON_COLORS.textPrimary,
                  lineHeight: 1.25,
                  fontSize: 12,
                }}>
                  {formatSingleSkillStat({
                    chaos,
                    skill: skill.name,
                    type: 'percent',
                    stat,
                    values: modifier.percent,
                    tier: clampedTier,
                  })}
                  <Box component="img" sx={{
                    width: 11,
                    height: 11,
                    mx: 0.5,
                    verticalAlign: 'middle',
                  }} src={`/images/stats/${stat}.webp`} />
                  {modifier.opponent ? t(`opponent-${stat}`) : t(statName(stat))}
                  {(typeof modifier.weaponType !== 'undefined') && ` (${modifier.weaponType ? t('weaponType', { type: t(modifier.weaponType) }) : t('noWeaponType')})`}
                  {modifier.details && ` ${t(modifier.details)}`}
                </Text>
              )}
            </Fragment>
          ))}
          {extraBonusLine && (
            <Typography sx={{
              mt: 0.45,
              fontSize: 11.5,
              fontWeight: 800,
              color: '#1E6B27',
              lineHeight: 1.3,
            }}>
              {extraBonusLine}
            </Typography>
          )}
          {i18n.exists(`${skill.name}.effect`) && (
            <Text bold sx={{
              fontSize: 12,
              mt: 0.45,
              color: '#8B1E1E',
              lineHeight: 1.3,
            }}>
              <Trans
                i18nKey={`${skill.name}.effect`}
                components={{
                  uses: <span>{singleUses ?? ''}</span>,
                  stats: <span>{formatSingleExtraStat(skill.name, clampedTier)}</span>,
                }}
              />
            </Text>
          )}
          {skill.uses && !skill.canReload && (
            <Text bold sx={{
              fontSize: 11,
              mt: 0.4,
              color: '#8A4B08',
            }}>
              {t('skill.notReloadable')}
            </Text>
          )}
          {ascended && (
            <Text caption sx={{
              display: 'block',
              color: PANTHEON_COLORS.textSecondary,
              m: 0,
              mt: 0.35,
              p: 0,
              lineHeight: 1.15,
            }}>
              {t('perk.ascended.skill')} {t('perk.ascended.desc')}
            </Text>
          )}
          {random && (
            <Text caption sx={{
              display: 'block',
              color: PANTHEON_COLORS.textSecondary,
              m: 0,
              mt: 0.35,
              p: 0,
              lineHeight: 1.15,
            }}>
              {t('perk.random.skill')} {t('perk.random.desc')}
            </Text>
          )}
          {canUpgrade && clampedTier < PANTHEON_SKILL_MAX_LEVEL && (
            <Box sx={{
              mt: 0.75,
              pt: 0.55,
              borderTop: '1px dashed rgba(92, 58, 33, 0.35)',
              color: '#7A4924',
              fontSize: 11,
              fontWeight: 900,
              textAlign: 'center',
            }}>
              {t('pantheon.skills.clickToUpgrade', {
                level: clampedTier + 1,
                max: PANTHEON_SKILL_MAX_LEVEL,
                cost: nextCost,
              })}
            </Box>
          )}
        </Box>
      ) : ''}
      componentsProps={{
        tooltip: {
          sx: {
            bgcolor: PANTHEON_COLORS.parchment,
            color: PANTHEON_COLORS.textPrimary,
            border: `2px solid ${PANTHEON_COLORS.wood}`,
            boxShadow: '0 8px 20px rgba(30, 15, 5, 0.45)',
            p: 1.25,
            minHeight: 68,
            borderRadius: 1.5,
          },
        },
        popper: { sx: { width: 268 } },
      }}
    >
      {children}
    </Tooltip>
  );
};
