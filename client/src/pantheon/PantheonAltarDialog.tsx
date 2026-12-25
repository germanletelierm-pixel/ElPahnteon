import {
  aggregatePantheonGodBonuses,
  CalculatedBrute,
  getGodProgressLevelsMap,
  getGodUnlockedNodesMap,
  keys,
  PantheonGodsStateResponse,
} from '@labrute/core';
import type { GodName, WeaponName } from '@labrute/prisma';
import {
  AutoAwesome, Close, Star,
} from '@mui/icons-material';
import {
  Box, Button, CircularProgress, Dialog, IconButton, Stack, Typography,
} from '@mui/material';
import React, {
  useCallback, useEffect, useMemo, useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { useAlert } from '../hooks/useAlert';
import { useLanguage } from '../hooks/useLanguage';
import { useServer } from '../hooks/useServer';
import { catchError } from '../utils/catchError';
import { PantheonPetsTab } from './PantheonPetsTab';
import { PantheonRadialTreeTab } from './PantheonRadialTreeTab';
import { PantheonWeaponsTab } from './PantheonWeaponsTab';
import { PANTHEON_COLORS } from './pantheonUiTheme';

export type PantheonHubTab = 'pantheon' | 'weapons' | 'pets';

type PantheonAltarDialogProps = {
  open: boolean;
  onClose: () => void;
  bruteName: string;
  brute?: CalculatedBrute;
  isOwner: boolean;
  initialTab?: PantheonHubTab;
  onUpdated: (state: PantheonGodsStateResponse) => void;
  onBeltSaved?: (savedBelt: WeaponName[]) => void;
};

const RIVET_SX = {
  width: 8,
  height: 8,
  borderRadius: '50%',
  bgcolor: '#C49A45',
  border: '1px solid #4A3214',
  boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.4)',
  flexShrink: 0,
};

