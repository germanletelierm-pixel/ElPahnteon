import {
  extractHeroEquippedVisuals,
  resolveBruteHeroAppearance,
  type CalculatedBrute,
  type PantheonHeroAppearance,
} from '@labrute/core';
import type { Gender } from '@labrute/prisma';
import { Dialog } from '@mui/material';
import React, {
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { useAlert } from '../hooks/useAlert';
import { useLanguage } from '../hooks/useLanguage';
import { useServer } from '../hooks/useServer';
import { catchError } from '../utils/catchError';
import { PantheonHeroEditor } from './hero/PantheonHeroEditor';

type PantheonHeroCustomizeDialogProps = {
  open: boolean;
  onClose: () => void;
  brute: CalculatedBrute;
  onSaved: (appearance: PantheonHeroAppearance, gender: Gender) => void;
};

export const PantheonHeroCustomizeDialog = ({
  open,
  onClose,
  brute,
  onSaved,
}: PantheonHeroCustomizeDialogProps) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const localeKey = language === 'es' ? 'es' : 'en';
  const Server = useServer();
  const Alert = useAlert();

  const initialAppearance = useMemo(
    () => resolveBruteHeroAppearance(brute),
    [brute],
  );

  const equippedVisuals = useMemo(
    () => extractHeroEquippedVisuals(brute.equipmentItems),
    [brute.equipmentItems],
  );

  const [draft, setDraft] = useState<PantheonHeroAppearance>(initialAppearance);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setDraft(initialAppearance);
    }
  }, [initialAppearance, open]);

  const handleSave = async () => {
    setSaving(true);

    try {
      const response = await Server.Pantheon.updateAppearance(brute.name, {
        appearance: draft,
      });

      onSaved(response.heroAppearance, response.gender);
      Alert.open('success', t('pantheon.hero.savedSuccess'));
      onClose();
    } catch (error) {
      catchError(Alert, error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      PaperProps={{
        sx: {
          bgcolor: 'transparent',
          boxShadow: 'none',
          overflow: 'visible',
          m: {
            xs: 1,
            sm: 2,
          },
        },
      }}
    >
      <PantheonHeroEditor
        mode="edit"
        appearance={draft}
        onChange={setDraft}
        localeKey={localeKey}
        equippedVisuals={equippedVisuals}
        name={brute.name}
        saving={saving}
        onSubmit={() => {
          void handleSave();
        }}
        onCancel={onClose}
      />
    </Dialog>
  );
};
