import {
  aggregatePantheonGodBonuses,
  BruteEquipmentItemDTO,
  BrutePetProgress,
  BruteWeaponItemDTO,
  CalculatedBrute,
  getGodProgressLevelsMap,
  getGodUnlockedNodesMap,
  getTotalDivinePointsForLevel,
  getUnlockedPantheonAuras,
  getValidatedEquippedAura,
  keys,
  PANTHEON_FALLEN_GOD_RITUAL_WINS,
  PANTHEON_GOD_MAX_TREE_LEVEL,
  PANTHEON_GOD_UNLOCK_LEVEL,
  PANTHEON_MAX_GODS_PER_BRUTE,
  PANTHEON_SUPREME_LEVEL,
  PANTHEON_TOTAL_GOD_NODES,
  PantheonGodsStateResponse,
  PantheonHeroAppearance,
  resolveUnlockedGodNodeIds,
} from '@labrute/core';
import type {
  Gender,
  GodName,
  WeaponName,
} from '@labrute/prisma';
import {
  AutoAwesome, Close, Star,
} from '@mui/icons-material';
import {
  Box, Button, CircularProgress, Dialog, IconButton, Stack, Typography,
} from '@mui/material';
import React, {
  useCallback, useEffect, useMemo, useRef, useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { useAlert } from '../hooks/useAlert';
import { useAuth } from '../hooks/useAuth';
import { useConfirm } from '../hooks/useConfirm';
import { useLanguage } from '../hooks/useLanguage';
import { useServer } from '../hooks/useServer';
import { catchError } from '../utils/catchError';
import { BrutePlaqueButton } from './BrutePlaqueButton';
import { PantheonAurasTab } from './PantheonAurasTab';
import { PantheonPetsTab } from './PantheonPetsTab';
import { PantheonRadialTreeTab } from './PantheonRadialTreeTab';
import { PantheonWeaponsTab } from './PantheonWeaponsTab';
import { PANTHEON_COLORS } from './pantheonUiTheme';

export type PantheonHubTab = 'pantheon' | 'auras' | 'weapons' | 'pets';

type PantheonAltarDialogProps = {
  open: boolean;
  onClose: () => void;
  bruteName: string;
  brute?: CalculatedBrute;
  isOwner: boolean;
  initialTab?: PantheonHubTab;
  onUpdated: (state: PantheonGodsStateResponse) => void;
  onBeltSaved?: (savedBelt: WeaponName[]) => void;
  onWeaponItemsUpdated?: (items: BruteWeaponItemDTO[]) => void;
  onEquipmentUpdated?: (items: BruteEquipmentItemDTO[]) => void;
  onPetsUpdated?: (pets: BrutePetProgress[]) => void;
  onAppearanceUpdated?: (appearance: PantheonHeroAppearance, gender: Gender) => void;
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
  onWeaponItemsUpdated,
  onEquipmentUpdated,
  onPetsUpdated,
  onAppearanceUpdated,
}: PantheonAltarDialogProps) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const localeKey = language === 'es' ? 'es' : 'en';
  const Server = useServer();
  const Alert = useAlert();
  const Confirm = useConfirm();
  const { updateData } = useAuth();

  const [activeTab, setActiveTab] = useState<PantheonHubTab>(initialTab);
  const [state, setState] = useState<PantheonGodsStateResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const upgradingNodeIdRef = useRef<string | null>(null);
  const onUpdatedRef = useRef(onUpdated);

  onUpdatedRef.current = onUpdated;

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
      onUpdatedRef.current(response);
    } catch (error) {
      catchError(Alert, error);
    } finally {
      setLoading(false);
    }
  }, [Alert, Server.Pantheon, bruteName]);

  useEffect(() => {
    if (open && bruteName && isOwner) {
      void loadState();
    }
  }, [bruteName, isOwner, loadState, open]);

  const handleSelectGod = useCallback(async (god: GodName) => {
    setBusy(true);

    try {
      const updated = await Server.Pantheon.selectGod(bruteName, god);

      setState(updated);
      onUpdatedRef.current(updated);
      Alert.open('success', t('pantheon.gods.selectedSuccess', { god: god.toUpperCase() }));
    } catch (error) {
      catchError(Alert, error);
    } finally {
      setBusy(false);
    }
  }, [Alert, Server.Pantheon, bruteName, t]);

  const handleUpgradeNode = useCallback(async (nodeId: string) => {
    if (upgradingNodeIdRef.current === nodeId) {
      return;
    }

    const previousState = state;

    upgradingNodeIdRef.current = nodeId;

    // Optimistic socket illumination so consecutive node clicks feel instant.
    if (previousState?.activeGod && previousState.availableDivinePoints > 0) {
      const targetGod = previousState.activeGod;

      setState((prev) => {
        if (!prev || prev.activeGod !== targetGod) {
          return prev;
        }

        const existingRow = prev.progress.find((r) => r.god === targetGod);

        const nextUnlocked = existingRow?.unlockedNodeIds
          ? [...existingRow.unlockedNodeIds]
          : [];

        if (nextUnlocked.includes(nodeId)) {
          return prev;
        }

        nextUnlocked.push(nodeId);
        const nextLevel = Math.min(PANTHEON_GOD_MAX_TREE_LEVEL, nextUnlocked.length);

        const nextProgress = existingRow
          ? prev.progress.map((r) => (r.god === targetGod
            ? {
              ...r,
              level: nextLevel,
              unlockedNodeIds: nextUnlocked,
            }
            : r))
          : [
            ...prev.progress,
            {
              god: targetGod,
              level: nextLevel,
              unlockedNodeIds: nextUnlocked,
              completedAt: null,
              order: prev.progress.length + 1,
            },
          ];

        const spentDivinePoints = prev.spentDivinePoints + 1;

        const completedGodsCount = nextProgress.filter(
          (r) => r.level >= PANTHEON_GOD_MAX_TREE_LEVEL,
        ).length;

        const hasIncompleteActiveGod = nextLevel < PANTHEON_GOD_MAX_TREE_LEVEL;

        return {
          ...prev,
          progress: nextProgress,
          spentDivinePoints,
          totalNodesCompleted: spentDivinePoints,
          availableDivinePoints: Math.max(0, prev.availableDivinePoints - 1),
          completedGodsCount,
          hasIncompleteActiveGod,
        };
      });
    }

    try {
      const updated = await Server.Pantheon.upgradeGod(bruteName, nodeId);

      setState(updated);
      onUpdatedRef.current(updated);

      const justCompletedGod = Boolean(
        previousState
        && updated.completedGodsCount > previousState.completedGodsCount,
      );

      if (justCompletedGod) {
        Alert.open('success', t('pantheon.gods.upgradedSuccess'));
      }
    } catch (error) {
      if (previousState) {
        setState(previousState);
      }

      catchError(Alert, error);
    } finally {
      upgradingNodeIdRef.current = null;
    }
  }, [Alert, Server.Pantheon, bruteName, state, t]);

  const handleChooseSupreme = useCallback(async (supremeSkillId: string) => {
    setBusy(true);

    try {
      const updated = await Server.Pantheon.chooseSupreme(bruteName, supremeSkillId);

      setState(updated);
      onUpdatedRef.current(updated);
      Alert.open('success', t('pantheon.gods.supremeSuccess'));
    } catch (error) {
      catchError(Alert, error);
    } finally {
      setBusy(false);
    }
  }, [Alert, Server.Pantheon, bruteName, t]);

  const handleSetAura = useCallback(async (aura: GodName | null) => {
    setBusy(true);

    try {
      const updated = await Server.Pantheon.setAura(bruteName, aura);

      setState(updated);
      onUpdatedRef.current(updated);
      Alert.open(
        'success',
        aura ? t('pantheon.auras.equippedSuccess') : t('pantheon.auras.unequippedSuccess'),
      );
    } catch (error) {
      catchError(Alert, error);
    } finally {
      setBusy(false);
    }
  }, [Alert, Server.Pantheon, bruteName, t]);

  const handleResetGods = useCallback(() => {
    const cost = state?.respecCostGold ?? 0;

    const confirmMessage = cost > 0
      ? t('pantheon.gods.resetConfirmPaid', { cost })
      : t('pantheon.gods.resetConfirmFree');

    Confirm.open(t('pantheon.gods.resetTitle'), confirmMessage, () => {
      setBusy(true);

      Server.Pantheon.resetGods(bruteName).then((updated) => {
        setState(updated);
        onUpdatedRef.current(updated);

        if (typeof updated.gold === 'number') {
          const nextGold = updated.gold;

          updateData((prev) => (prev ? {
            ...prev,
            gold: nextGold,
          } : null));
        }

        Alert.open('success', t('pantheon.gods.resetSuccess'));
      }).catch(catchError(Alert)).finally(() => {
        setBusy(false);
      });
    });
  }, [Alert, Confirm, Server.Pantheon, bruteName, state?.respecCostGold, t, updateData]);

  const fallbackState = useMemo<PantheonGodsStateResponse | null>(() => {
    if (!brute) {
      return null;
    }

    const progressRows = (brute.godProgress ?? []).map((row) => ({
      god: row.god,
      level: row.level,
      unlockedNodeIds: resolveUnlockedGodNodeIds(row.god, row.level, row.unlockedNodeIds),
      completedAt: row.completedAt ? String(row.completedAt) : null,
      order: row.order,
    }));

    const godLevels = getGodProgressLevelsMap(progressRows);
    const godUnlockedNodes = getGodUnlockedNodesMap(progressRows);

    const bonuses = aggregatePantheonGodBonuses(godLevels, {
      isGodState: brute.isGodState,
      isFallenGod: brute.isFallenGod,
      supremeSkill: brute.supremeSkill,
      godUnlockedNodes,
    });

    const totalDivinePoints = getTotalDivinePointsForLevel(brute.level);
    const spentDivinePoints = progressRows.reduce((sum, row) => sum + row.level, 0);

    const completedGodsCount = progressRows.filter(
      (row) => row.level >= PANTHEON_GOD_MAX_TREE_LEVEL,
    ).length;

    const activeGodLevel = brute.activeGod
      ? (progressRows.find((r) => r.god === brute.activeGod)?.level ?? 0)
      : PANTHEON_GOD_MAX_TREE_LEVEL;

    const hasIncompleteActiveGod = progressRows.some(
      (row) => row.level > 0 && row.level < PANTHEON_GOD_MAX_TREE_LEVEL,
    ) || Boolean(brute.activeGod && activeGodLevel < PANTHEON_GOD_MAX_TREE_LEVEL);

    return {
      bruteName: brute.name,
      bruteLevel: brute.level,
      unlocked: brute.level >= PANTHEON_GOD_UNLOCK_LEVEL,
      unlockLevel: PANTHEON_GOD_UNLOCK_LEVEL,
      totalDivinePoints,
      spentDivinePoints,
      availableDivinePoints: Math.max(0, totalDivinePoints - spentDivinePoints),
      activeGod: brute.activeGod ?? null,
      equippedAura: getValidatedEquippedAura(brute.equippedAura, godLevels),
      unlockedAuras: getUnlockedPantheonAuras(godLevels),
      hasIncompleteActiveGod,
      progress: progressRows,
      completedGodsCount,
      totalNodesCompleted: spentDivinePoints,
      maxTotalNodes: PANTHEON_TOTAL_GOD_NODES,
      isGodState: Boolean(brute.isGodState),
      isFallenGod: Boolean(brute.isFallenGod),
      fallenGodRitualWins: brute.fallenGodRitualWins ?? 0,
      fallenGodRitualRequired: PANTHEON_FALLEN_GOD_RITUAL_WINS,
      inactivityDays: 0,
      lastActiveAt: new Date().toISOString(),
      supremeSkill: brute.supremeSkill ?? null,
      canChooseSupreme: brute.level >= PANTHEON_SUPREME_LEVEL
        && completedGodsCount >= PANTHEON_MAX_GODS_PER_BRUTE,
      respecCostGold: 0,
      bonuses,
    };
  }, [brute]);

  const effectiveState = state ?? fallbackState;

  const fallbackBonuses = useMemo(() => {
    if (effectiveState) {
      return effectiveState.bonuses;
    }

    return aggregatePantheonGodBonuses({});
  }, [effectiveState]);

  const ownedWeapons = useMemo(() => (brute ? keys(brute.weapons) : []), [brute]);
  const ownedPets = useMemo(() => (brute ? keys(brute.pets) : []), [brute]);

  const tabButtonSx = (active: boolean) => ({
    px: {
      xs: 0.9,
      md: 1.35,
    },
    py: 0.45,
    fontSize: {
      xs: 11.5,
      md: 13,
    },
    fontWeight: 900,
    whiteSpace: 'nowrap',
    minWidth: 'auto',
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
          flexWrap: {
            xs: 'wrap',
            md: 'nowrap',
          },
          gap: 0.75,
          px: {
            xs: 1,
            md: 1.5,
          },
          py: 0.85,
          bgcolor: PANTHEON_COLORS.wood,
          borderBottom: `3px solid ${PANTHEON_COLORS.woodDark}`,
          boxShadow: 'inset 0 2px 0 rgba(255,220,160,0.18)',
          flexShrink: 0,
        }}
      >
        {/* Left Brand Emblem */}
        <Stack
          direction="row"
          spacing={0.6}
          alignItems="center"
          sx={{ flexShrink: 0 }}
        >
          <Box sx={RIVET_SX} />
          <AutoAwesome sx={{
            color: '#FFD54F',
            fontSize: 18,
          }} />
          <Typography
            sx={{
              color: PANTHEON_COLORS.headerText,
              fontWeight: 900,
              fontSize: {
                xs: 13,
                md: 15.5,
              },
              letterSpacing: 0.5,
              whiteSpace: 'nowrap',
              textShadow: '0 2px 4px rgba(0,0,0,0.65)',
            }}
          >
            {t('pantheon.hub.logo')}
          </Typography>
        </Stack>

        {/* Center 5 Nailed-Wood-Plaque Tabs */}
        <Stack
          direction="row"
          spacing={0.5}
          alignItems="center"
          sx={{
            flexWrap: {
              xs: 'wrap',
              md: 'nowrap',
            },
            flexShrink: 1,
            minWidth: 0,
          }}
        >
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
            onClick={() => setActiveTab('auras')}
            sx={tabButtonSx(activeTab === 'auras')}
          >
            {t('pantheon.hub.tabAuras')}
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
        <Stack
          direction="row"
          spacing={0.75}
          alignItems="center"
          sx={{ flexShrink: 0 }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.4,
              px: 1,
              py: 0.35,
              borderRadius: 1.5,
              bgcolor: PANTHEON_COLORS.parchment,
              border: `2px solid ${PANTHEON_COLORS.woodDark}`,
              color: PANTHEON_COLORS.textPrimary,
              fontWeight: 900,
              fontSize: 12,
              whiteSpace: 'nowrap',
            }}
          >
            <Star sx={{
              color: '#D4A017',
              fontSize: 17,
            }} />
            <span>
              {t('pantheon.hub.divinePointsBadge', {
                points: effectiveState?.availableDivinePoints ?? 0,
              })}
            </span>
          </Box>
          <IconButton
            onClick={onClose}
            aria-label={t('pantheon.close')}
            sx={{
              width: 34,
              height: 34,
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
        loading && !effectiveState ? (
          <Box sx={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <CircularProgress sx={{ color: '#FFD54F' }} />
          </Box>
        ) : effectiveState && (
          <Box
            sx={{
              position: 'relative',
              flex: 1,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {isOwner && effectiveState.totalNodesCompleted > 0 && (
              <Box
                sx={{
                  position: 'absolute',
                  top: 12,
                  left: 12,
                  zIndex: 25,
                }}
              >
                <BrutePlaqueButton
                  variant="forge"
                  size="sm"
                  disabled={busy}
                  onClick={handleResetGods}
                >
                  {effectiveState.respecCostGold > 0
                    ? t('pantheon.gods.resetButtonPaid', { cost: effectiveState.respecCostGold })
                    : t('pantheon.gods.resetButtonFree')}
                </BrutePlaqueButton>
              </Box>
            )}
            <PantheonRadialTreeTab
              state={effectiveState}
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
          </Box>
        )
      )}

      {activeTab === 'auras' && effectiveState && (
        <PantheonAurasTab
          state={effectiveState}
          brute={brute}
          localeKey={localeKey}
          isOwner={isOwner}
          busy={busy}
          onSetAura={(aura) => {
            void handleSetAura(aura);
          }}
        />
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
          onWeaponItemsUpdated={onWeaponItemsUpdated}
          onEquipmentUpdated={onEquipmentUpdated}
          onAppearanceUpdated={onAppearanceUpdated}
        />
      )}

      {activeTab === 'pets' && (
        <PantheonPetsTab
          bruteName={bruteName}
          isOwner={isOwner}
          brute={brute}
          ownedPets={ownedPets}
          petProgress={brute?.brutePets ?? []}
          bonuses={fallbackBonuses}
          onPetsUpdated={onPetsUpdated}
        />
      )}
    </Dialog>
  );
};
