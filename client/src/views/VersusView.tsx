import {
  BrutesGetForVersusResponse,
  getXPNeeded,
  PANTHEON_FIGHT_COOLDOWN_MS,
} from '@labrute/core';
import {
  Box, Grid, useMediaQuery, useTheme,
} from '@mui/material';
import React, {
  useCallback, useEffect, useMemo,
} from 'react';
import { useTranslation } from 'react-i18next';
import {
  useLocation, useNavigate, useParams,
} from 'react-router';
import { BoxBg } from '../components/BoxBg';
import { BruteRender } from '../components/Brute/Body/BruteRender';
import { Page } from '../components/Page';
import { StyledButton } from '../components/StyledButton';
import { Text } from '../components/Text';
import { useAlert } from '../hooks/useAlert';
import { useAuth } from '../hooks/useAuth';
import { useBrute } from '../hooks/useBrute';
import { VersusMobileView } from './mobile/VersusMobileView';
import { useServer } from '../hooks/useServer';
import { catchError } from '../utils/catchError';
import { Loader } from '../components/Loader';
import { useFightCooldown } from '../pantheon/useFightCooldown';

export const VersusView = () => {
  const { t } = useTranslation('versus');
  const { opponentName } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const Alert = useAlert();

  const {
    user, updateData, currentEvent,
  } = useAuth();

  const { brute, updateBrute } = useBrute();
  const smallScreen = useMediaQuery('(max-width: 935px)');
  const { palette: { mode } } = useTheme();
  const Server = useServer();

  // Prevent multi click
  const [fighting, setFighting] = React.useState(false);

  const {
    isCoolingDown,
    remainingSeconds,
    syncAvailableAt,
  } = useFightCooldown(brute?.lastFightAt);

  // Use passed opponent data from state if available, otherwise fetch
  const passedOpponent = (location.state as Record<string, unknown>)?.opponent as
    BrutesGetForVersusResponse | undefined;

  const [opponent, setOpponent] = React.useState(passedOpponent ?? null);

  // Fetch opponent data only if not passed via state
  useEffect(() => {
    if (!passedOpponent && opponentName) {
      let isSubscribed = true;

      Server.Brute.getForVersus(opponentName).then((data) => {
        if (isSubscribed) {
          setOpponent(data);
        }
      }).catch((error) => {
        catchError(Alert, error);
      });

      return () => {
        isSubscribed = false;
      };
    }

    if (passedOpponent) {
      setOpponent(passedOpponent);
    }

    return undefined;
  }, [Alert, Server.Brute, opponentName, passedOpponent]);

  const xpNeededForNextLevel = useMemo(() => brute
    && getXPNeeded(brute.level + 1), [brute]);

  // Redirect if invalid params
  useEffect(() => {
    let isSubscribed = true;

    const cleanup = () => {
      isSubscribed = false;
    };

    if (!brute || !opponent || !user) {
      return cleanup;
    }

    if (brute.userId !== user.id) {
      navigate(`/${brute.name}/cell`);
    }

    if (opponent.name === brute.name) {
      navigate(`/${brute.name}/arena`);
    }

    if (xpNeededForNextLevel && brute.xp >= xpNeededForNextLevel) {
      if (!brute.eventId || brute.level < (currentEvent?.maxLevel ?? 999)) {
        // Wait 500ms before redirecting to cell page
        setTimeout(() => {
          if (isSubscribed) {
            navigate(`/${brute.name}/cell`);
          }
        }, 500);
      }
    }

    return cleanup;
  }, [brute, currentEvent?.maxLevel, navigate, opponent, user, xpNeededForNextLevel]);

  // Start fight
  const startFight = useCallback(async () => {
    if (!brute || !opponent || fighting || isCoolingDown) {
      return;
    }

    setFighting(true);

    try {
      // Create the fight
      const fight = await Server.Fight.create(brute.name, opponent.name);

      const lastFightAt = fight.nextFightAvailableAt
        ? new Date(new Date(fight.nextFightAvailableAt).getTime() - PANTHEON_FIGHT_COOLDOWN_MS)
        : new Date();

      if (fight.nextFightAvailableAt) {
        syncAvailableAt(fight.nextFightAvailableAt);
      }

      navigate(`/${brute.name}/fight/${fight.id}`);

      // Update brute data
      updateData((data) => (data ? ({
        ...data,
        brutes: data.brutes.map((b) => (b.name === brute.name ? {
          ...b,
          fightsLeft: fight.fightsLeft,
          xp: b.xp + fight.xpWon,
          victories: b.victories + fight.victories,
          losses: b.losses + fight.losses,
          lastFight: new Date(),
          lastFightAt,
        } : b)),
      }) : null));

      updateBrute((data) => (data ? ({
        ...data,
        fightsLeft: fight.fightsLeft,
        xp: data.xp + fight.xpWon,
        victories: data.victories + fight.victories,
        losses: data.losses + fight.losses,
        lastFight: new Date(),
        lastFightAt,
      }) : null));
    } catch (error) {
      const errorStatus = typeof error === 'object' && error !== null && 'status' in error
        ? (error as { status?: number }).status
        : undefined;

      if (errorStatus === 409) {
        syncAvailableAt(Date.now() + PANTHEON_FIGHT_COOLDOWN_MS);
      }

      catchError(Alert, error);
    }

    setFighting(false);
  }, [
    Alert,
    Server.Fight,
    brute,
    fighting,
    isCoolingDown,
    navigate,
    opponent,
    syncAvailableAt,
    updateBrute,
    updateData,
  ]);

  if (brute && opponent && smallScreen) {
    return (
      <VersusMobileView
        brute={brute}
        opponent={opponent}
        startFight={startFight}
        fighting={fighting}
        isCoolingDown={isCoolingDown}
        remainingSeconds={remainingSeconds}
      />
    );
  }

  return brute && opponent && (
    <Page headerUrl={`/${brute.name}/cell`}>
      <BoxBg
        src={`/images${mode === 'dark' ? '/dark' : ''}/versus/background.webp`}
        sx={{
          width: 881,
          maxWidth: 1,
          height: 504,
          mx: 'auto',
          pt: 1.5,
          textAlign: 'center',
        }}
      >
        <Text h2 smallCaps bold color="text.primary">{t('dareChallenge', { value: opponent.name })}</Text>
        <Grid container spacing={2} sx={{
          mt: 4,
          mb: 5,
        }}>
          <Grid item xs={12} sm={4}>
            <Box width={100} height={270} mx="auto">
              <BruteRender
                brute={brute}
              />
            </Box>
            <Text h3 smallCaps bold color="text.primary">{brute.name}</Text>
            <Text h5 upperCase bold color="secondary">{t('level')} {brute.level}</Text>
          </Grid>
          <Grid item xs={4} sx={{
            display: {
              xs: 'none',
              sm: 'block',
            },
          }} />
          <Grid item xs={12} sm={4}>
            <Box width={100} height={270} mx="auto">
              <BruteRender
                brute={opponent}
                looking="left"
              />
            </Box>
            <Text h3 smallCaps bold color="text.primary">{opponent.name}</Text>
            <Text h5 upperCase bold color="secondary">{t('level')} {opponent.level}</Text>
          </Grid>
        </Grid>
        <StyledButton
          onClick={startFight}
          sx={{
            ml: '39.8%',
            ...(isCoolingDown ? {
              opacity: 0.65,
              pointerEvents: 'none',
            } : {}),
          }}
        >
          {fighting ? <Loader color="success" size="16px" /> : (
            <Text h5 typo="handwritten" upperCase bold color="secondary">
              {isCoolingDown
                ? t('pantheon.cooldownCountdown', { seconds: remainingSeconds })
                : t('startFight')}
            </Text>
          )}
        </StyledButton>
      </BoxBg>
    </Page>
  );
};
