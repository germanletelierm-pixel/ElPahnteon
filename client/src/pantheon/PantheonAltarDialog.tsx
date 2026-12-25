import {
  PANTHEON_GOD_MAX_TREE_LEVEL,
  PANTHEON_GOD_ORDER,
  PANTHEON_GOD_UNLOCK_LEVEL,
  PANTHEON_GODS_CATALOG,
  PANTHEON_SUPREME_SKILLS,
  PantheonGodsStateResponse,
  PantheonPetBonusPct,
  PantheonStatBonusPct,
} from '@labrute/core';
import { GodName } from '@labrute/prisma';
import {
  AutoAwesome, Bolt, CheckCircle, Close, Lock, WarningAmber,
} from '@mui/icons-material';
import {
  Box, Button, Chip, Dialog, DialogContent, IconButton,
  LinearProgress, Stack, Tab, Tabs, Tooltip, Typography,
} from '@mui/material';
import React, {
  useCallback, useEffect, useMemo, useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { Loader } from '../components/Loader';
import { useAlert } from '../hooks/useAlert';
import { useLanguage } from '../hooks/useLanguage';
import { useServer } from '../hooks/useServer';
import { catchError } from '../utils/catchError';
import { PANTHEON_COLORS, PANTHEON_UI } from './pantheonUiTheme';

type PantheonAltarDialogProps = {
  open: boolean;
  onClose: () => void;
  bruteName: string;
  isOwner: boolean;
  onUpdated?: (state: PantheonGodsStateResponse) => void;
};

const formatBruteBonuses = (
  bonuses: Required<PantheonStatBonusPct>,
  es: boolean,
): string[] => {
  const rows: [number, string, string][] = [
    [bonuses.hpPct, 'PV', 'HP'],
    [bonuses.strengthPct, 'Fuerza', 'Strength'],
    [bonuses.agilityPct, 'Agilidad', 'Agility'],
    [bonuses.speedPct, 'Velocidad', 'Speed'],
    [bonuses.armorPct, 'Armadura', 'Armor'],
    [bonuses.critChancePct, 'Crítico', 'Crit'],
    [bonuses.critDamagePct, 'Daño crít.', 'Crit DMG'],
    [bonuses.evasionPct, 'Evasión', 'Evasion'],
    [bonuses.blockPct, 'Bloqueo', 'Block'],
    [bonuses.counterPct, 'Contraataque', 'Counter'],
    [bonuses.comboPct, 'Combo', 'Combo'],
    [bonuses.accuracyPct, 'Precisión', 'Accuracy'],
  ];

  return rows
    .filter(([val]) => val > 0)
    .map(([val, esLabel, enLabel]) => `+${val}% ${es ? esLabel : enLabel}`);
};

const formatPetBonuses = (
  bonuses: Required<PantheonPetBonusPct>,
  es: boolean,
): string[] => {
  const rows: [number, string, string][] = [
    [bonuses.hpPct, 'PV', 'HP'],
    [bonuses.damagePct, 'Daño', 'DMG'],
    [bonuses.speedPct, 'Velocidad', 'Speed'],
    [bonuses.agilityPct, 'Agilidad', 'Agility'],
  ];

  return rows
    .filter(([val]) => val > 0)
    .map(([val, esLabel, enLabel]) => `+${val}% ${es ? esLabel : enLabel}`);
};

export const PantheonAltarDialog = ({
  open,
  onClose,
  bruteName,
  isOwner,
  onUpdated,
}: PantheonAltarDialogProps) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const localeKey = language === 'es' ? 'es' : 'en';
  const isEs = language === 'es';
  const Server = useServer();
  const Alert = useAlert();

  const [state, setState] = useState<PantheonGodsStateResponse | null>(null);
  const [selectedGod, setSelectedGod] = useState<GodName>(GodName.zeus);
  const [tab, setTab] = useState<'trees' | 'supreme'>('trees');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadState = useCallback(async () => {
    setLoading(true);

    try {
      const data = await Server.Pantheon.getGods(bruteName);

      setState(data);
      setSelectedGod(data.activeGod ?? GodName.zeus);
      onUpdated?.(data);
    } catch (error) {
      catchError(Alert, error);
    } finally {
      setLoading(false);
    }
  }, [Alert, Server.Pantheon, bruteName, onUpdated]);

  useEffect(() => {
    if (open) {
      void loadState();
    }
  }, [open, loadState]);

  const progressMap = useMemo(() => {
    const map = new Map<GodName, number>();

    state?.progress.forEach((row) => {
      map.set(row.god, row.level);
    });

    return map;
  }, [state?.progress]);

  const activeGodDef = PANTHEON_GODS_CATALOG[selectedGod];
  const selectedLevel = progressMap.get(selectedGod) ?? 0;

  const canSelectSelectedGod = Boolean(
    isOwner
    && state?.unlocked
    && state.activeGod !== selectedGod
    && !state.hasIncompleteActiveGod,
  );

  const canUpgradeSelectedGod = Boolean(
    isOwner
    && state?.unlocked
    && state.activeGod === selectedGod
    && selectedLevel < PANTHEON_GOD_MAX_TREE_LEVEL
    && state.availableDivinePoints > 0,
  );

  const handleSelectGod = async () => {
    if (!canSelectSelectedGod || submitting) {
      return;
    }

    setSubmitting(true);

    try {
      const updated = await Server.Pantheon.selectGod(bruteName, selectedGod);

      setState(updated);
      onUpdated?.(updated);
      Alert.open('success', t('pantheon.gods.selectedSuccess', {
        god: PANTHEON_GODS_CATALOG[selectedGod].name[localeKey],
      }));
    } catch (error) {
      catchError(Alert, error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpgradeGod = async () => {
    if (!canUpgradeSelectedGod || submitting) {
      return;
    }

    setSubmitting(true);

    try {
      const updated = await Server.Pantheon.upgradeGod(bruteName);

      setState(updated);
      onUpdated?.(updated);
      Alert.open('success', t('pantheon.gods.upgradedSuccess'));
    } catch (error) {
      catchError(Alert, error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleChooseSupreme = async (supremeId: string) => {
    if (!isOwner || !state?.canChooseSupreme || submitting) {
      return;
    }

    setSubmitting(true);

    try {
      const updated = await Server.Pantheon.chooseSupreme(bruteName, supremeId);

      setState(updated);
      onUpdated?.(updated);
      Alert.open('success', t('pantheon.gods.supremeSuccess'));
    } catch (error) {
      catchError(Alert, error);
    } finally {
      setSubmitting(false);
    }
  };

  const bruteBonusTags = state
    ? formatBruteBonuses(state.bonuses.bruteBonusesPct, isEs)
    : [];

  const petBonusTags = state
    ? formatPetBonuses(state.bonuses.petBonusesPct, isEs)
    : [];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{ sx: PANTHEON_UI.modalPaper }}
    >
      {/* Header */}
      <Box sx={PANTHEON_UI.modalHeader}>
        <Typography sx={PANTHEON_UI.modalHeaderTitle}>
          <AutoAwesome fontSize="small" />
          {t('pantheon.gods.modalTitle')}
        </Typography>
        <IconButton
          onClick={onClose}
          size="small"
          aria-label={String(t('pantheon.close'))}
          sx={PANTHEON_UI.modalCloseIcon}
        >
          <Close fontSize="small" />
        </IconButton>
      </Box>

      <DialogContent sx={{
        p: 2.5,
        bgcolor: PANTHEON_COLORS.parchment,
      }}>
        {loading && !state ? (
          <Box sx={{
            display: 'flex',
            justifyContent: 'center',
            py: 5,
          }}>
            <Loader size="36px" />
          </Box>
        ) : state && (
          <>
            {/* Top Summary Banner */}
            <Box sx={{
              ...PANTHEON_UI.cardEquipped,
              p: 1.5,
              mb: 2,
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1,
            }}>
              <Box>
                <Typography sx={{
                  color: PANTHEON_COLORS.textPrimary,
                  fontWeight: 800,
                  fontSize: 14,
                }}>
                  {!state.unlocked
                    ? t('pantheon.gods.unlockedAt', { level: PANTHEON_GOD_UNLOCK_LEVEL })
                    : t('pantheon.gods.pointsSummary', {
                      available: state.availableDivinePoints,
                      spent: state.spentDivinePoints,
                      max: state.maxTotalNodes,
                    })}
                </Typography>
                <Typography sx={{
                  color: PANTHEON_COLORS.textSecondary,
                  fontWeight: 600,
                  fontSize: 12,
                }}>
                  {t('pantheon.gods.sequentialHint')}
                </Typography>
              </Box>
              {state.isGodState && (
                <Chip
                  icon={state.isFallenGod ? <WarningAmber /> : <Bolt />}
                  label={state.isFallenGod
                    ? t('pantheon.gods.fallenGodRitual', {
                      wins: state.fallenGodRitualWins,
                      required: state.fallenGodRitualRequired,
                    })
                    : t('pantheon.gods.divineArmorActive')}
                  color={state.isFallenGod ? 'error' : 'warning'}
                  sx={{ fontWeight: 800 }}
                />
              )}
            </Box>

            <Tabs
              value={tab}
              onChange={(_, value: 'trees' | 'supreme') => setTab(value)}
              sx={{
                mb: 2,
                borderBottom: `1.5px solid ${PANTHEON_COLORS.woodBorder}`,
                '& .MuiTab-root': {
                  fontWeight: 800,
                  color: PANTHEON_COLORS.textSecondary,
                  '&.Mui-selected': {
                    color: PANTHEON_COLORS.textPrimary,
                  },
                },
              }}
            >
              <Tab value="trees" label={t('pantheon.gods.tabTrees')} />
              <Tab value="supreme" label={t('pantheon.gods.tabSupreme')} />
            </Tabs>

            {tab === 'trees' && (
              <>
                {/* 7 Gods Selector */}
                <Box sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(112px, 1fr))',
                  gap: 1,
                  mb: 2,
                }}>
                  {PANTHEON_GOD_ORDER.map((godId) => {
                    const def = PANTHEON_GODS_CATALOG[godId];
                    const lvl = progressMap.get(godId) ?? 0;
                    const isSelected = selectedGod === godId;
                    const isActive = state.activeGod === godId;
                    const isCompleted = lvl >= PANTHEON_GOD_MAX_TREE_LEVEL;

                    let statusText = t('pantheon.gods.statusAvailable');

                    if (!state.unlocked) {
                      statusText = t('pantheon.gods.statusLocked');
                    } else if (isCompleted) {
                      statusText = t('pantheon.gods.statusCompleted');
                    } else if (isActive) {
                      statusText = t('pantheon.gods.statusActive', { level: lvl });
                    } else if (lvl > 0) {
                      statusText = `${lvl}/20`;
                    }

                    return (
                      <Box
                        key={godId}
                        onClick={() => setSelectedGod(godId)}
                        sx={{
                          p: 1,
                          borderRadius: 1.5,
                          cursor: 'pointer',
                          textAlign: 'center',
                          bgcolor: isSelected ? '#FFF8E7' : PANTHEON_COLORS.parchmentDark,
                          border: `2px solid ${isSelected ? def.accentColor : PANTHEON_COLORS.woodBorder}`,
                          boxShadow: isSelected
                            ? `0 0 10px ${def.color}66`
                            : 'none',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <Stack
                          direction="row"
                          spacing={0.5}
                          alignItems="center"
                          justifyContent="center"
                        >
                          <Box
                            sx={{
                              width: 10,
                              height: 10,
                              borderRadius: '50%',
                              bgcolor: def.accentColor,
                            }}
                          />
                          <Typography sx={{
                            color: PANTHEON_COLORS.textPrimary,
                            fontWeight: 800,
                            fontSize: 12.5,
                          }}>
                            {def.name[localeKey]}
                          </Typography>
                          {isCompleted && (
                            <CheckCircle sx={{
                              fontSize: 13,
                              color: '#2E7D32',
                            }} />
                          )}
                          {!state.unlocked && (
                            <Lock sx={{
                              fontSize: 13,
                              color: PANTHEON_COLORS.textSecondary,
                            }} />
                          )}
                        </Stack>
                        <Typography sx={{
                          color: PANTHEON_COLORS.textSecondary,
                          fontWeight: 700,
                          fontSize: 10.5,
                          mt: 0.25,
                        }}>
                          {statusText}
                        </Typography>
                      </Box>
                    );
                  })}
                </Box>

                {/* Active God Tree Detail */}
                <Box sx={{
                  ...PANTHEON_UI.cardEquipped,
                  p: 2,
                  mb: 2,
                  borderColor: activeGodDef.accentColor,
                  borderWidth: 2,
                }}>
                  <Stack
                    direction={{
                      xs: 'column',
                      sm: 'row',
                    }}
                    justifyContent="space-between"
                    alignItems={{
                      xs: 'flex-start',
                      sm: 'center',
                    }}
                    spacing={1}
                    mb={1.5}
                  >
                    <Box>
                      <Typography sx={{
                        color: PANTHEON_COLORS.textPrimary,
                        fontWeight: 800,
                        fontSize: 17,
                      }}>
                        {activeGodDef.name[localeKey]} — {activeGodDef.title[localeKey]}
                      </Typography>
                      <Typography sx={{
                        color: PANTHEON_COLORS.textSecondary,
                        fontWeight: 600,
                        fontSize: 12.5,
                      }}>
                        {activeGodDef.lore[localeKey]}
                      </Typography>
                    </Box>

                    <Stack direction="row" spacing={1}>
                      {canSelectSelectedGod && (
                        <Button
                          disabled={submitting}
                          onClick={() => {
                            void handleSelectGod();
                          }}
                          sx={PANTHEON_UI.cellGoldBtn}
                        >
                          {t('pantheon.gods.selectGod')}
                        </Button>
                      )}
                      {state.activeGod === selectedGod
                        && selectedLevel < PANTHEON_GOD_MAX_TREE_LEVEL && (
                        <Button
                          disabled={!canUpgradeSelectedGod || submitting}
                          onClick={() => {
                            void handleUpgradeGod();
                          }}
                          sx={PANTHEON_UI.primaryGreenBtn}
                        >
                          {t('pantheon.gods.upgradeNode')}
                        </Button>
                      )}
                      {selectedLevel >= PANTHEON_GOD_MAX_TREE_LEVEL && (
                        <Chip
                          icon={<CheckCircle />}
                          label={t('pantheon.gods.treeCompleted')}
                          color="success"
                          sx={{ fontWeight: 800 }}
                        />
                      )}
                    </Stack>
                  </Stack>

                  <LinearProgress
                    variant="determinate"
                    value={(selectedLevel / PANTHEON_GOD_MAX_TREE_LEVEL) * 100}
                    sx={{
                      height: 10,
                      borderRadius: 5,
                      mb: 1.5,
                      bgcolor: '#D8C292',
                      '& .MuiLinearProgress-bar': {
                        bgcolor: activeGodDef.accentColor,
                      },
                    }}
                  />

                  {/* 20 Nodes Grid highlighting Blue (7), Red (14), Gold (20) */}
                  <Box sx={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(74px, 1fr))',
                    gap: 0.75,
                  }}>
                    {activeGodDef.nodes.map((node) => {
                      const unlockedNode = node.level <= selectedLevel;
                      const isNext = node.level === selectedLevel + 1;

                      let borderColor: string = PANTHEON_COLORS.woodBorderSoft;
                      let bgColor: string = PANTHEON_COLORS.slotEmpty;

                      if (node.divineSkill?.tier === 'blue') {
                        borderColor = '#1E88E5';
                        bgColor = unlockedNode ? '#BBDEFB' : '#E3F2FD';
                      } else if (node.divineSkill?.tier === 'red') {
                        borderColor = '#D32F2F';
                        bgColor = unlockedNode ? '#FFCDD2' : '#FFEBEE';
                      } else if (node.divineSkill?.tier === 'gold') {
                        borderColor = '#B8860B';
                        bgColor = unlockedNode ? '#FFE082' : '#FFF8E1';
                      } else if (unlockedNode) {
                        borderColor = activeGodDef.accentColor;
                        bgColor = '#FFF8E7';
                      }

                      return (
                        <Tooltip
                          key={node.level}
                          title={(
                            <Box sx={{ p: 0.25 }}>
                              <Typography sx={{
                                fontWeight: 800,
                                fontSize: 12,
                              }}>
                                {node.name[localeKey]}
                              </Typography>
                              <Typography sx={{ fontSize: 11 }}>
                                {node.description[localeKey]}
                              </Typography>
                            </Box>
                          )}
                        >
                          <Box
                            sx={{
                              p: 0.65,
                              borderRadius: 1,
                              textAlign: 'center',
                              bgcolor: bgColor,
                              border: `${node.divineSkill || isNext ? 2 : 1.5}px solid ${borderColor}`,
                              opacity: unlockedNode || isNext || node.divineSkill ? 1 : 0.75,
                            }}
                          >
                            <Typography sx={{
                              color: PANTHEON_COLORS.textPrimary,
                              fontWeight: 800,
                              fontSize: 12,
                            }}>
                              Nv. {node.level}
                            </Typography>
                            {node.divineSkill && (
                              <Typography sx={{
                                color: PANTHEON_COLORS.textPrimary,
                                fontWeight: 800,
                                fontSize: 9.5,
                              }}>
                                {({
                                  blue: t('pantheon.gods.tierBlue'),
                                  red: t('pantheon.gods.tierRed'),
                                  gold: t('pantheon.gods.tierGold'),
                                })[node.divineSkill.tier]}
                              </Typography>
                            )}
                          </Box>
                        </Tooltip>
                      );
                    })}
                  </Box>
                </Box>

                {/* Cumulative Bonuses Summary (%) */}
                <Box sx={{
                  display: 'grid',
                  gridTemplateColumns: {
                    xs: '1fr',
                    sm: '1fr 1fr',
                  },
                  gap: 1.5,
                }}>
                  <Box sx={{
                    ...PANTHEON_UI.cardEquipped,
                    p: 1.5,
                  }}>
                    <Typography sx={{
                      color: PANTHEON_COLORS.textPrimary,
                      fontWeight: 800,
                      fontSize: 13,
                      mb: 0.75,
                    }}>
                      {t('pantheon.gods.bruteBonuses')}
                    </Typography>
                    {bruteBonusTags.length > 0 ? (
                      <Stack direction="row" flexWrap="wrap" gap={0.5}>
                        {bruteBonusTags.map((tag) => (
                          <Chip
                            key={tag}
                            size="small"
                            label={tag}
                            sx={{
                              bgcolor: '#FFF8E7',
                              color: PANTHEON_COLORS.textPrimary,
                              fontWeight: 700,
                              border: `1px solid ${PANTHEON_COLORS.woodBorder}`,
                            }}
                          />
                        ))}
                      </Stack>
                    ) : (
                      <Typography sx={{
                        color: PANTHEON_COLORS.textSecondary,
                        fontSize: 12,
                      }}>
                        {t('pantheon.gods.noBonuses')}
                      </Typography>
                    )}
                  </Box>

                  <Box sx={{
                    ...PANTHEON_UI.cardEquipped,
                    p: 1.5,
                  }}>
                    <Typography sx={{
                      color: PANTHEON_COLORS.textPrimary,
                      fontWeight: 800,
                      fontSize: 13,
                      mb: 0.75,
                    }}>
                      {t('pantheon.gods.petBonuses')}
                    </Typography>
                    {petBonusTags.length > 0 ? (
                      <Stack direction="row" flexWrap="wrap" gap={0.5}>
                        {petBonusTags.map((tag) => (
                          <Chip
                            key={tag}
                            size="small"
                            label={tag}
                            sx={{
                              bgcolor: '#FFF8E7',
                              color: PANTHEON_COLORS.textPrimary,
                              fontWeight: 700,
                              border: `1px solid ${PANTHEON_COLORS.woodBorder}`,
                            }}
                          />
                        ))}
                      </Stack>
                    ) : (
                      <Typography sx={{
                        color: PANTHEON_COLORS.textSecondary,
                        fontSize: 12,
                      }}>
                        {t('pantheon.gods.noBonuses')}
                      </Typography>
                    )}
                  </Box>
                </Box>
              </>
            )}

            {tab === 'supreme' && (
              <Box>
                <Box sx={{
                  ...PANTHEON_UI.cardEquipped,
                  p: 1.5,
                  mb: 2,
                }}>
                  <Typography sx={{
                    color: PANTHEON_COLORS.textPrimary,
                    fontWeight: 700,
                    fontSize: 13,
                    mb: 0.5,
                  }}>
                    {t('pantheon.gods.supremeIntro')}
                  </Typography>
                  <Typography sx={{
                    color: PANTHEON_COLORS.errorText,
                    fontWeight: 700,
                    fontSize: 12,
                  }}>
                    {t('pantheon.gods.supremeInactivityRule')}
                  </Typography>
                  {!state.canChooseSupreme && (
                    <Typography sx={{
                      color: PANTHEON_COLORS.textSecondary,
                      fontWeight: 800,
                      fontSize: 12,
                      mt: 0.75,
                    }}>
                      {t('pantheon.gods.supremeLocked', { nodes: state.totalNodesCompleted })}
                    </Typography>
                  )}
                </Box>

                <Box sx={{
                  display: 'grid',
                  gridTemplateColumns: {
                    xs: '1fr',
                    sm: '1fr 1fr',
                  },
                  gap: 1.25,
                }}>
                  {PANTHEON_SUPREME_SKILLS.map((supreme) => {
                    const godDef = PANTHEON_GODS_CATALOG[supreme.god];
                    const equipped = state.supremeSkill === supreme.id;

                    return (
                      <Box
                        key={supreme.id}
                        sx={{
                          p: 1.5,
                          borderRadius: 1.5,
                          bgcolor: equipped ? '#FFF8E1' : PANTHEON_COLORS.parchmentDark,
                          border: `2px solid ${equipped ? '#B8860B' : godDef.accentColor}`,
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: 1,
                        }}
                      >
                        <Box>
                          <Typography sx={{
                            color: godDef.accentColor,
                            fontWeight: 800,
                            fontSize: 11,
                            textTransform: 'uppercase',
                          }}>
                            {godDef.name[localeKey]}
                          </Typography>
                          <Typography sx={{
                            color: PANTHEON_COLORS.textPrimary,
                            fontWeight: 800,
                            fontSize: 14,
                          }}>
                            {supreme.name[localeKey]}
                          </Typography>
                          <Typography sx={{
                            color: PANTHEON_COLORS.textSecondary,
                            fontSize: 12,
                            mt: 0.25,
                          }}>
                            {supreme.description[localeKey]}
                          </Typography>
                        </Box>

                        <Button
                          fullWidth
                          disabled={!isOwner || !state.canChooseSupreme || submitting || equipped}
                          onClick={() => {
                            void handleChooseSupreme(supreme.id);
                          }}
                          sx={equipped ? PANTHEON_UI.secondaryBtn : PANTHEON_UI.cellGoldBtn}
                        >
                          {equipped
                            ? t('pantheon.gods.supremeEquipped')
                            : t('pantheon.gods.supremeEquip')}
                        </Button>
                      </Box>
                    );
                  })}
                </Box>
              </Box>
            )}
          </>
        )}

        <Box sx={{
          display: 'flex',
          justifyContent: 'flex-end',
          mt: 2.5,
        }}>
          <Button onClick={onClose} sx={PANTHEON_UI.secondaryBtn}>
            {t('pantheon.close')}
          </Button>
        </Box>
      </DialogContent>
    </Dialog>
  );
};
