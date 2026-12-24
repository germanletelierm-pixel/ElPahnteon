import {
  FightGetResponse,
  PANTHEON_FIGHT_COOLDOWN_MS,
  PantheonTrainingDummyResponse,
} from '@labrute/core';
import {
  Close, FitnessCenter, Replay,
} from '@mui/icons-material';
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  Paper,
  Typography,
} from '@mui/material';
import React, {
  useCallback, useEffect, useMemo, useRef, useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { FightComponent } from '../components/Arena/FightComponent';
import { useAlert } from '../hooks/useAlert';
import { useServer } from '../hooks/useServer';
import { catchError } from '../utils/catchError';
import { useFightCooldown } from './useFightCooldown';

export type TrainingDummyDialogProps = {
  open: boolean;
  onClose: () => void;
  bruteId: string;
  bruteName: string;
};

export const TrainingDummyDialog = ({
  open,
  onClose,
  bruteId,
  bruteName,
}: TrainingDummyDialogProps) => {
  const { t } = useTranslation();
  const Alert = useAlert();
  const Server = useServer();

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PantheonTrainingDummyResponse | null>(null);
  const [runId, setRunId] = useState(0);
  const autoStartedRef = useRef(false);

  const {
    isCoolingDown,
    remainingSeconds,
    syncAvailableAt,
  } = useFightCooldown(null);

  const runTraining = useCallback(async () => {
    if (loading || isCoolingDown) {
      return;
    }

    setLoading(true);

    try {
      const response = await Server.Pantheon.trainingDummy({ bruteName });

      setResult(response);
      setRunId((prev) => prev + 1);

      if (response.nextFightAvailableAt) {
        syncAvailableAt(response.nextFightAvailableAt);
      } else {
        syncAvailableAt(Date.now() + PANTHEON_FIGHT_COOLDOWN_MS);
      }
    } catch (error) {
      const errorStatus = typeof error === 'object' && error !== null && 'status' in error
        ? (error as { status?: number }).status
        : undefined;

      if (errorStatus === 409) {
        syncAvailableAt(Date.now() + PANTHEON_FIGHT_COOLDOWN_MS);
      }

      catchError(Alert, error);
    }

    setLoading(false);
  }, [Alert, Server.Pantheon, bruteName, isCoolingDown, loading, syncAvailableAt]);

  useEffect(() => {
    if (!open) {
      autoStartedRef.current = false;

      return;
    }

    if (!autoStartedRef.current && !result && !isCoolingDown && !loading) {
      autoStartedRef.current = true;
      void runTraining();
    }
  }, [isCoolingDown, loading, open, result, runTraining]);

  const syntheticFight = useMemo<FightGetResponse | null>(() => {
    if (!result) {
      return null;
    }

    return {
      id: `training-${bruteId}-${runId}`,
      date: new Date(),
      brute1Id: bruteId,
      brute2Id: null,
      winnerId: result.fight.winnerId,
      loserId: result.fight.loserId,
      winner: result.fight.winner,
      loser: result.fight.loser,
      fighters: result.fight.fighters,
      steps: result.fight.steps,
      background: result.fight.background,
      tournamentId: null,
      tournamentStep: 0,
      clanWarId: null,
      modifiers: [],
      favoritedBy: [],
      favoriteCount: 0,
    };
  }, [bruteId, result, runId]);

  const metricCards = result ? [
    {
      label: t('pantheon.dummyTotalDamage'),
      value: result.summary.totalDamage,
    },
    {
      label: t('pantheon.dummyHits'),
      value: result.summary.hits,
    },
    {
      label: t('pantheon.dummyCrits'),
      value: result.summary.crits,
    },
    {
      label: t('pantheon.dummyMaxHit'),
      value: result.summary.maxHit,
    },
    {
      label: t('pantheon.dummyTurns'),
      value: result.summary.turns,
    },
  ] : [];

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <Box sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
        }}>
          <FitnessCenter color="warning" />
          <Typography variant="h6" component="span">
            {t('pantheon.trainingDummyButton')}
          </Typography>
        </Box>
        <IconButton size="small" onClick={onClose} aria-label={t('cancel')}>
          <Close />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          {t('pantheon.trainingDummySubtitle')}
        </Typography>

        {loading && !syntheticFight && (
          <Box sx={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            height: 300,
          }}>
            <CircularProgress />
          </Box>
        )}

        {syntheticFight && (
          <Box sx={{
            maxWidth: 520,
            mx: 'auto',
          }}>
            <FightComponent fight={syntheticFight} ephemeral />
          </Box>
        )}

        {metricCards.length > 0 && (
          <Grid container spacing={1} sx={{ mt: 1.5 }}>
            {metricCards.map((metric) => (
              <Grid item xs={6} sm={2.4} key={metric.label}>
                <Paper
                  variant="outlined"
                  sx={{
                    p: 1,
                    textAlign: 'center',
                    bgcolor: 'background.paperAccent',
                  }}
                >
                  <Typography variant="caption" color="text.secondary" display="block">
                    {metric.label}
                  </Typography>
                  <Typography variant="h6" fontWeight={700}>
                    {metric.value}
                  </Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>
          {t('cancel')}
        </Button>
        <Button
          variant="contained"
          color="warning"
          startIcon={loading ? <CircularProgress size={16} color="inherit" /> : <Replay />}
          disabled={loading || isCoolingDown}
          onClick={runTraining}
        >
          {isCoolingDown
            ? t('pantheon.trainAgainCooldown', { seconds: remainingSeconds })
            : t('pantheon.trainAgain')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
