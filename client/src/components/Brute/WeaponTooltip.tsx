import {
  BARE_HANDS_DAMAGE,
  BASE_FIGHTER_STATS,
  canBruteEquipRarity,
  formatWeaponRarityPassiveLines,
  getPantheonWeaponRarity,
  getScaledWeaponBaseDamage,
  getWeaponRarityPassiveBonuses,
  getWeaponScaledStat,
  scalePantheonWeaponStatModifier,
  Weapon,
} from '@labrute/core';
import {
  Box, Chip, Tooltip, TooltipProps,
} from '@mui/material';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { FightModifier } from '@labrute/prisma';
import { useAuth } from '../../hooks/useAuth';
import { useBrute } from '../../hooks/useBrute';
import { useLanguage } from '../../hooks/useLanguage';
import { Text } from '../Text';
import { TierStar } from './TierStar';

export type WeaponTooltipProps = Omit<TooltipProps, 'title'> & {
  weapon?: Weapon | null;
  bareHands?: boolean;
  tier?: number;
  ascended?: boolean;
  random?: boolean;
}

/**
 * Minimalist high-contrast weapon card: Name, Sprite, Rarity, Damage, Evasion, and Block only.
 */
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
  const { language } = useLanguage();
  const { modifiers } = useAuth();
  const { brute } = useBrute();
  const localeKey = language === 'es' ? 'es' : 'en';

  const chaos = useMemo(() => !!modifiers[FightModifier.chaos], [modifiers]);

  const tieredWeapon = useMemo(() => (weapon ? ({
    ...weapon,
    tier,
  }) : undefined), [weapon, tier]);

  const weaponItemMeta = useMemo(() => (weapon
    ? brute?.weaponItems?.find((entry) => entry.weapon === weapon.name)
    : undefined), [brute?.weaponItems, weapon]);

  const damageValue = useMemo(() => {
    const raw = tieredWeapon
      ? getWeaponScaledStat(chaos, tieredWeapon, 'damage')
      : BARE_HANDS_DAMAGE;

    if (!weapon || !weaponItemMeta) {
      return raw;
    }

    return getScaledWeaponBaseDamage(raw, weaponItemMeta.rarity, weaponItemMeta.forgeLevel);
  }, [chaos, tieredWeapon, weapon, weaponItemMeta]);

  const rarity = useMemo(() => (weapon
    ? getPantheonWeaponRarity(weapon.name, weaponItemMeta?.rarity)
    : null), [weapon, weaponItemMeta?.rarity]);

  const evasionPct = useMemo(() => {
    const raw = tieredWeapon
      ? getWeaponScaledStat(chaos, tieredWeapon, 'evasion', 2)
      : BASE_FIGHTER_STATS.evasion;

    const scaled = rarity ? scalePantheonWeaponStatModifier(raw, rarity.id) : raw;

    return Math.round(scaled * 100);
  }, [chaos, rarity, tieredWeapon]);

  const blockPct = useMemo(() => {
    const raw = tieredWeapon
      ? getWeaponScaledStat(chaos, tieredWeapon, 'block', 2)
      : BASE_FIGHTER_STATS.block;

    const scaled = rarity ? scalePantheonWeaponStatModifier(raw, rarity.id) : raw;

    return Math.round(scaled * 100);
  }, [chaos, rarity, tieredWeapon]);

  const passiveLines = useMemo(() => {
    if (!weapon || !rarity) {
      return [];
    }

    return formatWeaponRarityPassiveLines(
      getWeaponRarityPassiveBonuses(weapon.name, rarity.id),
      localeKey,
    );
  }, [localeKey, rarity, weapon]);

  const equipCheck = useMemo(() => {
    if (!rarity || !brute) {
      return {
        allowed: true,
        requiredLevel: 1,
        requiresGodState: false,
      };
    }

    return canBruteEquipRarity(rarity.id, brute);
  }, [brute, rarity]);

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
                {weapon
                  ? `${t(weapon.name)}${weaponItemMeta && weaponItemMeta.forgeLevel > 0
                    ? ` +${weaponItemMeta.forgeLevel}`
                    : ''}`
                  : t('bareHands')}
              </Text>
              {passiveLines.length > 0 && (
            <Box sx={{
              mt: 0.65,
              px: 0.75,
              py: 0.45,
              borderRadius: 1,
              bgcolor: '#FBF1D6',
              border: `1px solid ${rarity?.border ?? '#8C6239'}`,
              textAlign: 'center',
            }}>
              {passiveLines.map((line) => (
                <Text
                  key={line}
                  sx={{
                    display: 'block',
                    fontSize: 10.5,
                    fontWeight: 800,
                    color: rarity?.text ?? '#2B180E',
                  }}
                >
                  {`✦ ${line}`}
                </Text>
              ))}
            </Box>
              )}

          {rarity && rarity.penaltyMultiplier === 0 && (
            <Text sx={{
              display: 'block',
              color: '#14532D',
              fontSize: 10,
              fontWeight: 800,
              pt: 0.45,
              textAlign: 'center',
            }}>
              {t('pantheon.weaponStat.noPenalties')}
            </Text>
          )}

          {!equipCheck.allowed && (
            <Box sx={{
              mt: 0.5,
              px: 0.75,
              py: 0.35,
              borderRadius: 1,
              bgcolor: '#FEE2E2',
              border: '1px solid #DC2626',
              textAlign: 'center',
            }}>
              <Text sx={{
                fontSize: 10.5,
                fontWeight: 900,
                color: '#7F1D1D',
              }}>
                {equipCheck.requiresGodState
                  ? t('pantheon.rarityLock.godState')
                  : t('pantheon.rarityLock.level', { level: equipCheck.requiredLevel })}
              </Text>
            </Box>
          )}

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
            {rarity && (
              <Chip
                size="small"
                label={rarity.damageBonusPct > 0
                  ? `${rarity.label[localeKey]} (${t('pantheon.weaponStat.rarityBonus', { pct: rarity.damageBonusPct })})`
                  : rarity.label[localeKey]}
                sx={{
                  mt: 0.4,
                  height: 20,
                  bgcolor: rarity.bg,
                  border: `1.5px solid ${rarity.border}`,
                  color: rarity.text,
                  fontSize: 11,
                  fontWeight: 800,
                  '& .MuiChip-label': {
                    px: 0.75,
                  },
                }}
              />
            )}
            {weapon && (
              <Box
                component="img"
                src={`/images/weapons/${weapon.name}.png`}
                alt={weapon.name}
                sx={{
                  display: 'block',
                  mx: 'auto',
                  mt: 0.75,
                  maxHeight: 54,
                  maxWidth: 110,
                  objectFit: 'contain',
                  filter: 'drop-shadow(1px 2px 1px rgba(43, 24, 14, 0.35))',
                }}
              />
            )}
          </Box>

          <Box sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 0.5,
          }}>
            <Box sx={{
              bgcolor: '#EAD39C',
              border: '1px solid #8C6239',
              borderRadius: 1,
              py: 0.5,
              px: 0.5,
              textAlign: 'center',
            }}>
              <Text sx={{
                fontSize: 9.5,
                fontWeight: 700,
                color: '#5A3E28',
                textTransform: 'uppercase',
              }}>
                {t('pantheon.weaponStat.damage')}
              </Text>
              <Text sx={{
                fontSize: 15,
                fontWeight: 800,
                color: '#2B180E',
                lineHeight: 1.15,
              }}>
                {damageValue}
              </Text>
            </Box>
            <Box sx={{
              bgcolor: '#EAD39C',
              border: '1px solid #8C6239',
              borderRadius: 1,
              py: 0.5,
              px: 0.5,
              textAlign: 'center',
            }}>
              <Text sx={{
                fontSize: 9.5,
                fontWeight: 700,
                color: '#5A3E28',
                textTransform: 'uppercase',
              }}>
                {t('pantheon.weaponStat.evasion')}
              </Text>
              <Text sx={{
                fontSize: 15,
                fontWeight: 800,
                color: evasionPct < 0 ? '#8B1E1E' : '#2B180E',
                lineHeight: 1.15,
              }}>
                {evasionPct > 0 ? `+${evasionPct}%` : `${evasionPct}%`}
              </Text>
            </Box>
            <Box sx={{
              bgcolor: '#EAD39C',
              border: '1px solid #8C6239',
              borderRadius: 1,
              py: 0.5,
              px: 0.5,
              textAlign: 'center',
            }}>
              <Text sx={{
                fontSize: 9.5,
                fontWeight: 700,
                color: '#5A3E28',
                textTransform: 'uppercase',
              }}>
                {t('pantheon.weaponStat.block')}
              </Text>
              <Text sx={{
                fontSize: 15,
                fontWeight: 800,
                color: blockPct < 0 ? '#8B1E1E' : '#2B180E',
                lineHeight: 1.15,
              }}>
                {blockPct > 0 ? `+${blockPct}%` : `${blockPct}%`}
              </Text>
            </Box>
          </Box>

          {passiveLines.length > 0 && (
            <Box sx={{
              mt: 0.65,
              px: 0.75,
              py: 0.45,
              borderRadius: 1,
              bgcolor: '#FBF1D6',
              border: `1px solid ${rarity?.border ?? '#8C6239'}`,
              textAlign: 'center',
            }}>
              {passiveLines.map((line) => (
                <Text
                  key={line}
                  sx={{
                    display: 'block',
                    fontSize: 10.5,
                    fontWeight: 800,
                    color: rarity?.text ?? '#2B180E',
                  }}
                >
                  {`✦ ${line}`}
                </Text>
              ))}
            </Box>
          )}

          {rarity && rarity.penaltyMultiplier === 0 && (
            <Text sx={{
              display: 'block',
              color: '#14532D',
              fontSize: 10,
              fontWeight: 800,
              pt: 0.45,
              textAlign: 'center',
            }}>
              {t('pantheon.weaponStat.noPenalties')}
            </Text>
          )}

          {!equipCheck.allowed && (
            <Box sx={{
              mt: 0.5,
              px: 0.75,
              py: 0.35,
              borderRadius: 1,
              bgcolor: '#FEE2E2',
              border: '1px solid #DC2626',
              textAlign: 'center',
            }}>
              <Text sx={{
                fontSize: 10.5,
                fontWeight: 900,
                color: '#7F1D1D',
              }}>
                {equipCheck.requiresGodState
                  ? t('pantheon.rarityLock.godState')
                  : t('pantheon.rarityLock.level', { level: equipCheck.requiredLevel })}
              </Text>
            </Box>
          )}

          {ascended && (
            <Text sx={{
              display: 'block',
              color: '#5A3E28',
              fontSize: 10.5,
              pt: 0.5,
              textAlign: 'center',
            }}>
              {t('perk.ascended.weapon')}
            </Text>
          )}
          {random && (
            <Text sx={{
              display: 'block',
              color: '#5A3E28',
              fontSize: 10.5,
              pt: 0.5,
              textAlign: 'center',
            }}>
              {t('perk.random.weapon')}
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
            p: 1.1,
          },
        },
        popper: { sx: { width: 240 } },
      }}
    >
      {children}
    </Tooltip>
  );
};
