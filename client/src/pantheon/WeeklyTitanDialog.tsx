import {
  FightGetResponse,
  PANTHEON_FIGHT_COOLDOWN_MS,
  PantheonTitanFightResponse,
  PantheonTitanStateResponse,
} from '@labrute/core';
import {
  CheckCircle, Close, Diamond, MonetizationOn, Whatshot,
} from '@mui/icons-material';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  Grid,
  IconButton,
  LinearProgress,
  Stack,
  Typography,
} from '@mui/material';
import React, {
  useCallback, useEffect, useMemo, useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { FightComponent } from '../components/Arena/FightComponent';
import { useAlert } from '../hooks/useAlert';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { useServer } from '../hooks/useServer';
import { catchError } from '../utils/catchError';
import { PANTHEON_COLORS, PANTHEON_UI } from './pantheonUiTheme';
import { useFightCooldown } from './useFightCooldown';

export type WeeklyTitanDialogProps = {
  open: boolean;
  onClose: () => void;
  bruteId: string;
  bruteName: string;
  isOwner: boolean;
  onUpdated?: () => void;
};

export const WeeklyTitanDialog = ({
  open,
  onClose,
  bruteId,
  bruteName,
  isOwner,
  onUpdated,
}: WeeklyTitanDialogProps) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const localeKey = language === 'es' ? 'es' : 'en';

  const {
    user, updateData, openAuthDialog,
  } = useAuth();

  const Server = useServer();
  const Alert = useAlert();

  const [state, setState] = useState<PantheonTitanStateResponse | null>(null);
  const [fightResult, setFightResult] = useState<PantheonTitanFightResponse | null>(null);
  const [runId, setRunId] = useState(0);
  const [loading, setLoading] = useState(false);
  const [fighting, setFighting] = useState(false);
  const [claiming, setClaiming] = useState<number | null>(null);

  const {
    isCoolingDown,
    remainingSeconds,
    syncAvailableAt,
  } = useFightCooldown(null);

  const loadTitan = useCallback(async () => {
    setLoading(true);

    try {
      const data = await Server.Pantheon.getTitan(bruteName);

      setState(data);
    } catch (error) {
      catchError(Alert, error);
    }

    setLoading(false);
  }, [Alert, Server.Pantheon, bruteName]);

  useEffect(() => {
    if (open) {
      void loadTitan();
    }
  }, [loadTitan, open]);

  const handleFight = async () => {
    if (!user) {
      openAuthDialog('login');

      return;
    }

    setFighting(true);

    try {
      const res = await Server.Pantheon.fightTitan(bruteName);

      setFightResult(res);
      setState(res.titanState);
      setRunId((prev) => prev + 1);
      syncAvailableAt(res.nextFightAvailableAt || (Date.now() + PANTHEON_FIGHT_COOLDOWN_MS));
      onUpdated?.();
    } catch (error) {
      catchError(Alert, error);
    }

    setFighting(false);
  };

  const handleClaimMilestone = async (milestone: number) => {
    if (!user) {
      openAuthDialog('login');

      return;
    }

    setClaiming(milestone);

    try {
      const res = await Server.Pantheon.claimTitanMilestone(milestone);

      setState((prev) => (prev ? {
        ...prev,
        claimedMilestones: res.claimedMilestones,
      } : null));

      updateData((prev) => (prev ? {
        ...prev,
        gold: res.userGold,
        diamonds: res.userDiamonds,
      } : null));

      Alert.open('success', t('pantheon.titan.milestoneClaimed'));
      onUpdated?.();
    } catch (error) {
      catchError(Alert, error);
    }

    setClaiming(null);
  };

  const syntheticFight = useMemo<FightGetResponse | null>(() => {
    if (!fightResult) {
      return null;
    }

    return {
      id: `titan-${bruteId}-${runId}`,
      date: new Date(),
      brute1Id: bruteId,
      brute2Id: null,
      winnerId: fightResult.fight.winnerId,
      loserId: fightResult.fight.loserId,
      winner: fightResult.fight.winner,
      loser: fightResult.fight.loser,
      fighters: fightResult.fight.fighters,
      steps: fightResult.fight.steps,
      background: fightResult.fight.background,
      tournamentId: null,
      tournamentStep: 0,
      clanWarId: null,
      modifiers: [],
      favoritedBy: [],
      favoriteCount: 0,
    };
  }, [bruteId, fightResult, runId]);

  const attemptsRemaining = state
    ? Math.max(0, state.maxDailyAttempts - state.bruteAttemptsUsedToday)
    : 0;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{ sx: PANTHEON_UI.modalPaper }}
    >
      <Box sx={PANTHEON_UI.modalHeader}>
        <Typography component="h2" sx={PANTHEON_UI.modalHeaderTitle}>
          <Whatshot sx={{ color: '#FF9800' }} />
          {t('pantheon.titan.title')}
        </Typography>
        <IconButton
          size="small"
          onClick={onClose}
          aria-label={t('pantheon.close')}
          sx={PANTHEON_UI.modalCloseIcon}
        >
          <Close />
        </IconButton>
      </Box>

      <DialogContent sx={{ p: 2.5 }}>
        {loading && !state && (
          <Box sx={{
            display: 'flex',
            justifyContent: 'center',
            py: 5,
          }}>
            <CircularProgress sx={{ color: PANTHEON_COLORS.orangePrimary }} />
          </Box>
        )}

        {state && (
          <Stack spacing={2}>
            {/* Global Titan HP header */}
            <Box
              sx={{
                ...PANTHEON_UI.cardEquipped,
                p: 1.75,
              }}
            >
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                flexWrap="wrap"
                gap={1}
                sx={{ mb: 1 }}
              >
                <Box>
                  <Typography sx={{
                    color: PANTHEON_COLORS.textPrimary,
                    fontWeight: 900,
                    fontSize: 18,
                  }}>
                    {state.titan.name}
                  </Typography>
                  <Typography sx={{
                    color: PANTHEON_COLORS.textSecondary,
                    fontWeight: 700,
                    fontSize: 12,
                  }}>
                    {t('pantheon.titan.weekSubtitle', { week: state.titan.weekKey })}
                  </Typography>
                </Box>
                {isOwner && (
                  <Button
                    disabled={
                      fighting
                      || isCoolingDown
                      || state.titan.defeated
                      || attemptsRemaining <= 0
                    }
                    onClick={() => {
                      void handleFight();
                    }}
                    sx={PANTHEON_UI.primaryOrangeBtn}
                  >
                    {isCoolingDown
                      ? t('pantheon.titan.fightCooldown', { seconds: remainingSeconds })
                      : t('pantheon.titan.fightBtn', {
                        left: attemptsRemaining,
                        max: state.maxDailyAttempts,
                      })}
                  </Button>
                )}
              </Stack>

              <LinearProgress
                variant="determinate"
                value={state.titan.hpPercent}
                color={state.titan.defeated ? 'success' : 'error'}
                sx={{
                  height: 12,
                  borderRadius: 6,
                  mb: 0.5,
                }}
              />
              <Stack direction="row" justifyContent="space-between">
                <Typography sx={{
                  color: PANTHEON_COLORS.textPrimary,
                  fontWeight: 800,
                  fontSize: 12,
                }}>
                  {`${Number(state.titan.currentHp).toLocaleString()} / `
                    + `${Number(state.titan.maxHp).toLocaleString()} PV`}
                </Typography>
                <Typography sx={{
                  color: PANTHEON_COLORS.textSecondary,
                  fontWeight: 800,
                  fontSize: 12,
                }}>
                  {t('pantheon.titan.yourDamage', {
                    damage: state.userTotalDamage.toLocaleString(),
                  })}
                </Typography>
              </Stack>
            </Box>

            {/* Replay */}
            {syntheticFight && (
              <Box>
                <Typography
                  sx={{
                    color: '#1B5E20',
                    fontWeight: 900,
                    fontSize: 14,
                    textAlign: 'center',
                    mb: 0.75,
                  }}
                >
                  {t('pantheon.titan.lastDamage', {
                    damage: (fightResult?.damageDealt ?? 0).toLocaleString(),
                  })}
                </Typography>
                <Box sx={{
                  maxWidth: 500,
                  mx: 'auto',
                }}>
                  <FightComponent fight={syntheticFight} ephemeral />
                </Box>
              </Box>
            )}

            {/* Milestones + Leaderboard */}
            <Grid container spacing={1.5}>
              <Grid item xs={12} md={6}>
                <Typography sx={{
                  color: PANTHEON_COLORS.textPrimary,
                  fontWeight: 900,
                  fontSize: 14,
                  mb: 0.75,
                }}>
                  {t('pantheon.titan.milestonesHeading')}
                </Typography>
                <Stack spacing={0.75}>
                  {state.milestones.map((m) => {
                    const claimed = state.claimedMilestones.includes(m.milestone);

                    const reached = state.userTotalDamage >= m.damageRequired
                      && (!m.requiresDefeat || state.titan.defeated);

                    return (
                      <Box
                        key={m.milestone}
                        sx={{
                          ...PANTHEON_UI.cardEquipped,
                          p: 1,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 1,
                        }}
                      >
                        <Box>
                          <Typography sx={{
                            color: PANTHEON_COLORS.textPrimary,
                            fontWeight: 800,
                            fontSize: 12.5,
                          }}>
                            {m.label[localeKey]}
                          </Typography>
                          <Stack direction="row" spacing={0.5} sx={{ mt: 0.25 }}>
                            <Chip
                              size="small"
                              icon={<MonetizationOn sx={{ fontSize: '13px !important' }} />}
                              label={m.rewardGold}
                              sx={{
                                height: 19,
                                fontSize: 10.5,
                                fontWeight: 800,
                                bgcolor: '#FFE8B0',
                              }}
                            />
                            {m.rewardDiamonds > 0 && (
                              <Chip
                                size="small"
                                icon={<Diamond sx={{ fontSize: '13px !important' }} />}
                                label={m.rewardDiamonds}
                                sx={{
                                  height: 19,
                                  fontSize: 10.5,
                                  fontWeight: 800,
                                  bgcolor: '#BBDEFB',
                                }}
                              />
                            )}
                          </Stack>
                        </Box>
                        {claimed ? (
                          <CheckCircle sx={{ color: '#2E7D32' }} />
                        ) : (
                          <Button
                            size="small"
                            disabled={!reached || claiming === m.milestone}
                            onClick={() => {
                              void handleClaimMilestone(m.milestone);
                            }}
                            sx={PANTHEON_UI.primaryGreenBtn}
                          >
                            {t('pantheon.missions.claimBtn')}
                          </Button>
                        )}
                      </Box>
                    );
                  })}
                </Stack>
              </Grid>

              <Grid item xs={12} md={6}>
                <Typography sx={{
                  color: PANTHEON_COLORS.textPrimary,
                  fontWeight: 900,
                  fontSize: 14,
                  mb: 0.75,
                }}>
                  {t('pantheon.titan.leaderboardHeading')}
                </Typography>
                <Stack spacing={0.6}>
                  {state.leaderboard.map((entry, idx) => (
                    <Box
                      key={entry.bruteId}
                      sx={{
                        ...PANTHEON_UI.cardEquipped,
                        px: 1.25,
                        py: 0.65,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <Typography sx={{
                        color: PANTHEON_COLORS.textPrimary,
                        fontWeight: 800,
                        fontSize: 12.5,
                      }}>
                        {`#${idx + 1} ${entry.name}`}
                      </Typography>
                      <Typography sx={{
                        color: '#8B1E1E',
                        fontWeight: 900,
                        fontSize: 12.5,
                      }}>
                        {entry.totalDamage.toLocaleString()}
                      </Typography>
                    </Box>
                  ))}
                  {state.leaderboard.length === 0 && (
                    <Typography sx={{
                      color: PANTHEON_COLORS.textSecondary,
                      fontSize: 12.5,
                      textAlign: 'center',
                      py: 2,
                    }}>
                      {t('pantheon.titan.noAttemptsYet')}
                    </Typography>
                  )}
                </Stack>
              </Grid>
            </Grid>
          </Stack>
        )}
      </DialogContent>

      <DialogActions sx={{
        px: 2.5,
        py: 1.25,
        bgcolor: PANTHEON_COLORS.parchmentDark,
        borderTop: `1.5px solid ${PANTHEON_COLORS.woodBorder}`,
      }}>
        <Button onClick={onClose} sx={PANTHEON_UI.secondaryBtn}>
          {t('pantheon.close')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
