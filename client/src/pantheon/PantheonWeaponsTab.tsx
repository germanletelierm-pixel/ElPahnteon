import {
  BruteEquipmentItemDTO,
  BruteWeaponItemDTO,
  canBruteEquipRarity,
  getPantheonWeaponRarity,
  normalizePantheonWeaponBelt,
  PANTHEON_MAX_BELT_WEAPONS,
  PantheonHeroAppearance,
  weaponList,
  weapons,
} from '@labrute/core';
import type { Gender, WeaponName } from '@labrute/prisma';
import {
  Add, ArrowDownward, ArrowUpward, AutoAwesome, AutoFixHigh, Close, GridView, Hardware, Lock,
  Shield,
} from '@mui/icons-material';
import {
  Box, Button, Chip, IconButton, Stack, Typography,
} from '@mui/material';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAlert } from '../hooks/useAlert';
import { useBrute } from '../hooks/useBrute';
import { useServer } from '../hooks/useServer';
import { catchError } from '../utils/catchError';
import { PantheonEquipmentPanel } from './PantheonEquipmentPanel';
import { PantheonForgePanel } from './PantheonForgePanel';
import { PANTHEON_COLORS, PANTHEON_UI } from './pantheonUiTheme';

type PantheonWeaponsTabProps = {
  bruteName: string;
  isOwner: boolean;
  ownedWeapons: WeaponName[];
  currentBelt: WeaponName[];
  localeKey: 'es' | 'en';
  onBeltSaved: (savedBelt: WeaponName[]) => void;
  onWeaponItemsUpdated?: (items: BruteWeaponItemDTO[]) => void;
  onEquipmentUpdated?: (items: BruteEquipmentItemDTO[]) => void;
  onAppearanceUpdated?: (appearance: PantheonHeroAppearance, gender: Gender) => void;
};

