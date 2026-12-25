import {
  getPantheonWorkJob,
  PANTHEON_WORK_JOBS,
  PantheonWorkJobKey,
  PantheonWorkStateResponse,
} from '@labrute/core';
import {
  AccessTime, Close, MonetizationOn, Work,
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

export const formatRemainingMs = (diffMs: number): string => {
  const safeSec = Math.max(0, Math.floor(diffMs / 1000));
  const hours = Math.floor(safeSec / 3600);
  const minutes = Math.floor((safeSec % 3600) / 60);
  const seconds = safeSec % 60;

  return [
    String(hours).padStart(2, '0'),
    String(minutes).padStart(2, '0'),
    String(seconds).padStart(2, '0'),
  ].join(':');
};

export type AfkWorkDialogProps = {
  open: boolean;
  onClose: () => void;
  bruteName: string;
  onUpdated?: () => void;
};

export const AfkWorkDialog = ({
  open,
  onClose,
  bruteName,
  onUpdated,
}: AfkWorkDialogProps) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const localeKey = language === 'es' ? 'es' : 'en';
  const { updateData } = useAuth();
  const Server = useServer();
  const Alert = useAlert();

  const [state, setState] = useState<PantheonWorkStateResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const loadWork = useCallback(async () => {
    setLoading(true);

    try {
      const data = await Server.Pantheon.getWork(bruteName);

      setState(data);
      setNowMs(Date.now());
    } catch (error) {
      catchError(Alert, error);
    }

    setLoading(false);
  }, [Alert, Server.Pantheon, bruteName]);

  useEffect(() => {
    if (open) {
      void loadWork();
    }
  }, [loadWork, open]);

  useEffect(() => {
    if (!open || !state?.activeSession) {
      return () => { };
    }

    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    return () => {
      window.clearInterval(interval);
    };
  }, [open, state?.activeSession]);

  const handleStart = async (jobKey: PantheonWorkJobKey) => {
    setBusy(true);

    try {
      const session = await Server.Pantheon.startWork(bruteName, jobKey);

      setState((prev) => (prev ? {
        ...prev,
        activeSession: session,
      } : null));
      setNowMs(Date.now());
      Alert.open('success', t('pantheon.work.startedSuccess'));
      onUpdated?.();
    } catch (error) {
      catchError(Alert, error);
    }

    setBusy(false);
  };

  const handleClaim = async () => {
    setBusy(true);

    try {
      const res = await Server.Pantheon.claimWork(bruteName);

      updateData((prev) => (prev ? {
        ...prev,
        gold: res.userGold,
      } : null));

      Alert.open('success', t('pantheon.work.claimedSuccess', { gold: res.rewardGold }));
      await loadWork();
      onUpdated?.();
    } catch (error) {
      catchError(Alert, error);
    }

    setBusy(false);
  };

  const handleCancel = async () => {
    setBusy(true);

    try {
      await Server.Pantheon.cancelWork(bruteName);
      setState((prev) => (prev ? {
        ...prev,
        activeSession: null,
      } : null));
      Alert.open('info', t('pantheon.work.cancelledSuccess'));
      onUpdated?.();
    } catch (error) {
      catchError(Alert, error);
    }

    setBusy(false);
  };

  const activeSession = state?.activeSession ?? null;
  const activeEndsMs = activeSession ? new Date(activeSession.endsAtIso).getTime() : 0;
  const remainingMs = activeSession ? activeEndsMs - nowMs : 0;
  const readyToClaim = Boolean(activeSession && remainingMs <= 0);
  const activeJob = activeSession ? getPantheonWorkJob(activeSession.jobKey) : null;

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
          <Work />
          {t('pantheon.work.title')}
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
        <Typography
          variant="body2"
          sx={{
            color: PANTHEON_COLORS.textSecondary,
            fontWeight: 600,
            mb: 2,
          }}
        >
          {t('pantheon.work.subtitle')}
        </Typography>

        {loading && !state && (
          <Box sx={{
            display: 'flex',
            justifyContent: 'center',
            py: 5,
          }}>
            <CircularProgress sx={{ color: PANTHEON_COLORS.orangePrimary }} />
          </Box>
        )}

        {state && activeSession && (
          <Box
            sx={{
              ...PANTHEON_UI.cardEquipped,
              p: 2,
              mb: 2,
              borderColor: readyToClaim ? '#2E7D32' : '#5E6B38',
              borderWidth: 2,
            }}
          >
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              flexWrap="wrap"
              gap={1.5}
            >
              <Box>
                <Typography sx={{
                  color: PANTHEON_COLORS.textPrimary,
                  fontWeight: 900,
                  fontSize: 16,
                }}>
                  {activeJob ? activeJob.name[localeKey] : activeSession.jobKey}
                </Typography>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.5 }}>
                  <Chip
                    size="small"
                    icon={<AccessTime sx={{ fontSize: '14px !important' }} />}
                    label={readyToClaim
                      ? t('pantheon.work.readyBadge')
                      : formatRemainingMs(remainingMs)}
                    sx={{
                      fontWeight: 800,
                      bgcolor: readyToClaim ? '#2E7D32' : '#5E6B38',
                      color: '#FFFFFF',
                    }}
                  />
                  <Chip
                    size="small"
                    icon={<MonetizationOn sx={{ fontSize: '14px !important' }} />}
                    label={`+${activeSession.rewardGold} Oro`}
                    sx={{
                      fontWeight: 800,
                      bgcolor: '#FFE8B0',
                      color: '#4B2C16',
                    }}
                  />
                </Stack>
              </Box>

              <Stack direction="row" spacing={1}>
                {!readyToClaim && (
                  <Button
                    disabled={busy}
                    onClick={() => {
                      void handleCancel();
                    }}
                    sx={PANTHEON_UI.secondaryBtn}
                  >
                    {t('pantheon.work.cancelBtn')}
                  </Button>
                )}
                <Button
                  disabled={busy || !readyToClaim}
                  onClick={() => {
                    void handleClaim();
                  }}
                  sx={PANTHEON_UI.primaryGreenBtn}
                >
                  {t('pantheon.work.claimBtn')}
                </Button>
              </Stack>
            </Stack>
          </Box>
        )}

        {state && (
          <Grid container spacing={1.5}>
            {PANTHEON_WORK_JOBS.map((job) => {
              const quote = state.availableJobs.find((j) => j.key === job.key);

              return (
                <Grid item xs={12} sm={4} key={job.key}>
                  <Box
                    sx={{
                      ...PANTHEON_UI.cardEquipped,
                      p: 1.5,
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                    }}
                  >
                    <Box sx={{ mb: 1.5 }}>
                      <Typography sx={{
                        color: PANTHEON_COLORS.textPrimary,
                        fontWeight: 900,
                        fontSize: 14.5,
                        mb: 0.4,
                      }}>
                        {job.name[localeKey]}
                      </Typography>
                      <Typography sx={{
                        color: PANTHEON_COLORS.textSecondary,
                        fontSize: 12,
                        mb: 1,
                      }}>
                        {job.description[localeKey]}
                      </Typography>
                      <Chip
                        size="small"
                        icon={<MonetizationOn sx={{ fontSize: '14px !important' }} />}
                        label={`+${quote?.rewardGold ?? job.baseGold} Oro`}
                        sx={{
                          fontWeight: 800,
                          bgcolor: '#FFE8B0',
                          color: '#4B2C16',
                        }}
                      />
                    </Box>

                    <Button
                      fullWidth
                      disabled={busy || Boolean(activeSession)}
                      onClick={() => {
                        void handleStart(job.key);
                      }}
                      sx={PANTHEON_UI.primaryOrangeBtn}
                    >
                      {t('pantheon.work.startBtn')}
                    </Button>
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
