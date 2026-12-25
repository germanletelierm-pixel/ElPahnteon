import {
  getPantheonMissionTemplate,
  PantheonDailyMissionDTO,
  PantheonMissionsResponse,
} from '@labrute/core';
import {
  AssignmentTurnedIn, CheckCircle, Close, Diamond, LocalFireDepartment, MonetizationOn,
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
  useCallback, useEffect, useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { useAlert } from '../hooks/useAlert';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { useServer } from '../hooks/useServer';
import { catchError } from '../utils/catchError';
import { PANTHEON_COLORS, PANTHEON_UI } from './pantheonUiTheme';

export type MissionsStreakDialogProps = {
  open: boolean;
  onClose: () => void;
  onUpdated?: () => void;
};

export const MissionsStreakDialog = ({
  open,
  onClose,
  onUpdated,
}: MissionsStreakDialogProps) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const localeKey = language === 'es' ? 'es' : 'en';
  const { user, updateData } = useAuth();
  const Server = useServer();
  const Alert = useAlert();

  const [data, setData] = useState<PantheonMissionsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const loadMissions = useCallback(async () => {
    if (!user) {
      return;
    }

    setLoading(true);

    try {
      const response = await Server.Pantheon.getMissions();

      setData(response);
    } catch (error) {
      catchError(Alert, error);
    }

    setLoading(false);
  }, [Alert, Server.Pantheon, user]);

  useEffect(() => {
    if (open) {
      void loadMissions();
    }
  }, [loadMissions, open]);

  const handleClaimMission = async (mission: PantheonDailyMissionDTO) => {
    setBusyKey(mission.id);

    try {
      const res = await Server.Pantheon.claimMission(mission.id);

      setData((prev) => (prev ? {
        ...prev,
        userGold: res.userGold,
        userDiamonds: res.userDiamonds,
        missions: prev.missions.map((item) => (item.id === mission.id
          ? {
            ...item,
            claimedAt: res.claimedAt,
          }
          : item)),
      } : null));

      updateData((prev) => (prev ? {
        ...prev,
        gold: res.userGold,
        diamonds: res.userDiamonds,
      } : null));

      Alert.open('success', t('pantheon.missions.claimedSuccess'));
      onUpdated?.();
    } catch (error) {
      catchError(Alert, error);
    }

    setBusyKey(null);
  };

  const handleClaimStreak = async () => {
    setBusyKey('streak');

    try {
      const res = await Server.Pantheon.claimStreak();

      setData((prev) => (prev ? {
        ...prev,
        userGold: res.userGold,
        userDiamonds: res.userDiamonds,
        streak: {
          ...prev.streak,
          loginStreak: res.loginStreak,
          lastStreakClaimDate: res.claimedDateKey,
          canClaimStreakToday: false,
        },
      } : null));

      updateData((prev) => (prev ? {
        ...prev,
        gold: res.userGold,
        diamonds: res.userDiamonds,
        loginStreak: res.loginStreak,
        lastStreakClaimDate: res.claimedDateKey,
      } : null));

      Alert.open('success', t('pantheon.missions.streakClaimed'));
      onUpdated?.();
    } catch (error) {
      catchError(Alert, error);
    }

    setBusyKey(null);
  };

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
          <AssignmentTurnedIn />
          {t('pantheon.missions.title')}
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
        {loading && !data && (
          <Box sx={{
            display: 'flex',
            justifyContent: 'center',
            py: 5,
          }}>
            <CircularProgress sx={{ color: PANTHEON_COLORS.orangePrimary }} />
          </Box>
        )}

        {data && (
          <Stack spacing={2.5}>
            {/* 7-Day Login Streak */}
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
                sx={{ mb: 1.25 }}
              >
                <Typography
                  sx={{
                    color: PANTHEON_COLORS.textPrimary,
                    fontWeight: 900,
                    fontSize: 15,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.75,
                  }}
                >
                  <LocalFireDepartment sx={{ color: '#D85A1A' }} />
                  {t('pantheon.missions.streakTitle', { day: data.streak.loginStreak })}
                </Typography>
                <Button
                  size="small"
                  disabled={!data.streak.canClaimStreakToday || busyKey === 'streak'}
                  onClick={() => {
                    void handleClaimStreak();
                  }}
                  sx={PANTHEON_UI.primaryGreenBtn}
                >
                  {data.streak.canClaimStreakToday
                    ? t('pantheon.missions.claimDay', { day: data.streak.claimableDay })
                    : t('pantheon.missions.streakAlreadyClaimed')}
                </Button>
              </Stack>

              <Grid container spacing={0.75}>
                {data.streak.rewards.map((reward) => {
                  const claimed = !data.streak.canClaimStreakToday
                    ? reward.day <= data.streak.loginStreak
                    : reward.day < data.streak.claimableDay;

                  const isNext = data.streak.canClaimStreakToday
                    && reward.day === data.streak.claimableDay;

                  let dayBg: string = PANTHEON_COLORS.slotEmpty;

                  if (claimed) {
                    dayBg = '#D4E6C5';
                  } else if (isNext) {
                    dayBg = '#FFE8B0';
                  }

                  return (
                    <Grid item xs={6} sm={12 / 7} key={reward.day}>
                      <Box
                        sx={{
                          p: 0.75,
                          borderRadius: 1.25,
                          textAlign: 'center',
                          bgcolor: dayBg,
                          border: isNext
                            ? '2px solid #D85A1A'
                            : `1.5px solid ${PANTHEON_COLORS.woodBorder}`,
                        }}
                      >
                        <Typography sx={{
                          color: PANTHEON_COLORS.textSecondary,
                          fontSize: 10.5,
                          fontWeight: 800,
                        }}>
                          {t('pantheon.missions.dayLabel', { day: reward.day })}
                        </Typography>
                        <Typography sx={{
                          color: PANTHEON_COLORS.textPrimary,
                          fontSize: 11.5,
                          fontWeight: 900,
                        }}>
                          {`${reward.gold} Oro`}
                        </Typography>
                        {reward.diamonds > 0 && (
                          <Typography sx={{
                            color: '#1565C0',
                            fontSize: 11,
                            fontWeight: 900,
                          }}>
                            {`+${reward.diamonds} 💎`}
                          </Typography>
                        )}
                        {claimed && (
                          <CheckCircle sx={{
                            color: '#2E7D32',
                            fontSize: 15,
                            mt: 0.2,
                          }} />
                        )}
                      </Box>
                    </Grid>
                  );
                })}
              </Grid>
            </Box>

            {/* 3 Daily Missions */}
            <Box>
              <Typography
                sx={{
                  color: PANTHEON_COLORS.textPrimary,
                  fontWeight: 900,
                  fontSize: 15,
                  mb: 1,
                }}
              >
                {t('pantheon.missions.dailyHeading', { date: data.dateKey })}
              </Typography>
              <Stack spacing={1}>
                {data.missions.map((mission) => {
                  const template = getPantheonMissionTemplate(mission.missionKey);
                  const pct = Math.min(100, Math.round((mission.progress / mission.target) * 100));
                  const completed = mission.progress >= mission.target;
                  const claimed = mission.claimedAt !== null;

                  return (
                    <Box
                      key={mission.id}
                      sx={{
                        ...PANTHEON_UI.cardEquipped,
                        p: 1.5,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 1.5,
                        flexWrap: 'wrap',
                      }}
                    >
                      <Box sx={{
                        flex: 1,
                        minWidth: 220,
                      }}>
                        <Typography sx={{
                          color: PANTHEON_COLORS.textPrimary,
                          fontWeight: 800,
                          fontSize: 14,
                        }}>
                          {template ? template.title[localeKey] : mission.missionKey}
                        </Typography>
                        <Typography sx={{
                          color: PANTHEON_COLORS.textSecondary,
                          fontSize: 12,
                          mb: 0.75,
                        }}>
                          {template ? template.description[localeKey] : ''}
                        </Typography>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <LinearProgress
                            variant="determinate"
                            value={pct}
                            color={completed ? 'success' : 'warning'}
                            sx={{
                              flex: 1,
                              height: 7,
                              borderRadius: 4,
                            }}
                          />
                          <Typography sx={{
                            color: PANTHEON_COLORS.textPrimary,
                            fontWeight: 800,
                            fontSize: 12,
                            minWidth: 44,
                            textAlign: 'right',
                          }}>
                            {`${mission.progress}/${mission.target}`}
                          </Typography>
                        </Stack>
                      </Box>

                      <Stack direction="row" spacing={1} alignItems="center">
                        <Chip
                          size="small"
                          icon={<MonetizationOn sx={{ fontSize: '15px !important' }} />}
                          label={`+${mission.rewardGold}`}
                          sx={{
                            fontWeight: 800,
                            bgcolor: '#FFE8B0',
                            color: '#4B2C16',
                          }}
                        />
                        {mission.rewardDiamonds > 0 && (
                          <Chip
                            size="small"
                            icon={<Diamond sx={{ fontSize: '15px !important' }} />}
                            label={`+${mission.rewardDiamonds}`}
                            sx={{
                              fontWeight: 800,
                              bgcolor: '#BBDEFB',
                              color: '#0D47A1',
                            }}
                          />
                        )}
                        {claimed ? (
                          <Chip
                            size="small"
                            icon={<CheckCircle sx={{
                              fontSize: '15px !important',
                              color: '#FFFFFF !important',
                            }} />}
                            label={t('pantheon.missions.claimedBadge')}
                            sx={{
                              fontWeight: 800,
                              bgcolor: '#2E7D32',
                              color: '#FFFFFF',
                            }}
                          />
                        ) : (
                          <Button
                            size="small"
                            disabled={!completed || busyKey === mission.id}
                            onClick={() => {
                              void handleClaimMission(mission);
                            }}
                            sx={PANTHEON_UI.primaryGreenBtn}
                          >
                            {t('pantheon.missions.claimBtn')}
                          </Button>
                        )}
                      </Stack>
                    </Box>
                  );
                })}
              </Stack>
            </Box>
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
