import {
  normalizePantheonWeaponBelt,
  PANTHEON_MAX_BELT_WEAPONS,
} from '@labrute/core';
import { WeaponName } from '@labrute/prisma';
import {
  Add, ArrowDownward, ArrowUpward, Close, RestartAlt,
} from '@mui/icons-material';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAlert } from '../hooks/useAlert';
import { useServer } from '../hooks/useServer';
import { catchError } from '../utils/catchError';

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

  const [draftBelt, setDraftBelt] = useState<WeaponName[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }

    setDraftBelt(normalizePantheonWeaponBelt(ownedWeapons, currentBelt));
  }, [currentBelt, open, ownedWeapons]);

  const availableWeapons = ownedWeapons.filter((weapon) => !draftBelt.includes(weapon));
  const isFull = draftBelt.length >= PANTHEON_MAX_BELT_WEAPONS;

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
    setDraftBelt(ownedWeapons.slice(0, PANTHEON_MAX_BELT_WEAPONS));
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

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        {t('pantheon.weaponBeltButton', {
          count: draftBelt.length,
          max: PANTHEON_MAX_BELT_WEAPONS,
        })}
      </DialogTitle>
      <DialogContent dividers>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          {t('pantheon.weaponBeltSubtitle')}
        </Typography>

        <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
          {t('pantheon.weaponBeltEquipped')}
        </Typography>
        {draftBelt.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {t('pantheon.weaponBeltEmpty')}
          </Typography>
        ) : (
          <List dense sx={{ mb: 1 }}>
            {draftBelt.map((weapon, index) => (
              <ListItem
                key={weapon}
                sx={{
                  border: 1,
                  borderColor: 'divider',
                  borderRadius: 1,
                  mb: 0.5,
                  py: 0.25,
                }}
                secondaryAction={(
                  <Stack direction="row" spacing={0.5}>
                    <IconButton
                      size="small"
                      disabled={index === 0}
                      onClick={() => moveItem(index, -1)}
                      aria-label={t('pantheon.moveUp')}
                    >
                      <ArrowUpward fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      disabled={index === draftBelt.length - 1}
                      onClick={() => moveItem(index, 1)}
                      aria-label={t('pantheon.moveDown')}
                    >
                      <ArrowDownward fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={() => removeItem(weapon)}
                      aria-label={t('pantheon.removeWeapon')}
                    >
                      <Close fontSize="small" />
                    </IconButton>
                  </Stack>
                )}
              >
                <Chip
                  size="small"
                  color="warning"
                  label={`#${index + 1}`}
                  sx={{
                    mr: 1.25,
                    fontWeight: 700,
                    minWidth: 38,
                  }}
                />
                <ListItemText primary={t(weapon)} />
              </ListItem>
            ))}
          </List>
        )}

        <Divider sx={{ my: 1.5 }} />

        <Box sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          mb: 1,
        }}>
          <Typography variant="subtitle2">
            {t('pantheon.weaponBeltAvailable')}
          </Typography>
          <Button
            size="small"
            startIcon={<RestartAlt />}
            onClick={autoFill}
          >
            {t('pantheon.weaponBeltAutoFill')}
          </Button>
        </Box>

        {availableWeapons.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            {t('pantheon.weaponBeltNoMore')}
          </Typography>
        ) : (
          <Stack direction="row" flexWrap="wrap" gap={0.75}>
            {availableWeapons.map((weapon) => (
              <Chip
                key={weapon}
                label={t(weapon)}
                icon={<Add />}
                clickable={!isFull}
                disabled={isFull}
                onClick={() => addItem(weapon)}
                variant="outlined"
              />
            ))}
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          {t('cancel')}
        </Button>
        <Button
          onClick={handleSave}
          variant="contained"
          color="success"
          disabled={saving}
        >
          {t('pantheon.saveBelt')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
