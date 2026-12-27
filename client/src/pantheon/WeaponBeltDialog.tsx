import {
  canBruteEquipRarity,
  getPantheonWeaponRarity,
  normalizePantheonWeaponBelt,
  PANTHEON_MAX_BELT_WEAPONS,
} from '@labrute/core';
import { WeaponName } from '@labrute/prisma';
import {
  Add, ArrowDownward, ArrowUpward, Close, DragIndicator, Hardware, Lock, RestartAlt,
} from '@mui/icons-material';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  Grid,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAlert } from '../hooks/useAlert';
import { useBrute } from '../hooks/useBrute';
import { useServer } from '../hooks/useServer';
import { catchError } from '../utils/catchError';
import { PANTHEON_COLORS, PANTHEON_UI } from './pantheonUiTheme';

export type WeaponBeltDialogProps = {
  open: boolean;
  onClose: () => void;
  bruteName: string;
  ownedWeapons: WeaponName[];
  currentBelt: WeaponName[];
  onSaved: (savedBelt: WeaponName[]) => void;
};

export const WeaponBeltDialog = ({
  open,
  onClose,
  bruteName,
  ownedWeapons,
  currentBelt,
  onSaved,
}: WeaponBeltDialogProps) => {
  const { t } = useTranslation();
  const Alert = useAlert();
  const Server = useServer();
  const { brute } = useBrute();

  const [draftBelt, setDraftBelt] = useState<WeaponName[]>([]);

  const getWeaponLock = (weapon: WeaponName) => {
    const itemMeta = brute?.weaponItems?.find((entry) => entry.weapon === weapon);
    const rarity = getPantheonWeaponRarity(weapon, itemMeta?.rarity);

    if (!brute) {
      return {
        rarity,
        allowed: true,
        requiredLevel: 1,
        requiresGodState: false,
      };
    }

    return {
      rarity,
      ...canBruteEquipRarity(rarity.id, brute),
    };
  };

  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }

    setDraftBelt(normalizePantheonWeaponBelt(ownedWeapons, currentBelt));
    setDragIndex(null);
    setDragOverIndex(null);
  }, [currentBelt, open, ownedWeapons]);

  const availableWeapons = ownedWeapons.filter((weapon) => !draftBelt.includes(weapon));
  const isFull = draftBelt.length >= PANTHEON_MAX_BELT_WEAPONS;
  const emptySlotCount = Math.max(0, PANTHEON_MAX_BELT_WEAPONS - draftBelt.length);

  const moveItem = (index: number, delta: -1 | 1) => {
    const targetIndex = index + delta;

    if (targetIndex < 0 || targetIndex >= draftBelt.length) {
      return;
    }

    setDraftBelt((prev) => {
      const next = [...prev];
      const currentItem = next[index];
      const targetItem = next[targetIndex];

      if (!currentItem || !targetItem) {
        return prev;
      }

      next[index] = targetItem;
      next[targetIndex] = currentItem;

      return next;
    });
  };

  const reorderItem = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) {
      return;
    }

    setDraftBelt((prev) => {
      if (fromIndex >= prev.length || toIndex >= prev.length) {
        return prev;
      }

      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);

      if (!moved) {
        return prev;
      }

      next.splice(toIndex, 0, moved);

      return next;
    });
  };

  const removeItem = (weapon: WeaponName) => {
    setDraftBelt((prev) => prev.filter((item) => item !== weapon));
  };

  const addItem = (weapon: WeaponName) => {
    setDraftBelt((prev) => {
      if (prev.length >= PANTHEON_MAX_BELT_WEAPONS || prev.includes(weapon)) {
        return prev;
      }

      return [...prev, weapon];
    });
  };

  const autoFill = () => {
    const eligible = ownedWeapons.filter((w) => getWeaponLock(w).allowed);

    setDraftBelt(eligible.slice(0, PANTHEON_MAX_BELT_WEAPONS));
  };

  const handleSave = async () => {
    setSaving(true);

    try {
      const response = await Server.Pantheon.updateWeaponBelt(bruteName, draftBelt);

      onSaved(response.weaponBelt);
      Alert.open('success', t('pantheon.weaponBeltSaved'));
      onClose();
    } catch (error) {
      catchError(Alert, error);
    }

    setSaving(false);
  };

  const smallActionBtnSx = {
    bgcolor: PANTHEON_COLORS.parchment,
    border: `1.5px solid ${PANTHEON_COLORS.woodBtnBorder}`,
    color: PANTHEON_COLORS.textPrimary,
    borderRadius: 1,
    width: 28,
    height: 28,
    p: 0,
    '&:hover': {
      bgcolor: PANTHEON_COLORS.secondaryHover,
    },
    '&.Mui-disabled': {
      bgcolor: '#EDE0C2',
      borderColor: '#C2A883',
      color: '#9F866B',
    },
  };

  return (
    <Dialog
      open={open}
      onClose={saving ? undefined : onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{ sx: PANTHEON_UI.modalPaper }}
    >
      <Box sx={PANTHEON_UI.modalHeader}>
        <Typography component="h2" sx={PANTHEON_UI.modalHeaderTitle}>
          <Hardware />
          {t('pantheon.weaponBeltButton', {
            count: draftBelt.length,
            max: PANTHEON_MAX_BELT_WEAPONS,
          })}
        </Typography>
        <IconButton
          size="small"
          onClick={onClose}
          disabled={saving}
          aria-label={t('cancel')}
          sx={PANTHEON_UI.modalCloseIcon}
        >
          <Close />
        </IconButton>
      </Box>

      <DialogContent sx={{ p: 2.5 }}>
        <Box sx={{
          ...PANTHEON_UI.cardEquipped,
          px: 1.75,
          py: 1,
          mb: 2,
        }}>
          <Typography
            variant="body2"
            sx={{
              color: PANTHEON_COLORS.textPrimary,
              fontWeight: 600,
            }}
          >
            {t('pantheon.weaponBeltSubtitle')}
          </Typography>
        </Box>

        <Grid container spacing={2.5}>
          {/* Column 1: Active Belt */}
          <Grid item xs={12} md={6}>
            <Box sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              mb: 1,
            }}>
              <Typography
                variant="subtitle1"
                sx={{
                  color: PANTHEON_COLORS.textPrimary,
                  fontWeight: 800,
                }}
              >
                {t('pantheon.weaponBeltEquipped')} ({draftBelt.length}/{PANTHEON_MAX_BELT_WEAPONS})
              </Typography>
            </Box>

            <Stack
              spacing={0.75}
              sx={{
                maxHeight: 420,
                overflowY: 'auto',
                pr: 0.5,
              }}
            >
              {draftBelt.map((weapon, index) => (
                <Box
                  key={weapon}
                  draggable
                  onDragStart={() => setDragIndex(index)}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setDragOverIndex(index);
                  }}
                  onDragLeave={() => {
                    if (dragOverIndex === index) {
                      setDragOverIndex(null);
                    }
                  }}
                  onDrop={(event) => {
                    event.preventDefault();

                    if (dragIndex !== null) {
                      reorderItem(dragIndex, index);
                    }

                    setDragIndex(null);
                    setDragOverIndex(null);
                  }}
                  onDragEnd={() => {
                    setDragIndex(null);
                    setDragOverIndex(null);
                  }}
                  sx={{
                    ...PANTHEON_UI.cardEquipped,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 1,
                    px: 1,
                    py: 0.75,
                    cursor: 'grab',
                    outline: dragOverIndex === index
                      ? `2px solid ${PANTHEON_COLORS.orangePrimary}`
                      : 'none',
                  }}
                >
                  <Box sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                    minWidth: 0,
                  }}>
                    <DragIndicator
                      fontSize="small"
                      sx={{
                        color: PANTHEON_COLORS.textSecondary,
                        flexShrink: 0,
                      }}
                    />
                    <Box sx={{
                      width: 26,
                      height: 26,
                      borderRadius: '50%',
                      bgcolor: PANTHEON_COLORS.orangePrimary,
                      color: '#FFFFFF',
                      fontWeight: 800,
                      fontSize: 12,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      border: `1.5px solid ${PANTHEON_COLORS.wood}`,
                    }}>
                      {index + 1}
                    </Box>
                    <Box
                      component="img"
                      src={`/images/weapons/${weapon}.png`}
                      alt={weapon}
                      sx={{
                        width: 36,
                        height: 36,
                        objectFit: 'contain',
                        flexShrink: 0,
                        filter: 'drop-shadow(1px 1px 0 rgba(43, 24, 14, 0.35))',
                      }}
                    />
                    <Typography
                      noWrap
                      sx={{
                        color: PANTHEON_COLORS.textPrimary,
                        fontWeight: 700,
                        fontSize: 14,
                      }}
                    >
                      {t(weapon)}
                    </Typography>
                  </Box>

                  <Stack direction="row" spacing={0.5} flexShrink={0}>
                    <IconButton
                      size="small"
                      disabled={index === 0}
                      onClick={() => moveItem(index, -1)}
                      aria-label={t('pantheon.moveUp')}
                      sx={smallActionBtnSx}
                    >
                      <ArrowUpward fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      disabled={index === draftBelt.length - 1}
                      onClick={() => moveItem(index, 1)}
                      aria-label={t('pantheon.moveDown')}
                      sx={smallActionBtnSx}
                    >
                      <ArrowDownward fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={() => removeItem(weapon)}
                      aria-label={t('pantheon.removeWeapon')}
                      sx={{
                        ...smallActionBtnSx,
                        color: PANTHEON_COLORS.errorText,
                      }}
                    >
                      <Close fontSize="small" />
                    </IconButton>
                  </Stack>
                </Box>
              ))}

              {Array.from({ length: emptySlotCount }).map((_, idx) => {
                const slotNumber = draftBelt.length + idx + 1;

                return (
                  <Box
                    key={`empty-${slotNumber}`}
                    sx={{
                      ...PANTHEON_UI.slotEmpty,
                      px: 1.5,
                      py: 0.75,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                    }}
                  >
                    <Box sx={{
                      width: 24,
                      height: 24,
                      borderRadius: '50%',
                      border: `1.5px dashed ${PANTHEON_COLORS.woodBorderSoft}`,
                      color: PANTHEON_COLORS.textSecondary,
                      fontWeight: 700,
                      fontSize: 11,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}>
                      {slotNumber}
                    </Box>
                    <Typography
                      variant="caption"
                      sx={{
                        color: PANTHEON_COLORS.textSecondary,
                        fontWeight: 600,
                      }}
                    >
                      {t('pantheon.weaponBeltSlotEmpty')}
                    </Typography>
                  </Box>
                );
              })}
            </Stack>
          </Grid>

          {/* Column 2: Available Arsenal */}
          <Grid item xs={12} md={6}>
            <Box sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1,
              mb: 1,
            }}>
              <Typography
                variant="subtitle1"
                sx={{
                  color: PANTHEON_COLORS.textPrimary,
                  fontWeight: 800,
                }}
              >
                {t('pantheon.weaponBeltAvailable')} ({availableWeapons.length})
              </Typography>
              <Button
                size="small"
                startIcon={<RestartAlt />}
                onClick={autoFill}
                sx={PANTHEON_UI.secondaryBtn}
              >
                {t('pantheon.weaponBeltAutoFill')}
              </Button>
            </Box>

            {availableWeapons.length === 0 ? (
              <Box sx={{
                ...PANTHEON_UI.slotEmpty,
                p: 2,
                textAlign: 'center',
              }}>
                <Typography
                  variant="body2"
                  sx={{
                    color: PANTHEON_COLORS.textSecondary,
                    fontWeight: 600,
                  }}
                >
                  {t('pantheon.weaponBeltNoMore')}
                </Typography>
              </Box>
            ) : (
              <Stack
                spacing={0.75}
                sx={{
                  maxHeight: 420,
                  overflowY: 'auto',
                  pr: 0.5,
                }}
              >
                {availableWeapons.map((weapon) => {
                  const lockInfo = getWeaponLock(weapon);

                  return (
                    <Box
                      key={weapon}
                      sx={{
                        ...PANTHEON_UI.cardEquipped,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 1,
                        px: 1.25,
                        py: 0.75,
                        opacity: lockInfo.allowed ? 1 : 0.78,
                      }}
                    >
                      <Box sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1,
                        minWidth: 0,
                      }}>
                        <Box
                          component="img"
                          src={`/images/weapons/${weapon}.png`}
                          alt={weapon}
                          sx={{
                            width: 36,
                            height: 36,
                            objectFit: 'contain',
                            flexShrink: 0,
                            filter: 'drop-shadow(1px 1px 0 rgba(43, 24, 14, 0.35))',
                          }}
                        />
                        <Box sx={{ minWidth: 0 }}>
                          <Typography
                            noWrap
                            sx={{
                              color: PANTHEON_COLORS.textPrimary,
                              fontWeight: 700,
                              fontSize: 14,
                            }}
                          >
                            {t(weapon)}
                          </Typography>
                          {!lockInfo.allowed && (
                            <Chip
                              size="small"
                              icon={<Lock sx={{
                                fontSize: '12px !important',
                                color: '#7F1D1D !important',
                              }} />}
                              label={lockInfo.requiresGodState
                                ? t('pantheon.rarityLock.godState')
                                : t('pantheon.rarityLock.level', { level: lockInfo.requiredLevel })}
                              sx={{
                                height: 18,
                                fontSize: 10,
                                fontWeight: 800,
                                bgcolor: '#FEE2E2',
                                color: '#7F1D1D',
                                border: '1px solid #DC2626',
                              }}
                            />
                          )}
                        </Box>
                      </Box>
                      <Button
                        size="small"
                        startIcon={lockInfo.allowed ? <Add /> : <Lock />}
                        disabled={isFull || !lockInfo.allowed}
                        onClick={() => addItem(weapon)}
                        sx={{
                          ...PANTHEON_UI.primaryOrangeBtn,
                          px: 1.25,
                          py: 0.25,
                          fontSize: 12,
                          flexShrink: 0,
                        }}
                      >
                        {t('pantheon.weaponBeltEquip')}
                      </Button>
                    </Box>
                  );
                })}
              </Stack>
            )}
          </Grid>
        </Grid>
      </DialogContent>

      <DialogActions sx={{
        px: 2.5,
        py: 1.5,
        bgcolor: PANTHEON_COLORS.parchmentDark,
        borderTop: `1.5px solid ${PANTHEON_COLORS.woodBorder}`,
        gap: 1,
      }}>
        <Button
          onClick={onClose}
          disabled={saving}
          sx={PANTHEON_UI.secondaryBtn}
        >
          {t('cancel')}
        </Button>
        <Button
          onClick={() => {
            void handleSave();
          }}
          disabled={saving}
          sx={PANTHEON_UI.primaryGreenBtn}
        >
          {t('pantheon.saveBelt')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