export const PantheonWeaponsTab = ({
  bruteName,
  isOwner,
  ownedWeapons,
  currentBelt,
  localeKey,
  onBeltSaved,
  onWeaponItemsUpdated,
  onEquipmentUpdated,
  onAppearanceUpdated,
}: PantheonWeaponsTabProps) => {
  const { t } = useTranslation();
  const Server = useServer();
  const Alert = useAlert();
  const { brute } = useBrute();

  const [viewMode, setViewMode] = useState<'belt' | 'forge' | 'equipment' | 'catalog'>('belt');
  const [saving, setSaving] = useState(false);

  const [belt, setBelt] = useState<WeaponName[]>(() => (
    normalizePantheonWeaponBelt(ownedWeapons, currentBelt)
  ));

  const ownedSet = useMemo(() => new Set(ownedWeapons), [ownedWeapons]);

  const unequippedOwned = useMemo(
    () => ownedWeapons.filter((name) => !belt.includes(name)),
    [belt, ownedWeapons],
  );

  const moveItem = (index: number, delta: number) => {
    const nextIdx = index + delta;

    if (nextIdx < 0 || nextIdx >= belt.length) {
      return;
    }

    setBelt((prev) => {
      const next = [...prev];
      const current = next[index];
      const swap = next[nextIdx];

      if (!current || !swap) {
        return prev;
      }

      next[index] = swap;
      next[nextIdx] = current;

      return next;
    });
  };

  const addWeapon = (name: WeaponName) => {
    if (belt.length >= PANTHEON_MAX_BELT_WEAPONS || belt.includes(name)) {
      return;
    }

    setBelt((prev) => [...prev, name]);
  };

  const removeWeapon = (name: WeaponName) => {
    setBelt((prev) => prev.filter((item) => item !== name));
  };

  const autoFill = () => {
    const eligible = ownedWeapons.filter((weaponName) => {
      if (!brute) {
        return true;
      }

      const meta = brute.weaponItems?.find((entry) => entry.weapon === weaponName);
      const rarity = getPantheonWeaponRarity(weaponName, meta?.rarity);

      return canBruteEquipRarity(rarity.id, brute).allowed;
    });

    setBelt(normalizePantheonWeaponBelt(eligible, belt));
  };

  const saveBelt = async () => {
    setSaving(true);

    try {
      const result = await Server.Pantheon.updateWeaponBelt(bruteName, belt);

      onBeltSaved(result.weaponBelt);
      Alert.open('success', t('pantheon.weaponBeltSaved'));
    } catch (error) {
      catchError(Alert, error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box
      sx={{
        flex: 1,
        minHeight: 0,
        overflowY: 'auto',
        p: 2,
        bgcolor: PANTHEON_COLORS.parchment,
        color: PANTHEON_COLORS.textPrimary,
      }}
    >
      {/* Mode switcher: Tactical Belt vs Full 26-Weapon Rarity Catalog */}
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap={1}
        sx={{ mb: 2 }}
      >
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Button
            startIcon={<Shield />}
            onClick={() => setViewMode('belt')}
            sx={viewMode === 'belt' ? PANTHEON_UI.cellWoodBtn : PANTHEON_UI.secondaryBtn}
          >
            {t('pantheon.hub.weaponsBeltToggle', {
              count: belt.length,
              max: PANTHEON_MAX_BELT_WEAPONS,
            })}
          </Button>
          <Button
            startIcon={<Hardware />}
            onClick={() => setViewMode('forge')}
            sx={viewMode === 'forge' ? PANTHEON_UI.cellWoodBtn : PANTHEON_UI.secondaryBtn}
          >
            {t('pantheon.hub.weaponsForgeToggle')}
          </Button>
          <Button
            startIcon={<AutoAwesome />}
            onClick={() => setViewMode('equipment')}
            sx={viewMode === 'equipment' ? PANTHEON_UI.cellWoodBtn : PANTHEON_UI.secondaryBtn}
          >
            {t('pantheon.hub.weaponsEquipmentToggle')}
          </Button>
          <Button
            startIcon={<GridView />}
            onClick={() => setViewMode('catalog')}
            sx={viewMode === 'catalog' ? PANTHEON_UI.cellWoodBtn : PANTHEON_UI.secondaryBtn}
          >
            {t('pantheon.hub.weaponsCatalogToggle')}
          </Button>
        </Stack>

        {viewMode === 'belt' && isOwner && (
          <Stack direction="row" spacing={1}>
            <Button
              size="small"
              startIcon={<AutoFixHigh />}
              onClick={autoFill}
              sx={PANTHEON_UI.secondaryBtn}
            >
              {t('pantheon.weaponBeltAutoFill')}
            </Button>
            <Button
              size="small"
              disabled={saving}
              onClick={() => {
                void saveBelt();
              }}
              sx={PANTHEON_UI.primaryGreenBtn}
            >
              {t('pantheon.hub.saveBelt')}
            </Button>
          </Stack>
        )}
      </Stack>

      {viewMode === 'forge' && (
        <PantheonForgePanel
          bruteName={bruteName}
          ownedWeapons={ownedWeapons}
          isOwner={isOwner}
          localeKey={localeKey}
          onItemsUpdated={onWeaponItemsUpdated}
        />
      )}

      {viewMode === 'equipment' && (
        <PantheonEquipmentPanel
          bruteName={bruteName}
          isOwner={isOwner}
          localeKey={localeKey}
          onEquipmentUpdated={onEquipmentUpdated}
          onAppearanceUpdated={onAppearanceUpdated}
        />
      )}

      {viewMode === 'belt' && (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              md: '1.25fr 1fr',
            },
            gap: 2,
          }}
        >
          {/* Active Belt (12 slots) */}
          <Box
            sx={{
              p: 1.5,
              borderRadius: 2,
              bgcolor: '#EFE0B9',
              border: `2px solid ${PANTHEON_COLORS.slotBorder}`,
            }}
          >
            <Typography sx={{
              fontWeight: 900,
              fontSize: 14,
              color: PANTHEON_COLORS.textPrimary,
              mb: 1,
            }}>
              {t('pantheon.weaponBeltSubtitle')}
            </Typography>
            <Stack spacing={0.75}>
              {Array.from({ length: PANTHEON_MAX_BELT_WEAPONS }).map((_, idx) => {
                const weaponName = belt[idx];

                if (!weaponName) {
                  return (
                    <Box
                      key={`empty-${idx}`}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1,
                        px: 1.25,
                        py: 0.7,
                        borderRadius: 1.25,
                        bgcolor: PANTHEON_COLORS.slotEmpty,
                        border: `1.5px dashed ${PANTHEON_COLORS.slotEmptyBorder}`,
                      }}
                    >
                      <Box sx={{
                        width: 24,
                        height: 24,
                        borderRadius: '50%',
                        bgcolor: '#CBB384',
                        color: PANTHEON_COLORS.textSecondary,
                        fontWeight: 800,
                        fontSize: 11,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                        #{idx + 1}
                      </Box>
                      <Typography sx={{
                        color: PANTHEON_COLORS.textSecondary,
                        fontSize: 12.5,
                        fontWeight: 600,
                      }}>
                        {t('pantheon.weaponBeltSlotEmpty')}
                      </Typography>
                    </Box>
                  );
                }

                const rarity = getPantheonWeaponRarity(weaponName);

                return (
                  <Box
                    key={weaponName}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 1,
                      px: 1,
                      py: 0.6,
                      borderRadius: 1.25,
                      bgcolor: PANTHEON_COLORS.slotBg,
                      border: `1.5px solid ${rarity.border}`,
                    }}
                  >
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}>
                      <Box sx={{
                        width: 24,
                        height: 24,
                        borderRadius: '50%',
                        bgcolor: PANTHEON_COLORS.accentOrange,
                        color: '#FFFFFF',
                        fontWeight: 900,
                        fontSize: 11,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}>
                        #{idx + 1}
                      </Box>
                      <Box
                        component="img"
                        src={`/images/weapons/${weaponName}.png`}
                        alt={weaponName}
                        sx={{
                          width: 34,
                          height: 28,
                          objectFit: 'contain',
                          flexShrink: 0,
                        }}
                      />
                      <Typography sx={{
                        fontWeight: 800,
                        fontSize: 13.5,
                        color: PANTHEON_COLORS.textPrimary,
                      }}>
                        {t(weaponName)}
                      </Typography>
                      <Chip
                        size="small"
                        label={rarity.label[localeKey]}
                        sx={{
                          height: 18,
                          bgcolor: rarity.bg,
                          border: `1px solid ${rarity.border}`,
                          color: rarity.text,
                          fontSize: 10,
                          fontWeight: 800,
                        }}
                      />
                    </Stack>

                    {isOwner && (
                      <Stack direction="row" spacing={0.5}>
                        <IconButton
                          size="small"
                          disabled={idx === 0}
                          onClick={() => moveItem(idx, -1)}
                          sx={{
                            bgcolor: PANTHEON_COLORS.parchment,
                            border: `1px solid ${PANTHEON_COLORS.wood}`,
                            color: PANTHEON_COLORS.textPrimary,
                          }}
                        >
                          <ArrowUpward sx={{ fontSize: 15 }} />
                        </IconButton>
                        <IconButton
                          size="small"
                          disabled={idx === belt.length - 1}
                          onClick={() => moveItem(idx, 1)}
                          sx={{
                            bgcolor: PANTHEON_COLORS.parchment,
                            border: `1px solid ${PANTHEON_COLORS.wood}`,
                            color: PANTHEON_COLORS.textPrimary,
                          }}
                        >
                          <ArrowDownward sx={{ fontSize: 15 }} />
                        </IconButton>
                        <IconButton
                          size="small"
                          onClick={() => removeWeapon(weaponName)}
                          sx={{
                            bgcolor: '#FFEBEE',
                            border: '1px solid #C62828',
                            color: '#8B1E1E',
                          }}
                        >
                          <Close sx={{ fontSize: 15 }} />
                        </IconButton>
                      </Stack>
                    )}
                  </Box>
                );
              })}
            </Stack>
          </Box>

          {/* Owned Arsenal (unequipped) */}
          <Box
            sx={{
              p: 1.5,
              borderRadius: 2,
              bgcolor: '#EFE0B9',
              border: `2px solid ${PANTHEON_COLORS.slotBorder}`,
            }}
          >
            <Typography sx={{
              fontWeight: 900,
              fontSize: 14,
              color: PANTHEON_COLORS.textPrimary,
              mb: 1,
            }}>
              {t('pantheon.hub.weaponsOwnedTitle', { count: ownedWeapons.length })}
            </Typography>
            {unequippedOwned.length === 0 ? (
              <Typography sx={{
                color: PANTHEON_COLORS.textSecondary,
                fontSize: 13,
              }}>
                {ownedWeapons.length === 0
                  ? t('pantheon.hub.weaponsNoOwned')
                  : t('pantheon.hub.allWeaponsEquipped')}
              </Typography>
            ) : (
              <Stack spacing={0.75}>
                {unequippedOwned.map((weaponName) => {
                  const meta = brute?.weaponItems?.find((entry) => entry.weapon === weaponName);
                  const rarity = getPantheonWeaponRarity(weaponName, meta?.rarity);

                  const lockCheck = brute
                    ? canBruteEquipRarity(rarity.id, brute)
                    : {
                      allowed: true,
                      requiredLevel: 1,
                      requiresGodState: false,
                    };

                  return (
                    <Box
                      key={weaponName}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        px: 1,
                        py: 0.65,
                        borderRadius: 1.25,
                        bgcolor: PANTHEON_COLORS.slotBg,
                        border: `1.5px solid ${rarity.border}`,
                        opacity: lockCheck.allowed ? 1 : 0.78,
                      }}
                    >
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Box
                          component="img"
                          src={`/images/weapons/${weaponName}.png`}
                          alt={weaponName}
                          sx={{
                            width: 34,
                            height: 28,
                            objectFit: 'contain',
                          }}
                        />
                        <Box>
                          <Typography sx={{
                            fontWeight: 800,
                            fontSize: 13,
                            color: PANTHEON_COLORS.textPrimary,
                          }}>
                            {t(weaponName)}
                          </Typography>
                          <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                            <Chip
                              size="small"
                              label={rarity.label[localeKey]}
                              sx={{
                                height: 17,
                                bgcolor: rarity.bg,
                                border: `1px solid ${rarity.border}`,
                                color: rarity.text,
                                fontSize: 9.5,
                                fontWeight: 800,
                              }}
                            />
                            {!lockCheck.allowed && (
                              <Chip
                                size="small"
                                icon={<Lock sx={{
                                  fontSize: '11px !important',
                                  color: '#7F1D1D !important',
                                }} />}
                                label={lockCheck.requiresGodState
                                  ? t('pantheon.rarityLock.godState')
                                  : t('pantheon.rarityLock.level', {
                                    level: lockCheck.requiredLevel,
                                  })}
                                sx={{
                                  height: 17,
                                  bgcolor: '#FEE2E2',
                                  border: '1px solid #DC2626',
                                  color: '#7F1D1D',
                                  fontSize: 9.5,
                                  fontWeight: 800,
                                }}
                              />
                            )}
                          </Stack>
                        </Box>
                      </Stack>
                      {isOwner && (
                        <Button
                          size="small"
                          startIcon={lockCheck.allowed ? <Add /> : <Lock />}
                          disabled={belt.length >= PANTHEON_MAX_BELT_WEAPONS || !lockCheck.allowed}
                          onClick={() => addWeapon(weaponName)}
                          sx={PANTHEON_UI.primaryGreenBtn}
                        >
                          {t('pantheon.weaponBeltEquip')}
                        </Button>
                      )}
                    </Box>
                  );
                })}
              </Stack>
            )}
          </Box>
        </Box>
      )}

      {viewMode === 'catalog' && (
        /* Full 26-weapon catalog with 5 rarity classes */
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: 'repeat(2, 1fr)',
              sm: 'repeat(3, 1fr)',
              md: 'repeat(4, 1fr)',
              lg: 'repeat(5, 1fr)',
            },
            gap: 1.25,
          }}
        >
          {weaponList.map((entry) => {
            const rarity = getPantheonWeaponRarity(entry.name);
            const owned = ownedSet.has(entry.name);
            const dmg = weapons[entry.name].damage[0] ?? 0;

            return (
              <Box
                key={entry.name}
                sx={{
                  p: 1.1,
                  borderRadius: 1.5,
                  bgcolor: owned ? PANTHEON_COLORS.slotBg : '#EAE0C6',
                  border: `2px solid ${rarity.border}`,
                  opacity: owned ? 1 : 0.78,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                  gap: 0.5,
                }}
              >
                <Chip
                  size="small"
                  label={rarity.label[localeKey]}
                  sx={{
                    height: 19,
                    bgcolor: rarity.bg,
                    border: `1px solid ${rarity.border}`,
                    color: rarity.text,
                    fontSize: 10,
                    fontWeight: 800,
                  }}
                />
                <Box
                  component="img"
                  src={`/images/weapons/${entry.name}.png`}
                  alt={entry.name}
                  sx={{
                    height: 44,
                    maxWidth: '100%',
                    objectFit: 'contain',
                    my: 0.25,
                  }}
                />
                <Typography sx={{
                  fontWeight: 800,
                  fontSize: 12.5,
                  color: PANTHEON_COLORS.textPrimary,
                  lineHeight: 1.15,
                }}>
                  {t(entry.name)}
                </Typography>
                <Typography sx={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: PANTHEON_COLORS.textSecondary,
                }}>
                  {t('pantheon.weaponStat.damage')}: {dmg}
                </Typography>
              </Box>
            );
          })}
        </Box>
      )}
    </Box>
  );
};
