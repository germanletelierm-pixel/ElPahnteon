import {
  getPantheonPanelSkin,
  PANTHEON_CELL_THEMES,
  PANTHEON_FREE_CELL_THEMES,
  PANTHEON_PANEL_SKINS,
  PantheonCellThemeId,
  PantheonPanelSkinId,
} from '@labrute/core';
import {
  CheckCircle, Close, Diamond, Lock, Palette, Visibility,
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
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAlert } from '../hooks/useAlert';
import { useAuth } from '../hooks/useAuth';
import { useBrute } from '../hooks/useBrute';
import { useLanguage } from '../hooks/useLanguage';
import { useServer } from '../hooks/useServer';
import { catchError } from '../utils/catchError';
import { PANTHEON_COLORS, PANTHEON_UI } from './pantheonUiTheme';

export type CellThemeDialogProps = {
  open: boolean;
  onClose: () => void;
  previewThemeId: PantheonCellThemeId | null;
  onPreviewTheme: (themeId: PantheonCellThemeId | null) => void;
};

export const CellThemeDialog = ({
  open,
  onClose,
  previewThemeId,
  onPreviewTheme,
}: CellThemeDialogProps) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const localeKey = language === 'es' ? 'es' : 'en';

  const {
    user, updateData, openAuthDialog,
  } = useAuth();

  const { brute, updateBrute } = useBrute();
  const Server = useServer();
  const Alert = useAlert();
  const [busyTheme, setBusyTheme] = useState<PantheonCellThemeId | null>(null);
  const [busySkin, setBusySkin] = useState<PantheonPanelSkinId | null>(null);

  const activePanelSkin = getPantheonPanelSkin(
    user?.activePanelSkin ?? brute?.user?.activePanelSkin,
  );

  const unlockedSet = new Set<string>([
    ...PANTHEON_FREE_CELL_THEMES,
    ...(user?.unlockedCellThemes ?? []),
  ]);

  const activeThemeId = user?.activeCellTheme ?? 'classic_colosseum';

  const handleClose = () => {
    onPreviewTheme(null);
    onClose();
  };

  const applyUpdate = (
    nextTheme: PantheonCellThemeId,
    unlockedCellThemes: string[],
    diamonds: number,
  ) => {
    onPreviewTheme(null);

    updateData((prev) => (prev ? {
      ...prev,
      activeCellTheme: nextTheme,
      unlockedCellThemes,
      diamonds,
    } : null));

    if (user && brute?.userId === user.id) {
      updateBrute((prev) => (prev && prev.user ? {
        ...prev,
        user: {
          ...prev.user,
          activeCellTheme: nextTheme,
        },
      } : prev));
    }
  };

  const handleActivate = async (themeId: PantheonCellThemeId) => {
    if (!user) {
      openAuthDialog('login');

      return;
    }

    setBusyTheme(themeId);

    try {
      const res = await Server.Pantheon.setTheme(themeId);

      applyUpdate(res.activeCellTheme, res.unlockedCellThemes, res.diamonds);
      Alert.open('success', t('pantheon.themes.activated'));
    } catch (error) {
      catchError(Alert, error);
    }

    setBusyTheme(null);
  };

  const handleUnlock = async (themeId: PantheonCellThemeId) => {
    if (!user) {
      openAuthDialog('login');

      return;
    }

    setBusyTheme(themeId);

    try {
      const res = await Server.Pantheon.unlockTheme(themeId);

      applyUpdate(res.activeCellTheme, res.unlockedCellThemes, res.diamonds);
      Alert.open('success', t('pantheon.themes.unlocked'));
    } catch (error) {
      catchError(Alert, error);
    }

    setBusyTheme(null);
  };

  const handleSelectPanelSkin = async (skinId: PantheonPanelSkinId) => {
    if (!user) {
      openAuthDialog('login');

      return;
    }

    setBusySkin(skinId);

    try {
      const res = await Server.Pantheon.setPanelSkin(skinId);

      updateData((prev) => (prev ? {
        ...prev,
        activePanelSkin: res.activePanelSkin,
      } : null));

      if (brute?.user && brute.userId === user.id) {
        updateBrute((prev) => (prev && prev.user ? {
          ...prev,
          user: {
            ...prev.user,
            activePanelSkin: res.activePanelSkin,
          },
        } : prev));
      }

      Alert.open('success', t('pantheon.themes.panelSkinActivated'));
    } catch (error) {
      catchError(Alert, error);
    }

    setBusySkin(null);
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="md"
      fullWidth
      PaperProps={{ sx: PANTHEON_UI.modalPaper }}
    >
      <Box sx={PANTHEON_UI.modalHeader}>
        <Typography component="h2" sx={PANTHEON_UI.modalHeaderTitle}>
          <Palette />
          {t('pantheon.themes.title')}
        </Typography>
        <Stack direction="row" spacing={1} alignItems="center">
          {user && (
            <Chip
              icon={<Diamond sx={{ fontSize: '16px !important' }} />}
              label={user.diamonds}
              size="small"
              sx={{
                bgcolor: PANTHEON_COLORS.parchment,
                color: PANTHEON_COLORS.textPrimary,
                fontWeight: 800,
              }}
            />
          )}
          <IconButton
            size="small"
            onClick={handleClose}
            aria-label={t('pantheon.close')}
            sx={PANTHEON_UI.modalCloseIcon}
          >
            <Close />
          </IconButton>
        </Stack>
      </Box>

      <DialogContent sx={{ p: 2.5 }}>
        {/* Panel Skin Selector (Wood vs Olympus Marble) */}
        <Typography
          sx={{
            color: PANTHEON_COLORS.textPrimary,
            fontWeight: 900,
            fontSize: 14,
            mb: 1,
            textTransform: 'uppercase',
            letterSpacing: '0.03em',
          }}
        >
          {t('pantheon.themes.panelSkinsTitle')}
        </Typography>
        <Grid container spacing={1.5} sx={{ mb: 2.5 }}>
          {PANTHEON_PANEL_SKINS.map((skinDef) => {
            const isSkinActive = activePanelSkin.id === skinDef.id;
            const isSkinBusy = busySkin === skinDef.id;

            return (
              <Grid item xs={12} sm={6} key={skinDef.id}>
                <Box
                  sx={{
                    ...PANTHEON_UI.cardEquipped,
                    p: 1.25,
                    borderColor: isSkinActive ? '#2E7D32' : PANTHEON_COLORS.woodBorder,
                    borderWidth: isSkinActive ? 2.5 : 1.5,
                  }}
                >
                  <Box
                    sx={{
                      height: 44,
                      borderRadius: 1,
                      mb: 0.75,
                      border: `2px solid ${skinDef.palette.outerBorder}`,
                      backgroundImage: `url(${skinDef.headerFriezeImage})`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      px: 1,
                    }}
                  >
                    <Chip
                      size="small"
                      label={skinDef.name[localeKey]}
                      sx={{
                        height: 20,
                        fontSize: 10.5,
                        fontWeight: 800,
                        bgcolor: skinDef.palette.headerBannerBg,
                        color: skinDef.palette.headerTitleColor,
                        border: `1px solid ${skinDef.palette.headerBannerBorder}`,
                      }}
                    />
                    {isSkinActive && (
                      <Chip
                        size="small"
                        icon={<CheckCircle sx={{
                          fontSize: '13px !important',
                          color: '#FFFFFF !important',
                        }} />}
                        label={t('pantheon.themes.activeBadge')}
                        sx={{
                          height: 20,
                          fontSize: 10,
                          fontWeight: 800,
                          bgcolor: '#1B5E20',
                          color: '#FFFFFF',
                        }}
                      />
                    )}
                  </Box>
                  <Typography
                    sx={{
                      color: PANTHEON_COLORS.textSecondary,
                      fontSize: 11.5,
                      mb: 1,
                      minHeight: 30,
                    }}
                  >
                    {skinDef.description[localeKey]}
                  </Typography>
                  <Button
                    size="small"
                    fullWidth
                    disabled={isSkinActive || isSkinBusy}
                    onClick={() => {
                      void handleSelectPanelSkin(skinDef.id);
                    }}
                    sx={{
                      ...PANTHEON_UI.primaryGreenBtn,
                      fontSize: 11.5,
                    }}
                  >
                    {isSkinActive
                      ? t('pantheon.themes.activeBadge')
                      : t('pantheon.themes.activate')}
                  </Button>
                </Box>
              </Grid>
            );
          })}
        </Grid>

        <Typography
          sx={{
            color: PANTHEON_COLORS.textPrimary,
            fontWeight: 900,
            fontSize: 14,
            mb: 0.5,
            textTransform: 'uppercase',
            letterSpacing: '0.03em',
          }}
        >
          {t('pantheon.themes.backgroundsTitle')}
        </Typography>
        <Typography
          variant="body2"
          sx={{
            color: PANTHEON_COLORS.textSecondary,
            fontWeight: 600,
            mb: 2,
          }}
        >
          {t('pantheon.themes.subtitle')}
        </Typography>

        <Grid container spacing={1.5}>
          {PANTHEON_CELL_THEMES.map((themeDef) => {
            const isUnlocked = themeDef.free || unlockedSet.has(themeDef.id);
            const isActive = activeThemeId === themeDef.id;
            const isPreviewing = previewThemeId === themeDef.id;
            const isBusy = busyTheme === themeDef.id;

            return (
              <Grid item xs={12} sm={6} key={themeDef.id}>
                <Box
                  sx={{
                    ...PANTHEON_UI.cardEquipped,
                    p: 1.5,
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    borderColor: isActive
                      ? '#2E7D32'
                      : PANTHEON_COLORS.woodBorder,
                    borderWidth: isActive ? 2.5 : 1.5,
                  }}
                >
                  <Box>
                    <Box
                      sx={{
                        height: 68,
                        borderRadius: 1.25,
                        mb: 1,
                        border: `1.5px solid ${PANTHEON_COLORS.woodDark}`,
                        background: themeDef.palette.skyGradient,
                        position: 'relative',
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        p: 0.75,
                      }}
                    >
                      <Box
                        sx={{
                          position: 'absolute',
                          inset: 0,
                          background: themeDef.palette.horizonGlow,
                        }}
                      />
                      <Chip
                        size="small"
                        label={themeDef.free
                          ? t('pantheon.themes.freeBadge')
                          : `${themeDef.priceDiamonds} 💎`}
                        sx={{
                          position: 'relative',
                          zIndex: 1,
                          height: 20,
                          fontSize: 10.5,
                          fontWeight: 800,
                          bgcolor: themeDef.free ? '#2E7D32' : '#1565C0',
                          color: '#FFFFFF',
                        }}
                      />
                      {isActive && (
                        <Chip
                          size="small"
                          icon={<CheckCircle sx={{
                            fontSize: '14px !important',
                            color: '#FFFFFF !important',
                          }} />}
                          label={t('pantheon.themes.activeBadge')}
                          sx={{
                            position: 'relative',
                            zIndex: 1,
                            height: 20,
                            fontSize: 10,
                            fontWeight: 800,
                            bgcolor: '#1B5E20',
                            color: '#FFFFFF',
                          }}
                        />
                      )}
                    </Box>

                    <Typography
                      sx={{
                        color: PANTHEON_COLORS.textPrimary,
                        fontWeight: 800,
                        fontSize: 14,
                        mb: 0.25,
                      }}
                    >
                      {themeDef.name[localeKey]}
                    </Typography>
                    <Typography
                      sx={{
                        color: PANTHEON_COLORS.textSecondary,
                        fontSize: 12,
                        lineHeight: 1.35,
                        mb: 1.25,
                      }}
                    >
                      {themeDef.description[localeKey]}
                    </Typography>
                  </Box>

                  <Stack direction="row" spacing={1}>
                    <Button
                      size="small"
                      startIcon={<Visibility sx={{ fontSize: 15 }} />}
                      onClick={() => onPreviewTheme(isPreviewing ? null : themeDef.id)}
                      sx={{
                        ...PANTHEON_UI.secondaryBtn,
                        px: 1.25,
                        fontSize: 11.5,
                      }}
                    >
                      {isPreviewing
                        ? t('pantheon.themes.stopPreview')
                        : t('pantheon.themes.preview')}
                    </Button>
                    {isUnlocked ? (
                      <Button
                        size="small"
                        disabled={isActive || isBusy}
                        onClick={() => {
                          void handleActivate(themeDef.id);
                        }}
                        sx={{
                          ...PANTHEON_UI.primaryGreenBtn,
                          flex: 1,
                          fontSize: 11.5,
                        }}
                      >
                        {isActive
                          ? t('pantheon.themes.activeBadge')
                          : t('pantheon.themes.activate')}
                      </Button>
                    ) : (
                      <Button
                        size="small"
                        startIcon={<Lock sx={{ fontSize: 14 }} />}
                        disabled={isBusy}
                        onClick={() => {
                          void handleUnlock(themeDef.id);
                        }}
                        sx={{
                          ...PANTHEON_UI.primaryOrangeBtn,
                          flex: 1,
                          fontSize: 11.5,
                        }}
                      >
                        {t('pantheon.themes.unlock', { price: themeDef.priceDiamonds })}
                      </Button>
                    )}
                  </Stack>
                </Box>
              </Grid>
            );
          })}
        </Grid>
      </DialogContent>

      <DialogActions sx={{
        px: 2.5,
        py: 1.25,
        bgcolor: PANTHEON_COLORS.parchmentDark,
        borderTop: `1.5px solid ${PANTHEON_COLORS.woodBorder}`,
      }}>
        <Button onClick={handleClose} sx={PANTHEON_UI.secondaryBtn}>
          {t('pantheon.close')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
