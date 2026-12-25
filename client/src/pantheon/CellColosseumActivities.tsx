import {
  CalculatedBrute,
  getPantheonRankedDivision,
  PantheonColosseumSummaryResponse,
} from '@labrute/core';
import {
  AssignmentTurnedIn, EmojiEvents, Whatshot, Work,
} from '@mui/icons-material';
import {
  Box, LinearProgress, Stack, Typography,
} from '@mui/material';
import React, {
  useCallback, useEffect, useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { useServer } from '../hooks/useServer';
import { AfkWorkDialog, formatRemainingMs } from './AfkWorkDialog';
import { BrutePlaqueButton } from './BrutePlaqueButton';
import { MissionsStreakDialog } from './MissionsStreakDialog';
import { PANTHEON_COLORS } from './pantheonUiTheme';
import { RankedDialog } from './RankedDialog';
import { WeeklyTitanDialog } from './WeeklyTitanDialog';

type CellColosseumActivitiesProps = {
  brute: CalculatedBrute;
  isOwner: boolean;
  summary: PantheonColosseumSummaryResponse | null;
  onRefresh: () => void;
};

/**
 * Right-column Colosseum hub card styled in El Bruto wood/parchment with 4 hand-drawn
 * BrutePlaqueButton actions and live claimable notification dots.
 */
export const CellColosseumActivities = ({
  brute,
  isOwner,
  summary,
  onRefresh,
}: CellColosseumActivitiesProps) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const localeKey = language === 'es' ? 'es' : 'en';
  const { user, openAuthDialog } = useAuth();

  const [rankedOpen, setRankedOpen] = useState(false);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [titanOpen, setTitanOpen] = useState(false);
  const [workOpen, setWorkOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const activeWork = summary?.ownerActivities?.activeWork ?? null;

  useEffect(() => {
    if (!activeWork || activeWork.readyToClaim) {
      return () => { };
    }

    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    return () => {
      window.clearInterval(interval);
    };
  }, [activeWork]);

  const division = getPantheonRankedDivision(
    summary?.ranked.rating ?? brute.rankedRating ?? 1000,
  );

  const rating = summary?.ranked.rating ?? brute.rankedRating ?? 1000;
  const missionsDone = summary?.ownerActivities?.missionsCompleted ?? 0;
  const missionsTotal = summary?.ownerActivities?.missionsTotal ?? 3;

  const hasMissionDot = Boolean(
    summary?.ownerActivities?.hasClaimableMission
    || summary?.ownerActivities?.canClaimStreak,
  );

  const hasTitanDot = Boolean(summary?.ownerActivities?.hasClaimableTitanMilestone);

  let workSubtitle: string = t('pantheon.colosseum.workAvailable');
  let workDot = false;

  if (activeWork) {
    const diffMs = new Date(activeWork.endsAtIso).getTime() - nowMs;

    if (diffMs <= 0 || activeWork.readyToClaim) {
      workSubtitle = t('pantheon.colosseum.workReady');
      workDot = true;
    } else {
      workSubtitle = formatRemainingMs(diffMs);
    }
  }

  const requireLoginOr = (action: () => void) => () => {
    if (!user) {
      openAuthDialog('login');

      return;
    }

    action();
  };

  return (
    <Box
      sx={{
        mt: 1.5,
        ml: 2,
        p: 1.25,
        borderRadius: 2,
        bgcolor: PANTHEON_COLORS.parchment,
        border: `2.5px solid ${PANTHEON_COLORS.wood}`,
        boxShadow: '0 4px 12px rgba(43, 24, 14, 0.25)',
      }}
    >
      <Typography
        sx={{
          bgcolor: PANTHEON_COLORS.wood,
          color: PANTHEON_COLORS.headerText,
          fontWeight: 900,
          fontSize: 12,
          textAlign: 'center',
          borderRadius: 1,
          py: 0.45,
          px: 1,
          mb: 1.1,
          letterSpacing: 0.3,
          textTransform: 'uppercase',
        }}
      >
        {t('pantheon.colosseum.title')}
      </Typography>

      <Stack spacing={0.9}>
        {/* 1. Ranked 1v1 */}
        <BrutePlaqueButton
          variant="ranked"
          size="sm"
          fullWidth
          icon={<EmojiEvents sx={{ fontSize: 16 }} />}
          subtitle={`${division.name[localeKey]} · ${rating}`}
          onClick={() => setRankedOpen(true)}
        >
          {t('pantheon.colosseum.rankedBtn')}
        </BrutePlaqueButton>

        {/* 2. Daily Missions & 7-Day Streak */}
        <BrutePlaqueButton
          variant="parchment"
          size="sm"
          fullWidth
          badgeDot={hasMissionDot}
          icon={<AssignmentTurnedIn sx={{ fontSize: 16 }} />}
          subtitle={isOwner
            ? t('pantheon.colosseum.missionsSub', {
              done: missionsDone,
              total: missionsTotal,
            })
            : t('pantheon.colosseum.loginHint')}
          onClick={requireLoginOr(() => setMissionsOpen(true))}
        >
          {t('pantheon.colosseum.missionsBtn')}
        </BrutePlaqueButton>

        {/* 3. Weekly Titan */}
        <Box>
          <BrutePlaqueButton
            variant="divine"
            size="sm"
            fullWidth
            badgeDot={hasTitanDot}
            icon={<Whatshot sx={{ fontSize: 16 }} />}
            subtitle={summary
              ? `${summary.titan.name} · ${summary.titan.hpPercent.toFixed(0)}%`
              : t('pantheon.colosseum.titanLoading')}
            onClick={() => setTitanOpen(true)}
          >
            {t('pantheon.colosseum.titanBtn')}
          </BrutePlaqueButton>
          {summary && (
            <LinearProgress
              variant="determinate"
              value={summary.titan.hpPercent}
              color={summary.titan.defeated ? 'success' : 'error'}
              sx={{
                height: 5,
                borderRadius: 3,
                mt: 0.4,
                mx: 0.5,
              }}
            />
          )}
        </Box>

        {/* 4. AFK Work */}
        <BrutePlaqueButton
          variant="work"
          size="sm"
          fullWidth
          badgeDot={workDot}
          icon={<Work sx={{ fontSize: 16 }} />}
          subtitle={isOwner ? workSubtitle : t('pantheon.colosseum.loginHint')}
          onClick={requireLoginOr(() => setWorkOpen(true))}
        >
          {t('pantheon.colosseum.workBtn')}
        </BrutePlaqueButton>
      </Stack>

      <RankedDialog
        open={rankedOpen}
        onClose={() => setRankedOpen(false)}
        bruteName={brute.name}
        isOwner={isOwner}
        onUpdated={onRefresh}
      />
      <MissionsStreakDialog
        open={missionsOpen}
        onClose={() => setMissionsOpen(false)}
        onUpdated={onRefresh}
      />
      <WeeklyTitanDialog
        open={titanOpen}
        onClose={() => setTitanOpen(false)}
        bruteId={brute.id}
        bruteName={brute.name}
        isOwner={isOwner}
        onUpdated={onRefresh}
      />
      {isOwner && (
        <AfkWorkDialog
          open={workOpen}
          onClose={() => setWorkOpen(false)}
          bruteName={brute.name}
          onUpdated={onRefresh}
        />
      )}
    </Box>
  );
};

export const useColosseumSummary = (bruteName: string | undefined) => {
  const Server = useServer();
  const [summary, setSummary] = useState<PantheonColosseumSummaryResponse | null>(null);

  const refresh = useCallback(async () => {
    if (!bruteName) {
      return;
    }

    try {
      const data = await Server.Pantheon.getColosseumSummary(bruteName);

      setSummary(data);
    } catch {
      // Keep cell rendering smoothly if summary endpoint is temporarily unreachable.
    }
  }, [Server.Pantheon, bruteName]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return {
    summary,
    refresh: () => {
      void refresh();
    },
  };
};
