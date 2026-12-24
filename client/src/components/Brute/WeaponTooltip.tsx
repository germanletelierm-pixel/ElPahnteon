import {
  BARE_HANDS_DAMAGE,
  BASE_FIGHTER_STATS,
  getWeaponScaledStat,
  TieredNumberKeysOf,
  Weapon,
} from '@labrute/core';
import {
  Box, Chip, Divider, Stack, Tooltip, TooltipProps,
} from '@mui/material';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { FightModifier } from '@labrute/prisma';
import { useAuth } from '../../hooks/useAuth';
import { Text } from '../Text';
import { TierStar } from './TierStar';

type BonusStatKey = Exclude<TieredNumberKeysOf<Weapon>, 'damage' | 'toss' | 'tempo'>;

const BONUS_STATS: BonusStatKey[] = [
  'criticalChance',
  'criticalDamage',
  'combo',
  'evasion',
  'block',
  'accuracy',
  'disarm',
  'reversal',
  'dexterity',
  'deflect',
];

export type WeaponTooltipProps = Omit<TooltipProps, 'title'> & {
  weapon?: Weapon | null;
  bareHands?: boolean;
  tier?: number;
  ascended?: boolean;
  random?: boolean;
}

export const WeaponTooltip = ({
  weapon,
  tier = 1,
  bareHands,
  ascended = false,
  random = false,
  children,
  ...rest
}: WeaponTooltipProps) => {
  const { t } = useTranslation();
  const { modifiers } = useAuth();

  const chaos = useMemo(() => !!modifiers[FightModifier.chaos], [modifiers]);

  const tieredWeapon = useMemo(() => (weapon ? ({
    ...weapon,
    tier,
  }) : undefined), [weapon, tier]);

  // Single clean damage & speed values for the displayed tier (no [a/b/c] brackets).
  const damageValue = useMemo(() => (tieredWeapon
    ? getWeaponScaledStat(chaos, tieredWeapon, 'damage')
    : BARE_HANDS_DAMAGE), [chaos, tieredWeapon]);

  const speedPercent = useMemo(() => Math.round(
    (BASE_FIGHTER_STATS.tempo
      / (tieredWeapon ? getWeaponScaledStat(chaos, tieredWeapon, 'tempo', 2) : BASE_FIGHTER_STATS.tempo)) * 100,
  ), [chaos, tieredWeapon]);

  const bonusEntries = useMemo(() => BONUS_STATS.flatMap((stat) => {
    const rawValue = tieredWeapon
      ? getWeaponScaledStat(chaos, tieredWeapon, stat, 2)
      : BASE_FIGHTER_STATS[stat];

    const percentValue = Math.round(rawValue * 100);

    if (percentValue === 0) {
      return [];
    }

    return [{
      stat,
      percentValue,
    }];
  }), [chaos, tieredWeapon]);

  return (
    <Tooltip
      {...rest}
      title={(weapon || bareHands) ? (
        <Box sx={{ color: '#2B180E' }}>
          <Box sx={{
            textAlign: 'center',
            mb: 0.75,
          }}>
            {tier > 1 && (
              <Box sx={{ mb: 0.25 }}>
                {Array.from({ length: tier - 1 }).map((_, index) => (
                  <TierStar key={index} />
                ))}
              </Box>
            )}
            <Box sx={{
              display: 'flex',
              gap: 0.5,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Text
                bold
                sx={{
                  color: '#2B180E',
                  fontSize: 16,
                  fontWeight: 800,
                  lineHeight: 1.2,
                }}
              >
                {weapon ? t(weapon.name) : t('bareHands')}
              </Text>
              {ascended && (
                <Box
                  component="img"
                  src="/images/ear.gif"
                  sx={{
                    width: 16,
                    height: 16,
                  }}
                />
              )}
            </Box>
            {weapon && (
              <Box
                component="img"
                src={`/images/weapons/${weapon.name}.png`}
                alt={weapon.name}
                sx={{
                  display: 'inline-block',
                  mt: 0.5,
                  maxHeight: 54,
                  maxWidth: 110,
                  objectFit: 'contain',
                  filter: 'drop-shadow(1px 2px 1px rgba(43, 24, 14, 0.35))',
                }}
              />
            )}
          </Box>

          {/* Simple style tags */}
          {weapon && weapon.types.length > 0 && (
            <Stack
              direction="row"
              justifyContent="center"
              flexWrap="wrap"
              gap={0.5}
              sx={{ mb: 1 }}
            >
              {weapon.types.map((type) => (
                <Chip
                  key={type}
                  size="small"
                  label={t(`pantheon.weaponStyle.${type}`)}
                  sx={{
                    height: 20,
                    bgcolor: '#EAD39C',
                    border: '1px solid #8C6239',
                    color: '#2B180E',
                    fontSize: 11,
                    fontWeight: 700,
                    '& .MuiChip-label': {
                      px: 0.75,
                    },
                  }}
                />
              ))}
            </Stack>
          )}

          {/* Clean Damage & Speed summary */}
          <Box sx={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 0.75,
            mb: bonusEntries.length > 0 ? 1 : 0,
          }}>
            <Box sx={{
              bgcolor: '#EAD39C',
              border: '1px solid #8C6239',
              borderRadius: 1,
              py: 0.5,
              px: 0.75,
              textAlign: 'center',
            }}>
              <Text sx={{
                fontSize: 10,
                fontWeight: 700,
                color: '#5A3E28',
                textTransform: 'uppercase',
              }}>
                {t('pantheon.weaponStat.damage')}
              </Text>
              <Text sx={{
                fontSize: 16,
                fontWeight: 800,
                color: '#2B180E',
                lineHeight: 1.1,
              }}>
                {damageValue}
              </Text>
            </Box>
            <Box sx={{
              bgcolor: '#EAD39C',
              border: '1px solid #8C6239',
              borderRadius: 1,
              py: 0.5,
              px: 0.75,
              textAlign: 'center',
            }}>
              <Text sx={{
                fontSize: 10,
                fontWeight: 700,
                color: '#5A3E28',
                textTransform: 'uppercase',
              }}>
                {t('pantheon.weaponStat.hitSpeed')}
              </Text>
              <Text sx={{
                fontSize: 16,
                fontWeight: 800,
                color: '#2B180E',
                lineHeight: 1.1,
              }}>
                {speedPercent}%
              </Text>
            </Box>
          </Box>

          {/* Clean real combat bonuses */}
          {bonusEntries.length > 0 && (
            <>
              <Divider sx={{
                borderColor: '#8C6239',
                opacity: 0.5,
                mb: 0.75,
              }} />
              <Stack spacing={0.25}>
                {bonusEntries.map(({ stat, percentValue }) => {
                  const positive = percentValue > 0;

                  return (
                    <Text
                      key={stat}
                      sx={{
                        fontSize: 12,
                        fontWeight: 700,
                        lineHeight: 1.25,
                        color: positive ? '#1B5E20' : '#8B1E1E',
                      }}
                    >
                      {positive ? `+${percentValue}%` : `${percentValue}%`} {t(`pantheon.weaponStat.${stat}`)}
                    </Text>
                  );
                })}
              </Stack>
            </>
          )}

          {ascended && (
            <Text sx={{
              display: 'block',
              color: '#5A3E28',
              fontSize: 11,
              pt: 0.75,
              lineHeight: 1.2,
            }}>
              {t('perk.ascended.weapon')} {t('perk.ascended.desc')}
            </Text>
          )}
          {random && (
            <Text sx={{
              display: 'block',
              color: '#5A3E28',
              fontSize: 11,
              pt: 0.75,
              lineHeight: 1.2,
            }}>
              {t('perk.random.weapon')} {t('perk.random.desc')}
            </Text>
          )}
        </Box>
      ) : ''}
      componentsProps={{
        tooltip: {
          sx: {
            minHeight: 68,
            bgcolor: '#F6E7C1',
            color: '#2B180E',
            border: '2px solid #5C3A21',
            borderRadius: 1.5,
            boxShadow: '0 8px 20px rgba(30, 15, 5, 0.45)',
            p: 1.25,
          },
        },
        popper: { sx: { width: 250 } },
      }}
    >
      {children}
    </Tooltip>
  );
};
