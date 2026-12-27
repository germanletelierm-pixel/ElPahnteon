import {
  BruteEquipmentItemDTO,
  BrutePetProgress,
  BruteWeaponItemDTO,
  getBruteGoldValue,
  getCalculatedBrute,
  getPantheonPanelSkin,
  getResetCost,
  keys,
  normalizePantheonWeaponBelt,
  PANTHEON_MAX_BELT_WEAPONS,
  PantheonGodsStateResponse,
  PantheonHeroAppearance,
} from '@labrute/core';
import {
  BruteReportReason, Gender, type GodName, WeaponName,
} from '@labrute/prisma';
import {
  FaceRetouchingNatural, GpsFixed, History, NavigateBefore, NavigateNext, Policy, Shield,
} from '@mui/icons-material';
import {
  Box, Fab, IconButton, Paper, Tooltip, useMediaQuery,
} from '@mui/material';
import React, {
  useCallback, useEffect, useMemo, useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import {
  useNavigate, useParams, Link as RouterLink,
} from 'react-router';
import { CellLog } from '../components/Cell/CellLog';
import { CellMain } from '../components/Cell/CellMain';
import { CellPets } from '../components/Cell/CellPets';
import { CellSkills } from '../components/Cell/CellSkills';
import { CellWeapons } from '../components/Cell/CellWeapons';
import { FantasyButton } from '../components/FantasyButton';
import { Page } from '../components/Page';
import { Text } from '../components/Text';
import { useAlert } from '../hooks/useAlert';
import { useAuth } from '../hooks/useAuth';
import { useBrute } from '../hooks/useBrute';
import { useConfirm } from '../hooks/useConfirm';
import { useLanguage } from '../hooks/useLanguage';
import { useStateAsync } from '../hooks/useStateAsync';
import { CellMobileView } from './mobile/CellMobileView';
import { AdSlot } from '../pantheon/AdSlot';
import { useServer } from '../hooks/useServer';
import { catchError } from '../utils/catchError';
import { WeaponBeltDialog } from '../pantheon/WeaponBeltDialog';
import { TrainingDummyDialog } from '../pantheon/TrainingDummyDialog';
import { BruteProfileHeader } from '../pantheon/BruteProfileHeader';
import { CellDivineSkillsTray } from '../pantheon/CellDivineSkillsTray';
import { PantheonAltarDialog, PantheonHubTab } from '../pantheon/PantheonAltarDialog';
import { PantheonHeroCustomizeDialog } from '../pantheon/PantheonHeroCustomizeDialog';
import { BrutePlaqueButton } from '../pantheon/BrutePlaqueButton';
import {
  CellColosseumActivities,
  useColosseumSummary,
} from '../pantheon/CellColosseumActivities';
import { WeekendEventBanner } from '../pantheon/WeekendEventBanner';
import { recalculateHookBrute } from '../pantheon/recalculateHookBrute';

/**
 * CellView component
 */
export const CellView = () => {
  const { t } = useTranslation('cell');
  const { bruteName } = useParams();
  const smallScreen = useMediaQuery('(max-width: 938px)');
  const { language } = useLanguage();
  const navigate = useNavigate();

  const {
    brute, updateBrute, owner,
  } = useBrute();

  const Confirm = useConfirm();
  const Alert = useAlert();

  const {
    modifiers, user, updateData,
  } = useAuth();

  const Server = useServer();
  const { data: logs } = useStateAsync([], Server.Log.list, bruteName || '');
  const { summary: colosseumSummary, refresh: refreshColosseum } = useColosseumSummary(brute?.name);
  const [beltDialogOpen, setBeltDialogOpen] = useState(false);
  const [dummyDialogOpen, setDummyDialogOpen] = useState(false);
  const [altarDialogOpen, setAltarDialogOpen] = useState(false);
  const [customizeDialogOpen, setCustomizeDialogOpen] = useState(false);
  const [hubInitialTab, setHubInitialTab] = useState<PantheonHubTab>('pantheon');

  const panelSkin = useMemo(
    () => getPantheonPanelSkin(user?.activePanelSkin ?? brute?.user?.activePanelSkin),
    [brute?.user?.activePanelSkin, user?.activePanelSkin],
  );

  const openHubTab = useCallback((tab: PantheonHubTab) => {
    setHubInitialTab(tab);
    setAltarDialogOpen(true);
  }, []);

  const ownedWeapons = useMemo(() => (brute ? keys(brute.weapons) : []), [brute]);

  const effectiveBeltCount = useMemo(() => (brute
    ? normalizePantheonWeaponBelt(ownedWeapons, brute.weaponBelt).length
    : 0), [brute, ownedWeapons]);

  const bruteId = brute?.id;

  const handleBeltSaved = useCallback((savedBelt: WeaponName[]) => {
    if (!bruteId) {
      return;
    }

    updateBrute((prev) => (prev ? {
      ...prev,
      weaponBelt: savedBelt,
    } : null));

    updateData((data) => (data ? {
      ...data,
      brutes: data.brutes.map((b) => (b.id === bruteId ? {
        ...b,
        weaponBelt: savedBelt,
      } : b)),
    } : null));
  }, [bruteId, updateBrute, updateData]);

  const handleGodsUpdated = useCallback((godState: PantheonGodsStateResponse) => {
    if (!bruteId) {
      return;
    }

    const patch = {
      activeGod: godState.activeGod as GodName | null,
      equippedAura: godState.equippedAura as GodName | null,
      supremeSkill: godState.supremeSkill,
      isGodState: godState.isGodState,
      isFallenGod: godState.isFallenGod,
      fallenGodRitualWins: godState.fallenGodRitualWins,
      godProgress: godState.progress,
    };

    updateBrute((prev) => (prev ? recalculateHookBrute(prev, patch) : null));

    updateData((data) => (data ? {
      ...data,
      brutes: data.brutes.map((b) => (b.id === bruteId
        ? recalculateHookBrute(b, patch)
        : b)),
    } : null));
  }, [bruteId, updateBrute, updateData]);

  const handleWeaponItemsUpdated = useCallback((items: BruteWeaponItemDTO[]) => {
    if (!bruteId) {
      return;
    }

    updateBrute((prev) => (prev ? {
      ...prev,
      weaponItems: items,
    } : null));

    updateData((data) => (data ? {
      ...data,
      brutes: data.brutes.map((b) => (b.id === bruteId ? {
        ...b,
        weaponItems: items,
      } : b)),
    } : null));
  }, [bruteId, updateBrute, updateData]);

  const handleEquipmentUpdated = useCallback((items: BruteEquipmentItemDTO[]) => {
    if (!bruteId) {
      return;
    }

    updateBrute((prev) => (prev
      ? recalculateHookBrute(prev, { equipmentItems: items })
      : null));

    updateData((data) => (data ? {
      ...data,
      brutes: data.brutes.map((b) => (b.id === bruteId
        ? recalculateHookBrute(b, { equipmentItems: items })
        : b)),
    } : null));
  }, [bruteId, updateBrute, updateData]);

  const handlePetsUpdated = useCallback((pets: BrutePetProgress[]) => {
    if (!bruteId) {
      return;
    }

    updateBrute((prev) => (prev ? {
      ...prev,
      brutePets: pets,
    } : null));

    updateData((data) => (data ? {
      ...data,
      brutes: data.brutes.map((b) => (b.id === bruteId ? {
        ...b,
        brutePets: pets,
      } : b)),
    } : null));
  }, [bruteId, updateBrute, updateData]);

  const handleAppearanceUpdated = useCallback((
    heroAppearance: PantheonHeroAppearance,
    gender: Gender,
  ) => {
    if (!bruteId) {
      return;
    }

    updateBrute((prev) => (prev ? {
      ...prev,
      heroAppearance,
      gender,
    } : null));

    updateData((data) => (data ? {
      ...data,
      brutes: data.brutes.map((b) => (b.id === bruteId ? {
        ...b,
        heroAppearance,
        gender,
      } : b)),
    } : null));
  }, [bruteId, updateBrute, updateData]);

  // Sacrifice brute
  const confirmSacrifice = useCallback(() => {
    if (!brute) {
      return;
    }

    Confirm.open(t('sacrifice'), t('sacrificeConfirm', { gold: getBruteGoldValue(brute) }), () => {
      Server.Brute.sacrifice(brute.name).then(({ gold }) => {
        Alert.open('success', t('sacrificeSuccess', { gold }));
        navigate('/');

        // Update user data
        updateData((data) => (data ? ({
          ...data,
          gold: (data.gold || 0) + gold,
          brutes: data.brutes.filter((b) => b.id !== brute.id),
        }) : null));
      }).catch(catchError(Alert));
    });
  }, [Alert, Confirm, Server.Brute, brute, navigate, t, updateData]);

  const switchBrute = useCallback((side: number) => {
    if (!user || !brute || !user.brutes || !owner) {
      return;
    }

    const currentBruteIndex = user.brutes.findIndex((bruteTemp) => bruteTemp.id === brute.id);

    if (currentBruteIndex < 0) {
      return;
    }

    let newBrute = user.brutes[(currentBruteIndex + side) % user.brutes.length];

    if (currentBruteIndex === 0 && side === -1) {
      newBrute = user.brutes[user.brutes.length - 1];
    }

    if (!newBrute) {
      return;
    }

    Confirm.close();

    navigate(`/${newBrute.name}/cell`);
  }, [Confirm, brute, navigate, owner, user]);

  // Reset brute
  const confirmReset = useCallback(() => {
    if (!brute) {
      return;
    }

    Confirm.open(t('reset'), t(brute.eventId ? 'resetEventConfirm' : 'resetConfirm', { gold: getResetCost(brute) }), () => {
      Server.Brute.reset(brute.name).then((newBrute) => {
        Alert.open('success', t('resetSuccess'));

        const calculatedBrute = getCalculatedBrute(newBrute, modifiers);

        // Update user data
        updateData((data) => {
          if (!data) {
            return null;
          }

          return {
            ...data,
            gold: data.gold - getResetCost(brute),
            brutes: data.brutes.map((b) => (b.name === brute.name
              ? calculatedBrute
              : b)),
          };
        });

        // Update brute data
        updateBrute(calculatedBrute);
      }).catch(catchError(Alert));
    });
  }, [Alert, Confirm, Server.Brute, brute, modifiers, t, updateBrute, updateData]);

  // Report brute
  const confirmReport = useCallback(() => {
    if (!brute) {
      return;
    }

    Confirm.open(t('reportName'), t('reportConfirm', { brute: brute.name }), () => {
      Server.BruteReport.send(brute.name, BruteReportReason.name).then(() => {
        Alert.open('success', t('reportSuccess'));
      }).catch(catchError(Alert));
    });
  }, [Alert, Confirm, Server.BruteReport, brute, t]);

  // Handle keys
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        switchBrute(-1);
      }

      if (event.key === 'ArrowRight') {
        switchBrute(1);
      }
    };

    document.addEventListener('keydown', handleKey);

    return () => {
      document.removeEventListener('keydown', handleKey);
    };
  }, [switchBrute]);

  // Handle swipe
  useEffect(() => {
    if (!owner) {
      return () => { };
    }

    let touchstartX = 0;
    let touchstartY = 0;
    let touchendX = 0;
    let touchendY = 0;

    const checkSwipe = () => {
      const deltaX = touchendX - touchstartX;
      const deltaY = touchendY - touchstartY;

      if (Math.abs(deltaY) > Math.abs(deltaX)) {
        return;
      } // Ignore swipe if Y is more important than X

      if (deltaX > 120) {
        switchBrute(-1);
      }

      if (deltaX < -120) {
        switchBrute(1);
      }
    };

    const handlerStart = (e: TouchEvent) => {
      touchstartX = e.changedTouches[0]?.screenX ?? touchstartX;
      touchstartY = e.changedTouches[0]?.screenY ?? touchstartY;
    };

    const handlerEnd = (e: TouchEvent) => {
      touchendX = e.changedTouches[0]?.screenX ?? touchendX;
      touchendY = e.changedTouches[0]?.screenY ?? touchendY;
      checkSwipe();
    };

    document.addEventListener('touchstart', handlerStart);
    document.addEventListener('touchend', handlerEnd);

    return () => {
      document.removeEventListener('touchstart', handlerStart);
      document.removeEventListener('touchend', handlerEnd);
    };
  }, [brute, navigate, owner, switchBrute]);

  const previousBruteArrow = owner && (
    <Tooltip title={t('previousBrute')}>
      <Fab
        size="small"
        onClick={() => switchBrute(-1)}
        color="primary"
        sx={{
          position: 'fixed',
          left: 8,
          top: '50%',
          transform: 'translateY(-50%)',
          zIndex: 100,
        }}
      >
        <NavigateBefore sx={{
          color: 'secondary.main',
          cursor: 'pointer',
          m: 'auto',
        }} />
      </Fab>
    </Tooltip>
  );

  const nextBruteArrow = owner && (
    <Tooltip title={t('nextBrute')}>
      <Fab
        size="small"
        onClick={() => switchBrute(1)}
        color="primary"
        sx={{
          position: 'fixed',
          right: 8,
          top: '50%',
          transform: 'translateY(-50%)',
          zIndex: 100,
        }}
      >
        <NavigateNext sx={{
          color: 'secondary.main',
          cursor: 'pointer',
          m: 'auto',
        }} />
      </Fab>
    </Tooltip>
  );

  return brute && (smallScreen
    ? (
      <>
        {previousBruteArrow}
        <CellMobileView
          logs={logs}
          language={language}
          confirmReport={confirmReport}
          confirmSacrifice={confirmSacrifice}
          confirmReset={confirmReset}
          onOpenWeaponBelt={() => openHubTab('weapons')}
          onOpenTrainingDummy={() => setDummyDialogOpen(true)}
          onOpenAltar={() => openHubTab('pantheon')}
          weaponBeltCount={effectiveBeltCount}
          colosseumSummary={colosseumSummary}
          onRefreshColosseum={refreshColosseum}
        />
        <PantheonAltarDialog
          open={altarDialogOpen}
          onClose={() => setAltarDialogOpen(false)}
          bruteName={brute.name}
          brute={brute}
          isOwner={Boolean(owner)}
          initialTab={hubInitialTab}
          onUpdated={handleGodsUpdated}
          onBeltSaved={handleBeltSaved}
          onWeaponItemsUpdated={handleWeaponItemsUpdated}
          onEquipmentUpdated={handleEquipmentUpdated}
          onPetsUpdated={handlePetsUpdated}
          onAppearanceUpdated={handleAppearanceUpdated}
        />
        {owner && (
          <>
            <WeaponBeltDialog
              open={beltDialogOpen}
              onClose={() => setBeltDialogOpen(false)}
              bruteName={brute.name}
              ownedWeapons={ownedWeapons}
              currentBelt={brute.weaponBelt}
              onSaved={handleBeltSaved}
            />
            <TrainingDummyDialog
              open={dummyDialogOpen}
              onClose={() => setDummyDialogOpen(false)}
              bruteId={brute.id}
              bruteName={brute.name}
            />
          </>
        )}
        {nextBruteArrow}
      </>
    )
    : (
      <Page
        headerUrl={`/${brute.name}/cell`}
      >
        <WeekendEventBanner weekendEvent={colosseumSummary?.weekendEvent} />
        {previousBruteArrow}
        {/* UNIFIED SHARED PROFILE HEADER (matches ArenaView width & height 1:1) */}
        <BruteProfileHeader />
        <Paper sx={{
          width: '100%',
          boxSizing: 'border-box',
          bgcolor: panelSkin.palette.panelBg,
          backgroundImage: `url(${panelSkin.frameTextureImage})`,
          backgroundSize: '512px 256px',
          border: `3px solid ${panelSkin.palette.outerBorder}`,
          borderRadius: 2,
          overflow: 'hidden',
          zIndex: 2,
          position: 'relative',
          mt: 0,
          boxShadow: '0 8px 24px rgba(25, 14, 6, 0.36)',
        }}
        >
          {/* Subtle Greek-key frieze strip matching active panel skin */}
          <Box
            aria-hidden="true"
            sx={{
              height: 16,
              width: '100%',
              backgroundImage: `url(${panelSkin.headerFriezeImage})`,
              backgroundSize: 'auto 100%',
              backgroundRepeat: 'repeat-x',
              borderBottom: `2px solid ${panelSkin.palette.outerBorder}`,
              opacity: 0.92,
            }}
          />
          {/* STRICT 2-COLUMN CSS GRID: Zero overlap between CellMain and right sidebar */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: 'minmax(0, 1fr)',
                md: 'minmax(0, 1fr) 292px',
              },
              gap: '16px',
              p: '14px',
              alignItems: 'start',
              boxSizing: 'border-box',
              overflowX: 'hidden',
            }}
          >
            {/* LEFT MAIN CELL COLUMN: sub-grid of Zone A (Weapons/Skills/Pets) + Zone B (Main) */}
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: 'minmax(0, 1fr)',
                  lg: '296px minmax(0, 1fr)',
                },
                gap: '16px',
                alignItems: 'start',
                minWidth: 0,
              }}
            >
              {/* Zone A: Weapons, Belt/Dummy buttons, Skills, Pantheon button, Pets */}
              <Box sx={{
                minWidth: 0,
                width: '100%',
              }}>
                {/* WEAPONS */}
                <CellWeapons />
                {owner && (
                  <Box sx={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                    gap: '8px',
                    my: 1,
                  }}>
                    <BrutePlaqueButton
                      variant="leather"
                      size="sm"
                      icon={<Shield sx={{ fontSize: 14 }} />}
                      onClick={() => openHubTab('weapons')}
                      sx={{
                        width: '100%',
                        minWidth: 0,
                      }}
                    >
                      {t('pantheon.hub.openWeaponsBtn', {
                        count: effectiveBeltCount,
                        max: PANTHEON_MAX_BELT_WEAPONS,
                      })}
                    </BrutePlaqueButton>
                    <BrutePlaqueButton
                      variant="forge"
                      size="sm"
                      icon={<GpsFixed sx={{ fontSize: 14 }} />}
                      onClick={() => setDummyDialogOpen(true)}
                      sx={{
                        width: '100%',
                        minWidth: 0,
                      }}
                    >
                      {t('pantheon.trainingDummyButton')}
                    </BrutePlaqueButton>
                    <BrutePlaqueButton
                      variant="parchment"
                      size="sm"
                      icon={<FaceRetouchingNatural sx={{ fontSize: 14 }} />}
                      onClick={() => setCustomizeDialogOpen(true)}
                      sx={{
                        gridColumn: '1 / -1',
                        width: '100%',
                        minWidth: 0,
                      }}
                    >
                      {t('pantheon.hero.customizeButton')}
                    </BrutePlaqueButton>
                  </Box>
                )}
                {/* SKILLS */}
                <CellSkills />
                {/* DIVINE SKILLS (PANTHEON) */}
                <CellDivineSkillsTray
                  brute={brute}
                  onOpenAltar={() => openHubTab('pantheon')}
                />
                {/* PETS */}
                <CellPets sx={{ mt: 2 }} />
              </Box>
              {/* Zone B: Brute Level plaque, Pedestal + Aura, Stats, Arena, Tournaments */}
              <CellMain
                sx={{
                  minWidth: 0,
                  width: '100%',
                }}
                language={language}
                confirmSacrifice={confirmSacrifice}
                confirmReset={confirmReset}
              />
            </Box>
            {/* RIGHT SIDEBAR COLUMN (strict fixed 292px track, zero negative margins) */}
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                minWidth: 0,
                width: '100%',
                boxSizing: 'border-box',
              }}
            >
              {/* PANTHEON INTERNAL BANNER */}
              <AdSlot
                placement="cell"
                sx={{
                  width: '100%',
                  m: 0,
                }}
              />
              {/* LOGS */}
              <Box sx={{
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                width: '100%',
                minWidth: 0,
              }}>
                {logs.map((log) => <CellLog key={log.id} log={log} />)}
              </Box>
              {!brute.eventId && (
                <Box sx={{
                  display: 'flex',
                  justifyContent: 'center',
                }}>
                  <FantasyButton color="secondary" to={`/${brute.name}/tournaments`} sx={{ m: 0.5 }}>
                    <History sx={{
                      verticalAlign: 'middle',
                      mr: 1,
                    }} />
                    {t('tournaments')}
                  </FantasyButton>
                </Box>
              )}
              <Box sx={{
                display: 'flex',
                justifyContent: 'center',
              }}>
                <FantasyButton color="primary" to={`/${brute.name}/event/history`} sx={{ m: 0.5 }}>
                  <History sx={{
                    verticalAlign: 'middle',
                    mr: 1,
                  }} />
                  {t('eventHistory')}
                </FantasyButton>
              </Box>
              {/* COLOSSEUM ACTIVITIES (PHASE 3) */}
              <CellColosseumActivities
                brute={brute}
                isOwner={Boolean(owner)}
                summary={colosseumSummary}
                onRefresh={refreshColosseum}
              />
              {user && brute.userId !== user.id && (
                <Text
                  smallCaps
                  subtitle2
                  center
                  onClick={confirmReport}
                  sx={{ cursor: 'pointer' }}
                >
                  {t('report')}
                </Text>
              )}
              {user?.admin && (
                <Box sx={{
                  display: 'flex',
                  justifyContent: 'center',
                }}>
                  <Tooltip title={t('adminPanel')}>
                    <IconButton
                      component={RouterLink}
                      to={`/admin-panel/brute/${brute.name}`}
                      color="error"
                    >
                      <Policy />
                    </IconButton>
                  </Tooltip>
                </Box>
              )}
            </Box>
          </Box>
        </Paper>
        {nextBruteArrow}
        {owner && (
          <>
            <WeaponBeltDialog
              open={beltDialogOpen}
              onClose={() => setBeltDialogOpen(false)}
              bruteName={brute.name}
              ownedWeapons={ownedWeapons}
              currentBelt={brute.weaponBelt}
              onSaved={handleBeltSaved}
            />
            <TrainingDummyDialog
              open={dummyDialogOpen}
              onClose={() => setDummyDialogOpen(false)}
              bruteId={brute.id}
              bruteName={brute.name}
            />
          </>
        )}
        <PantheonAltarDialog
          open={altarDialogOpen}
          onClose={() => setAltarDialogOpen(false)}
          bruteName={brute.name}
          brute={brute}
          isOwner={Boolean(owner)}
          initialTab={hubInitialTab}
          onUpdated={handleGodsUpdated}
          onBeltSaved={handleBeltSaved}
          onWeaponItemsUpdated={handleWeaponItemsUpdated}
          onEquipmentUpdated={handleEquipmentUpdated}
          onPetsUpdated={handlePetsUpdated}
          onAppearanceUpdated={handleAppearanceUpdated}
        />
        {owner && (
          <PantheonHeroCustomizeDialog
            open={customizeDialogOpen}
            onClose={() => setCustomizeDialogOpen(false)}
            brute={brute}
            onSaved={handleAppearanceUpdated}
          />
        )}
      </Page>
    ));
};
