import {
  getPantheonRankedDivision,
  PANTHEON_RANKED_DIVISIONS,
  PANTHEON_TITLES,
  PantheonRankedDivision,
  PantheonRankedEntryDTO,
  PantheonRankedLeaderboardResponse,
  PantheonRankedOpponentsResponse,
} from '@labrute/core';
import {
  CheckCircle, Close, EmojiEvents, Lock, SportsKabaddi, WorkspacePremium,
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
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import React, {
  useCallback, useEffect, useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useAlert } from '../hooks/useAlert';
import { useAuth } from '../hooks/useAuth';
import { useBrute } from '../hooks/useBrute';
import { useLanguage } from '../hooks/useLanguage';
import { useServer } from '../hooks/useServer';
import { catchError } from '../utils/catchError';
import { PANTHEON_COLORS, PANTHEON_UI } from './pantheonUiTheme';
import { recalculateHookBrute } from './recalculateHookBrute';

export type RankedDialogProps = {
  open: boolean;
  onClose: () => void;
  bruteName: string;
  isOwner: boolean;
  initialTab?: 'play' | 'leaderboard' | 'titles';
  onUpdated?: () => void;
};

export const RankedDialog = ({
  open,
  onClose,
  bruteName,
  isOwner,
  initialTab = 'play',
  onUpdated,
}: RankedDialogProps) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const localeKey = language === 'es' ? 'es' : 'en';
  const Server = useServer();
  const Alert = useAlert();
  const navigate = useNavigate();

  const {
    user, updateData, openAuthDialog,
  } = useAuth();

  const { updateBrute } = useBrute();

  const [tab, setTab] = useState<'play' | 'leaderboard' | 'titles'>(
    isOwner ? initialTab : 'leaderboard',
  );

  const [divisionFilter, setDivisionFilter] = useState<PantheonRankedDivision | 'all'>('all');
  const [opponentsData, setOpponentsData] = useState<PantheonRankedOpponentsResponse | null>(null);
  const [leaderboard, setLeaderboard] = useState<PantheonRankedLeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setTab(isOwner ? initialTab : 'leaderboard');
    }
  }, [initialTab, isOwner, open]);

  const loadLeaderboard = useCallback(async (filter: PantheonRankedDivision | 'all') => {
    try {
      const data = await Server.Pantheon.getRankedLeaderboard(
        filter === 'all' ? undefined : filter,
      );

      setLeaderboard(data);
    } catch (error) {
      catchError(Alert, error);
    }
  }, [Alert, Server.Pantheon]);

  const loadOpponents = useCallback(async () => {
    if (!isOwner || !user) {
      return;
    }

    try {
      const data = await Server.Pantheon.getRankedOpponents(bruteName);

      setOpponentsData(data);
    } catch (error) {
      catchError(Alert, error);
    }
  }, [Alert, Server.Pantheon, bruteName, isOwner, user]);

  useEffect(() => {
    if (!open) {
      return;
    }

    setLoading(true);
    void Promise.all([
      loadLeaderboard(divisionFilter),
      loadOpponents(),
    ]).finally(() => setLoading(false));
  }, [divisionFilter, loadLeaderboard, loadOpponents, open]);

  const handleFight = async (opponent: PantheonRankedEntryDTO) => {
    if (!user) {
      openAuthDialog('login');

      return;
    }

    setBusyKey(opponent.bruteId);

    try {
      const res = await Server.Pantheon.startRankedFight(bruteName, opponent.name);

      if (res.goldReward > 0) {
        updateData((prev) => (prev ? {
          ...prev,
          gold: prev.gold + res.goldReward,
        } : null));
      }

      onUpdated?.();
      onClose();
      navigate(`/${bruteName}/fight/${res.fightId}`);
    } catch (error) {
      catchError(Alert, error);
    }

    setBusyKey(null);
  };

  const handleEquipTitle = async (titleId: string | null) => {
    if (!user || !isOwner) {
      return;
    }

    setBusyKey(titleId ?? 'none');

    try {
      const res = await Server.Pantheon.setTitle(bruteName, titleId);

      setOpponentsData((prev) => (prev ? {
        ...prev,
        brute: {
          ...prev.brute,
          equippedTitle: res.equippedTitle,
          unlockedTitles: res.unlockedTitles,
        },
      } : null));

      updateBrute((prev) => (prev ? recalculateHookBrute(prev, {
        equippedTitle: res.equippedTitle,
        unlockedTitles: res.unlockedTitles,
      }) : null));

      updateData((data) => (data ? {
        ...data,
        brutes: data.brutes.map((b) => (b.name === bruteName
          ? recalculateHookBrute(b, {
            equippedTitle: res.equippedTitle,
            unlockedTitles: res.unlockedTitles,
          })
          : b)),
      } : null));

      Alert.open('success', t('pantheon.ranked.titleUpdated'));
      onUpdated?.();
    } catch (error) {
      catchError(Alert, error);
    }

    setBusyKey(null);
  };

  const unlockedTitleSet = new Set(opponentsData?.brute.unlockedTitles ?? []);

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
          <EmojiEvents />
          {t('pantheon.ranked.title')}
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

      <Tabs
        value={tab}
        onChange={(_, next: 'play' | 'leaderboard' | 'titles') => setTab(next)}
        variant="fullWidth"
        sx={{
          bgcolor: PANTHEON_COLORS.parchmentDark,
          borderBottom: `1.5px solid ${PANTHEON_COLORS.woodBorder}`,
          '& .MuiTab-root': {
            color: PANTHEON_COLORS.textSecondary,
            fontWeight: 800,
          },
          '& .Mui-selected': {
            color: PANTHEON_COLORS.textPrimary,
          },
        }}
      >
        {isOwner && (
          <Tab
            value="play"
            icon={<SportsKabaddi fontSize="small" />}
            iconPosition="start"
            label={t('pantheon.ranked.tabOpponents')}
          />
        )}
        <Tab
          value="leaderboard"
          icon={<EmojiEvents fontSize="small" />}
          iconPosition="start"
          label={t('pantheon.ranked.tabLeaderboard')}
        />
        {isOwner && (
          <Tab
            value="titles"
            icon={<WorkspacePremium fontSize="small" />}
            iconPosition="start"
            label={t('pantheon.ranked.tabTitles')}
          />
        )}
      </Tabs>

      <DialogContent sx={{
        p: 2.5,
        minHeight: 360,
      }}>
        {loading && (
          <Box sx={{
            display: 'flex',
            justifyContent: 'center',
            py: 5,
          }}>
            <CircularProgress sx={{ color: PANTHEON_COLORS.orangePrimary }} />
          </Box>
        )}

        {!loading && tab === 'play' && isOwner && opponentsData && (
          <Box>
            {(() => {
              const div = getPantheonRankedDivision(opponentsData.brute.rankedRating);

              return (
                <Box
                  sx={{
                    ...PANTHEON_UI.cardEquipped,
                    p: 1.5,
                    mb: 2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 1,
                  }}
                >
                  <Stack direction="row" spacing={1.25} alignItems="center">
                    <Box
                      component="img"
                      src={div.shieldImage}
                      alt={div.name[localeKey]}
                      sx={{
                        width: 48,
                        height: 48,
                        objectFit: 'contain',
                      }}
                    />
                    <Chip
                      label={div.name[localeKey]}
                      sx={{
                        bgcolor: div.bgColor,
                        color: div.color,
                        border: `2px solid ${div.borderColor}`,
                        fontWeight: 900,
                      }}
                    />
                    <Typography sx={{
                      color: PANTHEON_COLORS.textPrimary,
                      fontWeight: 900,
                      fontSize: 18,
                    }}>
                      {opponentsData.brute.rankedRating} ELO
                    </Typography>
                  </Stack>
                  <Typography sx={{
                    color: PANTHEON_COLORS.textSecondary,
                    fontWeight: 700,
                    fontSize: 13,
                  }}>
                    {`${opponentsData.brute.rankedWins}V / ${opponentsData.brute.rankedLosses}D`}
                    {' · '}
                    {t('pantheon.ranked.winReward', { gold: div.winGold })}
                  </Typography>
                </Box>
              );
            })()}

            <Grid container spacing={1.25}>
              {opponentsData.opponents.map((opp) => {
                const oppDiv = getPantheonRankedDivision(opp.rankedRating);

                return (
                  <Grid item xs={12} sm={6} key={opp.bruteId}>
                    <Box
                      sx={{
                        ...PANTHEON_UI.cardEquipped,
                        p: 1.25,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 1,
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
                          src={oppDiv.shieldImage}
                          alt={oppDiv.name[localeKey]}
                          sx={{
                            width: 36,
                            height: 36,
                            objectFit: 'contain',
                            flexShrink: 0,
                          }}
                        />
                        <Box sx={{ minWidth: 0 }}>
                          <Typography sx={{
                            color: PANTHEON_COLORS.textPrimary,
                            fontWeight: 800,
                            fontSize: 14,
                          }}>
                            {opp.name}
                          </Typography>
                          <Stack direction="row" spacing={0.5} alignItems="center" sx={{ mt: 0.25 }}>
                            <Chip
                              size="small"
                              label={`${oppDiv.name[localeKey]} · ${opp.rankedRating}`}
                              sx={{
                                height: 19,
                                fontSize: 10.5,
                                fontWeight: 800,
                                bgcolor: oppDiv.bgColor,
                                color: oppDiv.color,
                              }}
                            />
                          <Typography sx={{
                            color: PANTHEON_COLORS.textSecondary,
                            fontSize: 11.5,
                            fontWeight: 700,
                          }}>
                            {`Nv. ${opp.level}`}
                          </Typography>
                        </Stack>
                      </Box>
                      </Box>
                      <Button
                        size="small"
                        disabled={busyKey === opp.bruteId}
                        onClick={() => {
                          void handleFight(opp);
                        }}
                        sx={{
                          ...PANTHEON_UI.primaryOrangeBtn,
                          px: 1.5,
                          fontSize: 12,
                          flexShrink: 0,
                        }}
                      >
                        {t('pantheon.ranked.fightBtn')}
                      </Button>
                    </Box>
                  </Grid>
                );
              })}
            </Grid>
          </Box>
        )}

        {!loading && tab === 'leaderboard' && (
          <Box>
            <Stack
              direction="row"
              spacing={0.5}
              flexWrap="wrap"
              useFlexGap
              sx={{ mb: 1.5 }}
            >
              <Chip
                size="small"
                label={t('pantheon.ranked.allDivisions')}
                clickable
                onClick={() => setDivisionFilter('all')}
                sx={{
                  fontWeight: 800,
                  bgcolor: divisionFilter === 'all'
                    ? PANTHEON_COLORS.wood
                    : PANTHEON_COLORS.parchmentDark,
                  color: divisionFilter === 'all'
                    ? PANTHEON_COLORS.headerText
                    : PANTHEON_COLORS.textPrimary,
                }}
              />
              {PANTHEON_RANKED_DIVISIONS.map((div) => (
                <Chip
                  key={div.id}
                  size="small"
                  label={div.name[localeKey]}
                  clickable
                  onClick={() => setDivisionFilter(div.id)}
                  sx={{
                    fontWeight: 800,
                    bgcolor: divisionFilter === div.id
                      ? div.bgColor
                      : PANTHEON_COLORS.parchmentDark,
                    color: divisionFilter === div.id ? div.color : PANTHEON_COLORS.textPrimary,
                    border: `1px solid ${div.borderColor}`,
                  }}
                />
              ))}
            </Stack>

            <Stack spacing={0.6}>
              {(leaderboard?.entries ?? []).map((entry, idx) => {
                const div = getPantheonRankedDivision(entry.rankedRating);

                return (
                  <Box
                    key={entry.bruteId}
                    sx={{
                      ...PANTHEON_UI.cardEquipped,
                      px: 1.25,
                      py: 0.75,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 1,
                    }}
                  >
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography sx={{
                        color: PANTHEON_COLORS.textSecondary,
                        fontWeight: 900,
                        fontSize: 13,
                        minWidth: 26,
                      }}>
                        {`#${idx + 1}`}
                      </Typography>
                      <Box
                        component="img"
                        src={div.shieldImage}
                        alt={div.name[localeKey]}
                        sx={{
                          width: 28,
                          height: 28,
                          objectFit: 'contain',
                        }}
                      />
                      <Typography sx={{
                        color: PANTHEON_COLORS.textPrimary,
                        fontWeight: 800,
                        fontSize: 13.5,
                      }}>
                        {entry.name}
                      </Typography>
                      <Typography sx={{
                        color: PANTHEON_COLORS.textSecondary,
                        fontSize: 11.5,
                        fontWeight: 700,
                      }}>
                        {`Nv. ${entry.level}`}
                      </Typography>
                    </Stack>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography sx={{
                        color: PANTHEON_COLORS.textSecondary,
                        fontSize: 11.5,
                        fontWeight: 700,
                      }}>
                        {`${entry.rankedWins}V / ${entry.rankedLosses}D`}
                      </Typography>
                      <Chip
                        size="small"
                        label={`${div.name[localeKey]} · ${entry.rankedRating}`}
                        sx={{
                          height: 20,
                          fontSize: 11,
                          fontWeight: 800,
                          bgcolor: div.bgColor,
                          color: div.color,
                        }}
                      />
                    </Stack>
                  </Box>
                );
              })}
              {leaderboard && leaderboard.entries.length === 0 && (
                <Typography sx={{
                  color: PANTHEON_COLORS.textSecondary,
                  textAlign: 'center',
                  py: 3,
                }}>
                  {t('pantheon.ranked.emptyLeaderboard')}
                </Typography>
              )}
            </Stack>
          </Box>
        )}

        {!loading && tab === 'titles' && isOwner && (
          <Grid container spacing={1.25}>
            {PANTHEON_TITLES.map((titleDef) => {
              const unlocked = unlockedTitleSet.has(titleDef.id);
              const equipped = opponentsData?.brute.equippedTitle === titleDef.id;

              return (
                <Grid item xs={12} sm={6} key={titleDef.id}>
                  <Box
                    sx={{
                      ...PANTHEON_UI.cardEquipped,
                      p: 1.25,
                      opacity: unlocked ? 1 : 0.72,
                      borderColor: equipped ? '#2E7D32' : PANTHEON_COLORS.woodBorder,
                      borderWidth: equipped ? 2.5 : 1.5,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      height: '100%',
                    }}
                  >
                    <Box sx={{ mb: 1 }}>
                      <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                        spacing={0.5}
                      >
                        <Chip
                          size="small"
                          label={titleDef.name[localeKey]}
                          sx={{
                            bgcolor: titleDef.badgeColor,
                            color: '#FFF8E7',
                            fontWeight: 800,
                            fontSize: 11,
                          }}
                        />
                        {equipped && (
                          <CheckCircle sx={{
                            color: '#2E7D32',
                            fontSize: 18,
                          }} />
                        )}
                        {!unlocked && (
                          <Lock sx={{
                            color: PANTHEON_COLORS.textSecondary,
                            fontSize: 16,
                          }} />
                        )}
                      </Stack>
                      <Typography sx={{
                        color: '#1B5E20',
                        fontWeight: 800,
                        fontSize: 12,
                        mt: 0.75,
                      }}>
                        {titleDef.bonusSummary[localeKey]}
                      </Typography>
                      <Typography sx={{
                        color: PANTHEON_COLORS.textSecondary,
                        fontSize: 11.5,
                      }}>
                        {titleDef.requirement[localeKey]}
                      </Typography>
                    </Box>

                    {unlocked && (
                      <Button
                        size="small"
                        disabled={busyKey === titleDef.id || busyKey === 'none'}
                        onClick={() => {
                          void handleEquipTitle(equipped ? null : titleDef.id);
                        }}
                        sx={equipped ? PANTHEON_UI.secondaryBtn : PANTHEON_UI.primaryGreenBtn}
                      >
                        {equipped
                          ? t('pantheon.ranked.unequipTitle')
                          : t('pantheon.ranked.equipTitle')}
                      </Button>
                    )}
                  </Box>
                </Grid>
              );
            })}
          </Grid>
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
