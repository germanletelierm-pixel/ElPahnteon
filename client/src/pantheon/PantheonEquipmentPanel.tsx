import {
  BruteEquipmentItemDTO,
  canBruteEquipRarity,
  formatEquipmentStatLines,
  getEquipmentTemplateByKey,
  PANTHEON_CRAFTING_MATERIALS,
  PANTHEON_EQUIPMENT_SLOTS,
  PANTHEON_ITEM_RARITIES,
  PantheonHeroAppearance,
  resolveBruteHeroAppearance,
  UserCraftingMaterialDTO,
} from '@labrute/core';
import type { EquipmentSlot, Gender } from '@labrute/prisma';
import {
  AutoAwesome, CheckCircle, Diamond, Inventory2, Lock, Security, Shield,
} from '@mui/icons-material';
import {
  Box, Chip, CircularProgress, FormControlLabel, Stack, Switch, Typography,
} from '@mui/material';
import React, {
  useCallback, useEffect, useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { useAlert } from '../hooks/useAlert';
import { useBrute } from '../hooks/useBrute';
import { useServer } from '../hooks/useServer';
import { catchError } from '../utils/catchError';
import { BrutePlaqueButton } from './BrutePlaqueButton';
import { PANTHEON_COLORS } from './pantheonUiTheme';

type PantheonEquipmentPanelProps = {
  bruteName: string;
  isOwner: boolean;
  localeKey: 'es' | 'en';
  onEquipmentUpdated?: (items: BruteEquipmentItemDTO[]) => void;
  onAppearanceUpdated?: (appearance: PantheonHeroAppearance, gender: Gender) => void;
};

const getSlotIcon = (slot: EquipmentSlot) => {
  if (slot === 'armor') {
    return <Shield sx={{ color: '#5C3A21' }} />;
  }

  if (slot === 'helmet') {
    return <Security sx={{ color: '#455A64' }} />;
  }

  if (slot === 'amulet') {
    return <AutoAwesome sx={{ color: '#B8860B' }} />;
  }

  return <Diamond sx={{ color: '#1565C0' }} />;
};

export const PantheonEquipmentPanel = ({
  bruteName,
  isOwner,
  localeKey,
  onEquipmentUpdated,
  onAppearanceUpdated,
}: PantheonEquipmentPanelProps) => {
  const { t } = useTranslation();
  const Server = useServer();
  const Alert = useAlert();
  const { brute } = useBrute();

  const [items, setItems] = useState<BruteEquipmentItemDTO[]>([]);
  const [materials, setMaterials] = useState<UserCraftingMaterialDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [busySlot, setBusySlot] = useState<EquipmentSlot | null>(null);
  const [savingHelmet, setSavingHelmet] = useState(false);

  const currentAppearance = brute
    ? resolveBruteHeroAppearance(brute)
    : null;

  const showHelmet = currentAppearance?.showHelmet ?? true;

  const handleToggleHelmet = async (
    _event: React.ChangeEvent<HTMLInputElement>,
    checked: boolean,
  ) => {
    if (!isOwner || savingHelmet) {
      return;
    }

    setSavingHelmet(true);

    if (currentAppearance) {
      onAppearanceUpdated?.(
        {
          ...currentAppearance,
          showHelmet: checked,
        },
        currentAppearance.gender as Gender,
      );
    }

    try {
      const res = await Server.Pantheon.updateAppearance(bruteName, { showHelmet: checked });

      onAppearanceUpdated?.(res.heroAppearance, res.gender);
      Alert.open('success', t('pantheon.equipment.helmetVisibilityUpdated'));
    } catch (error) {
      if (currentAppearance) {
        onAppearanceUpdated?.(currentAppearance, currentAppearance.gender as Gender);
      }

      catchError(Alert, error);
    } finally {
      setSavingHelmet(false);
    }
  };

  const loadEquipment = useCallback(async () => {
    if (!isOwner) {
      return;
    }

    setLoading(true);

    try {
      const res = await Server.Pantheon.getEquipment(bruteName);

      setItems(res.items);
      setMaterials(res.materials);
      onEquipmentUpdated?.(res.items);
    } catch (error) {
      catchError(Alert, error);
    } finally {
      setLoading(false);
    }
  }, [Alert, Server.Pantheon, bruteName, isOwner, onEquipmentUpdated]);

  useEffect(() => {
    void loadEquipment();
  }, [loadEquipment]);

  const handleEquip = async (slot: EquipmentSlot, itemId: string | null) => {
    setBusySlot(slot);

    try {
      const res = await Server.Pantheon.equipSlot(bruteName, slot, itemId);

      setItems(res.items);
      setMaterials(res.materials);
      onEquipmentUpdated?.(res.items);
      Alert.open('success', t('pantheon.equipment.updated'));
    } catch (error) {
      catchError(Alert, error);
    } finally {
      setBusySlot(null);
    }
  };

  const getSlotLabel = (slot: EquipmentSlot) => {
    if (slot === 'armor') {
      return t('pantheon.equipment.slotArmor');
    }

    if (slot === 'helmet') {
      return t('pantheon.equipment.slotHelmet');
    }

    if (slot === 'amulet') {
      return t('pantheon.equipment.slotAmulet');
    }

    return t('pantheon.equipment.slotRing');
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
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
        }}
      >
        <Typography sx={{
          fontWeight: 900,
          fontSize: 14,
          color: PANTHEON_COLORS.textPrimary,
          flex: '1 1 260px',
        }}>
          {t('pantheon.equipment.subtitle')}
        </Typography>
        {isOwner && (
          <Box sx={{
            px: 1.25,
            py: 0.4,
            borderRadius: 1.5,
            bgcolor: '#FBF1D6',
            border: `1.5px solid ${PANTHEON_COLORS.slotBorder}`,
          }}>
            <FormControlLabel
              control={(
                <Switch
                  checked={showHelmet}
                  disabled={savingHelmet}
                  onChange={(event, checked) => {
                    void handleToggleHelmet(event, checked);
                  }}
                  color="warning"
                />
              )}
              label={(
                <Box>
                  <Typography sx={{
                    fontSize: 12.5,
                    fontWeight: 900,
                    color: PANTHEON_COLORS.textPrimary,
                    lineHeight: 1.15,
                  }}>
                    {t('pantheon.equipment.showHelmet')}
                  </Typography>
                  <Typography sx={{
                    fontSize: 10.5,
                    fontWeight: 600,
                    color: PANTHEON_COLORS.textSecondary,
                    lineHeight: 1.15,
                  }}>
                    {t('pantheon.equipment.showHelmetHint')}
                  </Typography>
                </Box>
              )}
              sx={{ m: 0 }}
            />
          </Box>
        )}
      </Box>

      {/* 4 Equipment Slots (Armor, Helmet, Amulet, Ring) */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, 1fr)',
            xl: 'repeat(4, 1fr)',
          },
          gap: 1.5,
          mb: 2.5,
        }}
      >
        {PANTHEON_EQUIPMENT_SLOTS.map((slot) => {
          const slotItems = items.filter((item) => item.slot === slot);
          const equipped = slotItems.find((item) => item.equipped) ?? null;
          const equippedTpl = equipped ? getEquipmentTemplateByKey(equipped.templateKey) : null;
          const equippedRarity = equipped ? PANTHEON_ITEM_RARITIES[equipped.rarity] : null;

          return (
            <Box
              key={slot}
              sx={{
                p: 1.5,
                borderRadius: 2,
                bgcolor: PANTHEON_COLORS.slotBg,
                border: `2.5px solid ${equippedRarity ? equippedRarity.border : PANTHEON_COLORS.slotBorder}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 1,
              }}
            >
              <Stack direction="row" spacing={0.75} alignItems="center">
                {getSlotIcon(slot)}
                <Typography sx={{
                  fontWeight: 900,
                  fontSize: 15,
                  color: PANTHEON_COLORS.textPrimary,
                }}>
                  {getSlotLabel(slot)}
                </Typography>
              </Stack>

              {equipped && equippedTpl && equippedRarity ? (
                <Box
                  sx={{
                    p: 1.15,
                    borderRadius: 1.5,
                    bgcolor: '#FBF1D6',
                    border: `2px solid ${equippedRarity.border}`,
                  }}
                >
                  <Stack direction="row" justifyContent="space-between" alignItems="center" mb={0.5}>
                    <Typography sx={{
                      fontWeight: 900,
                      fontSize: 13.5,
                      color: PANTHEON_COLORS.textPrimary,
                    }}>
                      {`${equippedTpl.name[localeKey]}${equipped.forgeLevel > 0 ? ` +${equipped.forgeLevel}` : ''}`}
                    </Typography>
                    <CheckCircle sx={{
                      color: '#2E7D32',
                      fontSize: 18,
                    }} />
                  </Stack>
                  <Chip
                    size="small"
                    label={equippedRarity.label[localeKey]}
                    sx={{
                      height: 19,
                      mb: 0.75,
                      bgcolor: equippedRarity.bg,
                      border: `1.5px solid ${equippedRarity.border}`,
                      color: equippedRarity.text,
                      fontSize: 10,
                      fontWeight: 900,
                    }}
                  />
                  <Stack spacing={0.25} mb={1}>
                    {formatEquipmentStatLines(equipped.stats, localeKey).map((line) => (
                      <Typography key={line} sx={{
                        fontSize: 12,
                        fontWeight: 800,
                        color: PANTHEON_COLORS.textPrimary,
                      }}>
                        {`• ${line}`}
                      </Typography>
                    ))}
                  </Stack>
                  {isOwner && (
                    <BrutePlaqueButton
                      variant="leather"
                      size="sm"
                      fullWidth
                      disabled={busySlot === slot}
                      onClick={() => {
                        void handleEquip(slot, null);
                      }}
                    >
                      {t('pantheon.equipment.unequipBtn')}
                    </BrutePlaqueButton>
                  )}
                </Box>
              ) : (
                <Box
                  sx={{
                    p: 2,
                    borderRadius: 1.5,
                    bgcolor: '#EFE0B9',
                    border: `1.5px dashed ${PANTHEON_COLORS.slotEmptyBorder}`,
                    textAlign: 'center',
                  }}
                >
                  <Typography sx={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: PANTHEON_COLORS.textSecondary,
                  }}>
                    {t('pantheon.equipment.emptySlot')}
                  </Typography>
                </Box>
              )}

              {/* Spare items in inventory for this slot */}
              {slotItems.filter((item) => !item.equipped).map((spare) => {
                const tpl = getEquipmentTemplateByKey(spare.templateKey);
                const rarity = PANTHEON_ITEM_RARITIES[spare.rarity];

                const lockCheck = brute
                  ? canBruteEquipRarity(spare.rarity, brute)
                  : {
                    allowed: true,
                    requiredLevel: 1,
                    requiresGodState: false,
                  };

                return (
                  <Box
                    key={spare.id}
                    sx={{
                      p: 1,
                      borderRadius: 1.5,
                      bgcolor: '#EFE0B9',
                      border: `1.5px solid ${rarity.border}`,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 1,
                      opacity: lockCheck.allowed ? 1 : 0.78,
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{
                        fontSize: 12.5,
                        fontWeight: 800,
                        color: PANTHEON_COLORS.textPrimary,
                      }}>
                        {tpl ? tpl.name[localeKey] : spare.templateKey}
                      </Typography>
                      <Typography sx={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        color: PANTHEON_COLORS.textSecondary,
                      }}>
                        {formatEquipmentStatLines(spare.stats, localeKey).join(' · ')}
                      </Typography>
                      {!lockCheck.allowed && (
                        <Chip
                          size="small"
                          icon={<Lock sx={{
                            fontSize: '11px !important',
                            color: '#7F1D1D !important',
                          }} />}
                          label={lockCheck.requiresGodState
                            ? t('pantheon.rarityLock.godState')
                            : t('pantheon.rarityLock.level', { level: lockCheck.requiredLevel })}
                          sx={{
                            mt: 0.4,
                            height: 17,
                            fontSize: 9.5,
                            fontWeight: 800,
                            bgcolor: '#FEE2E2',
                            color: '#7F1D1D',
                            border: '1px solid #DC2626',
                          }}
                        />
                      )}
                    </Box>
                    {isOwner && (
                      <BrutePlaqueButton
                        variant="divine"
                        size="sm"
                        disabled={busySlot === slot || !lockCheck.allowed}
                        onClick={() => {
                          void handleEquip(slot, spare.id);
                        }}
                      >
                        {t('pantheon.equipment.equipBtn')}
                      </BrutePlaqueButton>
                    )}
                  </Box>
                );
              })}
            </Box>
          );
        })}
      </Box>

      {/* Crafting Materials Preview (foundation for Dungeons / Infinite Tower) */}
      <Box
        sx={{
          p: 1.5,
          borderRadius: 2,
          bgcolor: '#EFE0B9',
          border: `2px solid ${PANTHEON_COLORS.slotBorder}`,
        }}
      >
        <Stack direction="row" spacing={1} alignItems="center" mb={1.25}>
          <Inventory2 sx={{ color: PANTHEON_COLORS.wood }} />
          <Typography sx={{
            fontWeight: 900,
            fontSize: 14.5,
            color: PANTHEON_COLORS.textPrimary,
          }}>
            {t('pantheon.equipment.materialsTitle')}
          </Typography>
        </Stack>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: 'repeat(2, 1fr)',
              md: 'repeat(4, 1fr)',
            },
            gap: 1,
          }}
        >
          {PANTHEON_CRAFTING_MATERIALS.map((mat) => {
            const amount = materials.find((m) => m.materialKey === mat.materialKey)?.amount ?? 0;

            return (
              <Box
                key={mat.materialKey}
                sx={{
                  p: 1,
                  borderRadius: 1.5,
                  bgcolor: '#FBF1D6',
                  border: `2px solid ${mat.accentColor}`,
                  textAlign: 'center',
                }}
              >
                <Typography sx={{
                  fontWeight: 900,
                  fontSize: 18,
                  color: PANTHEON_COLORS.textPrimary,
                }}>
                  {amount}
                </Typography>
                <Typography sx={{
                  fontWeight: 800,
                  fontSize: 12,
                  color: PANTHEON_COLORS.textPrimary,
                }}>
                  {mat.name[localeKey]}
                </Typography>
                <Typography sx={{
                  fontWeight: 700,
                  fontSize: 10.5,
                  color: PANTHEON_COLORS.textSecondary,
                }}>
                  {mat.sourceHint[localeKey]}
                </Typography>
              </Box>
            );
          })}
        </Box>
      </Box>
    </Box>
  );
};
