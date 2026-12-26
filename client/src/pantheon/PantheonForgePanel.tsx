import {
  BruteWeaponItemDTO,
  clampForgeLevel,
  getForgeStepForLevel,
  getPantheonWeaponRarity,
  getScaledWeaponBaseDamage,
  PANTHEON_FORGE_MAX_LEVEL,
  weapons,
} from '@labrute/core';
import type { WeaponName } from '@labrute/prisma';
import {
  Diamond, Hardware, MonetizationOn, Shield,
} from '@mui/icons-material';
import {
  Box, Checkbox, Chip, CircularProgress, FormControlLabel, Stack, Typography,
} from '@mui/material';
import React, {
  useCallback, useEffect, useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { useAlert } from '../hooks/useAlert';
import { useAuth } from '../hooks/useAuth';
import { useServer } from '../hooks/useServer';
import { catchError } from '../utils/catchError';
import { BrutePlaqueButton } from './BrutePlaqueButton';
import { PANTHEON_COLORS } from './pantheonUiTheme';

type PantheonForgePanelProps = {
  bruteName: string;
  ownedWeapons: WeaponName[];
  isOwner: boolean;
  localeKey: 'es' | 'en';
  onItemsUpdated?: (items: BruteWeaponItemDTO[]) => void;
};

export const PantheonForgePanel = ({
  bruteName,
  ownedWeapons,
  isOwner,
  localeKey,
  onItemsUpdated,
}: PantheonForgePanelProps) => {
  const { t } = useTranslation();
  const Server = useServer();
  const Alert = useAlert();
  const { updateData } = useAuth();

  const [items, setItems] = useState<BruteWeaponItemDTO[]>([]);
  const [gold, setGold] = useState(0);
  const [diamonds, setDiamonds] = useState(0);
  const [loading, setLoading] = useState(false);
  const [forgingWeapon, setForgingWeapon] = useState<WeaponName | null>(null);
  const [protectedMap, setProtectedMap] = useState<Partial<Record<WeaponName, boolean>>>({});

  const loadForge = useCallback(async () => {
    if (!isOwner) {
      return;
    }

    setLoading(true);

    try {
      const res = await Server.Pantheon.getWeaponForge(bruteName);

      setItems(res.items);
      setGold(res.gold);
      setDiamonds(res.diamonds);
      onItemsUpdated?.(res.items);
    } catch (error) {
      catchError(Alert, error);
    } finally {
      setLoading(false);
    }
  }, [Alert, Server.Pantheon, bruteName, isOwner, onItemsUpdated]);

  useEffect(() => {
    void loadForge();
  }, [loadForge]);

  const handleForge = async (weapon: WeaponName) => {
    const useProtection = Boolean(protectedMap[weapon]);

    setForgingWeapon(weapon);

    try {
      const res = await Server.Pantheon.forgeWeapon(bruteName, weapon, useProtection);

      setGold(res.gold);
      setDiamonds(res.diamonds);

      setItems((prev) => {
        const next = prev.map((entry) => (entry.weapon === res.item.weapon ? res.item : entry));

        onItemsUpdated?.(next);

        return next;
      });

      updateData((prev) => (prev ? {
        ...prev,
        gold: res.gold,
        diamonds: res.diamonds,
      } : null));

      if (res.succeeded) {
        Alert.open('success', t('pantheon.forge.success', {
          weapon: t(weapon),
          level: res.item.forgeLevel,
        }));
      } else if (res.downgraded) {
        Alert.open('warning', t('pantheon.forge.failedDowngraded', {
          weapon: t(weapon),
          level: res.item.forgeLevel,
        }));
      } else {
        Alert.open('info', t('pantheon.forge.failedSafe', {
          weapon: t(weapon),
          level: res.item.forgeLevel,
        }));
      }
    } catch (error) {
      catchError(Alert, error);
    } finally {
      setForgingWeapon(null);
    }
  };

  if (loading && items.length === 0) {
    return (
      <Box sx={{
        py: 6,
        display: 'flex',
        justifyContent: 'center',
      }}>
        <CircularProgress sx={{ color: PANTHEON_COLORS.wood }} />
      </Box>
    );
  }

  return (
    <Box>
      <Box
        sx={{
          p: 1.5,
          mb: 2,
          borderRadius: 2,
          bgcolor: '#EFE0B9',
          border: `2px solid ${PANTHEON_COLORS.slotBorder}`,
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 1.5,
        }}
      >
        <Stack direction="row" spacing={1} alignItems="center">
          <Hardware sx={{ color: '#B5450E' }} />
          <Typography sx={{
            fontWeight: 900,
            fontSize: 14,
            color: PANTHEON_COLORS.textPrimary,
          }}>
            {t('pantheon.forge.subtitle')}
          </Typography>
        </Stack>
        <Stack direction="row" spacing={1}>
          <Chip
            icon={<MonetizationOn sx={{ color: '#B8860B !important' }} />}
            label={`${gold.toLocaleString()} ${t('pantheon.forge.goldLabel')}`}
            sx={{
              bgcolor: '#FFF8E1',
              border: '1.5px solid #B8860B',
              color: '#5C3A0E',
              fontWeight: 900,
            }}
          />
          <Chip
            icon={<Diamond sx={{ color: '#1565C0 !important' }} />}
            label={`${diamonds.toLocaleString()} ${t('pantheon.forge.diamondsLabel')}`}
            sx={{
              bgcolor: '#E3F2FD',
              border: '1.5px solid #1565C0',
              color: '#0D386E',
              fontWeight: 900,
            }}
          />
        </Stack>
      </Box>

      {ownedWeapons.length === 0 ? (
        <Typography sx={{
          color: PANTHEON_COLORS.textSecondary,
          fontWeight: 700,
          textAlign: 'center',
          py: 4,
        }}>
          {t('pantheon.forge.noWeapons')}
        </Typography>
      ) : (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(2, 1fr)',
              lg: 'repeat(3, 1fr)',
            },
            gap: 1.5,
          }}
        >
          {ownedWeapons.map((weaponName) => {
            const item = items.find((row) => row.weapon === weaponName) ?? {
              weapon: weaponName,
              rarity: getPantheonWeaponRarity(weaponName).id,
              forgeLevel: 0,
            };

            const rarity = getPantheonWeaponRarity(weaponName, item.rarity);
            const forgeLevel = clampForgeLevel(item.forgeLevel);
            const step = getForgeStepForLevel(forgeLevel);
            const baseDmg = weapons[weaponName].damage[0] ?? 1;
            const currentDmg = getScaledWeaponBaseDamage(baseDmg, item.rarity, forgeLevel);

            const nextDmg = step
              ? getScaledWeaponBaseDamage(baseDmg, item.rarity, step.targetLevel)
              : currentDmg;

            const isMax = !step || forgeLevel >= PANTHEON_FORGE_MAX_LEVEL;
            const isProtected = Boolean(protectedMap[weaponName]);

            return (
              <Box
                key={weaponName}
                sx={{
                  p: 1.5,
                  borderRadius: 2,
                  bgcolor: '#FBF1D6',
                  border: `2.5px solid ${rarity.border}`,
                  boxShadow: '0 3px 10px rgba(43, 24, 14, 0.16)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 1,
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}>
                    <Box
                      component="img"
                      src={`/images/weapons/${weaponName}.png`}
                      alt={weaponName}
                      sx={{
                        width: 40,
                        height: 40,
                        objectFit: 'contain',
                        flexShrink: 0,
                        p: 0.4,
                        borderRadius: 1,
                        bgcolor: rarity.bg,
                        border: `1.5px solid ${rarity.border}`,
                      }}
                    />
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{
                        fontWeight: 900,
                        fontSize: 14,
                        color: PANTHEON_COLORS.textPrimary,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}>
                        {`${t(weaponName)} +${forgeLevel}`}
                      </Typography>
                      <Chip
                        size="small"
                        label={`${rarity.label[localeKey]} (+${rarity.damageBonusPct}%)`}
                        sx={{
                          height: 19,
                          mt: 0.25,
                          bgcolor: rarity.bg,
                          border: `1.5px solid ${rarity.border}`,
                          color: rarity.text,
                          fontSize: 10,
                          fontWeight: 900,
                        }}
                      />
                    </Box>
                  </Stack>
                </Stack>

                <Box
                  sx={{
                    p: 0.85,
                    borderRadius: 1.25,
                    bgcolor: '#EAD39C',
                    border: `1px solid ${PANTHEON_COLORS.slotBorder}`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <Typography sx={{
                    fontSize: 12,
                    fontWeight: 800,
                    color: PANTHEON_COLORS.textPrimary,
                  }}>
                    {isMax
                      ? t('pantheon.forge.damageMax', { dmg: currentDmg })
                      : t('pantheon.forge.damagePreview', {
                        current: currentDmg,
                        next: nextDmg,
                      })}
                  </Typography>
                  {!isMax && step && (
                    <Typography sx={{
                      fontSize: 11.5,
                      fontWeight: 900,
                      color: step.successRatePct >= 75 ? '#1B5E20' : '#B5450E',
                    }}>
                      {`${step.successRatePct}%`}
                    </Typography>
                  )}
                </Box>

                {isMax ? (
                  <Chip
                    label={t('pantheon.forge.maxLevel')}
                    sx={{
                      bgcolor: '#EAB308',
                      color: '#3B2306',
                      fontWeight: 900,
                    }}
                  />
                ) : step && (
                  <>
                    {step.downgradeOnFail && (
                      <FormControlLabel
                        sx={{ m: 0 }}
                        control={(
                          <Checkbox
                            size="small"
                            checked={isProtected}
                            onChange={(e) => setProtectedMap((prev) => ({
                              ...prev,
                              [weaponName]: e.target.checked,
                            }))}
                            sx={{ p: 0.35 }}
                          />
                        )}
                        label={(
                          <Stack direction="row" spacing={0.35} alignItems="center">
                            <Shield sx={{
                              fontSize: 14,
                              color: '#1565C0',
                            }} />
                            <Typography sx={{
                              fontSize: 11.5,
                              fontWeight: 800,
                              color: '#0D386E',
                            }}>
                              {t('pantheon.forge.protectOption', {
                                diamonds: step.protectDiamondCost,
                              })}
                            </Typography>
                          </Stack>
                        )}
                      />
                    )}
                    <BrutePlaqueButton
                      variant="forge"
                      size="sm"
                      fullWidth
                      disabled={!isOwner || forgingWeapon !== null}
                      onClick={() => {
                        void handleForge(weaponName);
                      }}
                    >
                      {t('pantheon.forge.anvilButton', {
                        target: step.targetLevel,
                        gold: step.goldCost,
                      })}
                    </BrutePlaqueButton>
                  </>
                )}
              </Box>
            );
          })}
        </Box>
      )}
    </Box>
  );
};