export const PantheonAltarDialog = ({
  open,
  onClose,
  bruteName,
  brute,
  isOwner,
  initialTab = 'pantheon',
  onUpdated,
  onBeltSaved,
}: PantheonAltarDialogProps) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const localeKey = language === 'es' ? 'es' : 'en';
  const Server = useServer();
  const Alert = useAlert();

  const [activeTab, setActiveTab] = useState<PantheonHubTab>(initialTab);
  const [state, setState] = useState<PantheonGodsStateResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
    }
  }, [initialTab, open]);

  const loadState = useCallback(async () => {
    setLoading(true);

    try {
      const response = await Server.Pantheon.getGods(bruteName);

      setState(response);
      onUpdated(response);
    } catch (error) {
      catchError(Alert, error);
    } finally {
      setLoading(false);
    }
  }, [Alert, Server.Pantheon, bruteName, onUpdated]);

  useEffect(() => {
    if (open && bruteName) {
      void loadState();
    }
  }, [bruteName, loadState, open]);

  const handleSelectGod = useCallback(async (god: GodName) => {
    setBusy(true);

    try {
      const updated = await Server.Pantheon.selectGod(bruteName, god);

      setState(updated);
      onUpdated(updated);
      Alert.open('success', t('pantheon.gods.selectedSuccess', { god: god.toUpperCase() }));
    } catch (error) {
      catchError(Alert, error);
    } finally {
      setBusy(false);
    }
  }, [Alert, Server.Pantheon, bruteName, onUpdated, t]);

  const handleUpgradeNode = useCallback(async (nodeId: string) => {
    setBusy(true);

    try {
      const updated = await Server.Pantheon.upgradeGod(bruteName, nodeId);

      setState(updated);
      onUpdated(updated);
      Alert.open('success', t('pantheon.gods.upgradedSuccess'));
    } catch (error) {
      catchError(Alert, error);
    } finally {
      setBusy(false);
    }
  }, [Alert, Server.Pantheon, bruteName, onUpdated, t]);

  const handleChooseSupreme = useCallback(async (supremeSkillId: string) => {
    setBusy(true);

    try {
      const updated = await Server.Pantheon.chooseSupreme(bruteName, supremeSkillId);

      setState(updated);
      onUpdated(updated);
      Alert.open('success', t('pantheon.gods.supremeSuccess'));
    } catch (error) {
      catchError(Alert, error);
    } finally {
      setBusy(false);
    }
  }, [Alert, Server.Pantheon, bruteName, onUpdated, t]);

  const fallbackBonuses = useMemo(() => {
    if (state) {
      return state.bonuses;
    }

    const godLevels = getGodProgressLevelsMap(brute?.godProgress);
    const godUnlockedNodes = getGodUnlockedNodesMap(brute?.godProgress);

    return aggregatePantheonGodBonuses(godLevels, {
      isGodState: brute?.isGodState,
      isFallenGod: brute?.isFallenGod,
      supremeSkill: brute?.supremeSkill,
      godUnlockedNodes,
    });
  }, [brute, state]);

  const ownedWeapons = useMemo(() => (brute ? keys(brute.weapons) : []), [brute]);
  const ownedPets = useMemo(() => (brute ? keys(brute.pets) : []), [brute]);

  const tabButtonSx = (active: boolean) => ({
    px: 2.25,
    py: 0.7,
    fontSize: 14,
    fontWeight: 900,
    borderRadius: 1.25,
    textTransform: 'none',
    color: active ? '#2B180E' : '#FFF8E7',
    bgcolor: active ? PANTHEON_COLORS.parchment : '#7A4924',
    border: `2px solid ${active ? '#FFD54F' : '#3D220E'}`,
    borderBottom: `4px solid ${active ? '#B8860B' : '#2A1608'}`,
    boxShadow: active ? '0 0 10px rgba(255, 213, 79, 0.35)' : 'none',
    '&:hover': {
      bgcolor: active ? PANTHEON_COLORS.slotEmpty : '#8C552B',
    },
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth={false}
      PaperProps={{
        sx: {
          width: '95vw',
          height: '90vh',
          maxWidth: '95vw',
          maxHeight: '90vh',
          m: 1,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          borderRadius: 2.5,
          bgcolor: '#231C16',
          border: `4px solid ${PANTHEON_COLORS.wood}`,
          boxShadow: '0 16px 48px rgba(10, 5, 0, 0.75)',
        },
      }}
    >
      {/* Top Nailed Wood Bar */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1.5,
          px: 2,
          py: 1,
          bgcolor: PANTHEON_COLORS.wood,
          borderBottom: `3px solid ${PANTHEON_COLORS.woodDark}`,
          boxShadow: 'inset 0 2px 0 rgba(255,220,160,0.18)',
          flexShrink: 0,
        }}
      >
        {/* Left Brand Emblem */}
        <Stack direction="row" spacing={1} alignItems="center">
          <Box sx={RIVET_SX} />
          <AutoAwesome sx={{
            color: '#FFD54F',
            fontSize: 22,
          }} />
          <Typography
            sx={{
              color: PANTHEON_COLORS.headerText,
              fontWeight: 900,
              fontSize: {
                xs: 15,
                sm: 19,
              },
              letterSpacing: 0.7,
              textShadow: '0 2px 4px rgba(0,0,0,0.65)',
            }}
          >
            {t('pantheon.hub.logo')}
          </Typography>
        </Stack>

        {/* Center 4 Nailed-Wood-Plaque Tabs */}
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
          <Button
            onClick={onClose}
            sx={tabButtonSx(false)}
          >
            {t('pantheon.hub.tabCell')}
          </Button>
          <Button
            onClick={() => setActiveTab('pantheon')}
            sx={tabButtonSx(activeTab === 'pantheon')}
          >
            {t('pantheon.hub.tabPantheon')}
          </Button>
          <Button
            onClick={() => setActiveTab('weapons')}
            sx={tabButtonSx(activeTab === 'weapons')}
          >
            {t('pantheon.hub.tabWeapons')}
          </Button>
          <Button
            onClick={() => setActiveTab('pets')}
            sx={tabButtonSx(activeTab === 'pets')}
          >
            {t('pantheon.hub.tabPets')}
          </Button>
        </Stack>

        {/* Right Divine Points Parchment Badge + Red Close Button */}
        <Stack direction="row" spacing={1} alignItems="center">
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.6,
              px: 1.5,
              py: 0.45,
              borderRadius: 1.5,
              bgcolor: PANTHEON_COLORS.parchment,
              border: `2px solid ${PANTHEON_COLORS.woodDark}`,
              color: PANTHEON_COLORS.textPrimary,
              fontWeight: 900,
              fontSize: 13.5,
            }}
          >
            <Star sx={{
              color: '#D4A017',
              fontSize: 18,
            }} />
            <span>
              {t('pantheon.hub.divinePointsBadge', {
                points: state?.availableDivinePoints ?? 0,
              })}
            </span>
          </Box>
          <IconButton
            onClick={onClose}
            aria-label={t('pantheon.close')}
            sx={{
              width: 36,
              height: 36,
              borderRadius: 1.25,
              bgcolor: '#C62828',
              color: '#FFFFFF',
              border: '2px solid #781515',
              borderBottom: '3px solid #5C0F0F',
              '&:hover': { bgcolor: '#E53935' },
            }}
          >
            <Close fontSize="small" />
          </IconButton>
          <Box sx={RIVET_SX} />
        </Stack>
      </Box>

      {/* Hub Content */}
      {activeTab === 'pantheon' && (
        loading && !state ? (
          <Box sx={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <CircularProgress sx={{ color: '#FFD54F' }} />
          </Box>
        ) : state && (
          <PantheonRadialTreeTab
            state={state}
            localeKey={localeKey}
            isOwner={isOwner}
            busy={busy}
            onSelectGod={(god) => {
              void handleSelectGod(god);
            }}
            onUpgradeNode={(nodeId) => {
              void handleUpgradeNode(nodeId);
            }}
            onChooseSupreme={(supremeSkillId) => {
              void handleChooseSupreme(supremeSkillId);
            }}
          />
        )
      )}

      {activeTab === 'weapons' && (
        <PantheonWeaponsTab
          bruteName={bruteName}
          isOwner={isOwner}
          ownedWeapons={ownedWeapons}
          currentBelt={brute?.weaponBelt ?? []}
          localeKey={localeKey}
          onBeltSaved={(saved) => {
            if (onBeltSaved) {
              onBeltSaved(saved);
            }
          }}
        />
      )}

      {activeTab === 'pets' && (
        <PantheonPetsTab
          ownedPets={ownedPets}
          petProgress={brute?.brutePets ?? []}
          bonuses={fallbackBonuses}
        />
      )}
    </Dialog>
  );
};
