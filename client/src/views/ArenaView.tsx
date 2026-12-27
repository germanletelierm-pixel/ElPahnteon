import {
  BrutesGetOpponentsResponse,
  getCalculatedBrute,
  getFightsLeft,
  getPantheonPanelSkin,
  getPantheonRankedDivision,
  getXPNeeded,
  PANTHEON_FIGHT_COOLDOWN_MS,
} from '@labrute/core';
import {
  Alert as MuiAlert, Box, Button, Grid, Paper, useMediaQuery, useTheme,
} from '@mui/material';
import React, {
  useCallback, useEffect, useMemo, useRef, useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { BruteBodyAndStats } from '../components/Brute/BruteBodyAndStats';
import { BruteButton } from '../components/Brute/BruteButton';
import { BruteLevelAndXP } from '../components/Brute/BruteLevelAndXP';
import { Link } from '../components/Link';
import { Loader } from '../components/Loader';
import { Page } from '../components/Page';
import { StyledInput } from '../components/StyledInput';
import { Text } from '../components/Text';
import { useAlert } from '../hooks/useAlert';
import { useAuth } from '../hooks/useAuth';
import { useBrute } from '../hooks/useBrute';
import { useServer } from '../hooks/useServer';
import { catchError } from '../utils/catchError';
import { useFightCooldown } from '../pantheon/useFightCooldown';

type CalculatedBruteGetOpponentsResponse = ReturnType<
  typeof getCalculatedBrute<BrutesGetOpponentsResponse[0]>
>[];

export const ArenaView = () => {
  const { t } = useTranslation('arena');
  const { bruteName } = useParams();
  const Alert = useAlert();
  const navigate = useNavigate();
  const theme = useTheme();
  const isMd = useMediaQuery(theme.breakpoints.down('md'));
  const { brute, updateBrute } = useBrute();

  const {
    modifiers, user, updateData, currentEvent, authing,
  } = useAuth();

  const Server = useServer();

  const [opponents, setOpponents] = useState<CalculatedBruteGetOpponentsResponse>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const fetchingRef = useRef(false);

  const xpNeededForNextLevel = useMemo(() => brute
    && getXPNeeded(brute.level + 1), [brute]);

  const fightsLeft = useMemo(
    () => (brute && getFightsLeft(brute)) ?? 0,
    [brute],
  );

  const isEventBrute = Boolean(brute?.eventId);

  const panelSkin = useMemo(
    () => getPantheonPanelSkin(user?.activePanelSkin ?? brute?.user?.activePanelSkin),
    [brute?.user?.activePanelSkin, user?.activePanelSkin],
  );

  const {
    isCoolingDown,
    remainingSeconds,
    syncAvailableAt,
  } = useFightCooldown(brute?.lastFightAt);

  // Fetch random opponents
  useEffect(() => {
    let isSubscribed = true;

    const cleanup = () => {
      isSubscribed = false;
    };

    if (!brute) {
      return cleanup;
    }

    if (!user || authing) {
      return cleanup;
    }

    // Redirect to cell if XP is too much
    // TODO: I think this part triggers when clicking on an opponent to fight it, redirecting to the cell page
    if (xpNeededForNextLevel && brute.xp >= xpNeededForNextLevel) {
      // Don't redirect if event brute who reached max level
      if (!brute.eventId || brute.level < (currentEvent?.maxLevel ?? 999)) {
        // Wait 500ms before redirecting to cell page
        setTimeout(() => {
          if (isSubscribed) {
            navigate(`/${brute.name}/cell`);
          }
        }, 500);
      }
    }

    // Redirect to cell only if an event brute doesn't have enough fights left
    if (isEventBrute && fightsLeft <= 0) {
      // Wait 500ms before redirecting to cell page
      setTimeout(() => {
        if (isSubscribed) {
          navigate(`/${brute.name}/cell`);
        }
      }, 500);
    }

    // Prevent duplicate fetches
    if (fetchingRef.current) {
      return cleanup;
    }

    fetchingRef.current = true;

    Server.Brute.getOpponents(brute.name, brute.level).then((data) => {
      setOpponents(data.map((opponent) => getCalculatedBrute(opponent, modifiers)));
      fetchingRef.current = false;
    }).catch((error) => {
      catchError(Alert, error);
      fetchingRef.current = false;
    });

    return cleanup;
  }, [brute, currentEvent?.maxLevel, fightsLeft, isEventBrute,
    xpNeededForNextLevel, modifiers, user, authing, Server.Brute, navigate, Alert]);

  const changeSearch = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(event.target.value);
  }, []);

  // Search for opponents
  const searchOpponent = useCallback(async () => {
    if (!brute) {
      return;
    }

    if (search.length < 3) {
      Alert.open('error', t('search.atLeastThreeCharacters'));

      return;
    }

    if (search === brute.name) {
      Alert.open('error', t('search.noSelf'));

      return;
    }

    try {
      const response = await Server.Brute.exists(search);

      if (!response.exists) {
        Alert.open('error', t('search.notFound'));
      } else {
        navigate(`/${bruteName || ''}/versus/${response.name}`);
      }
    } catch (error) {
      catchError(Alert, error);
    }
  }, [Alert, Server.Brute, brute, bruteName,
    navigate, search, t]);

  // Go to versus page
  const goToVersus = useCallback((
    opponent: CalculatedBruteGetOpponentsResponse[0],
  ) => async () => {
    if (!user || !brute || loading) {
      return;
    }

    // Skip versus page
    if (!user.displayVersusPage) {
      if (isCoolingDown) {
        return;
      }

      setLoading(true);

      // Create the fight
      try {
        const fight = await Server.Fight.create(brute.name, opponent.name);

        const lastFightAt = fight.nextFightAvailableAt
          ? new Date(new Date(fight.nextFightAvailableAt).getTime() - PANTHEON_FIGHT_COOLDOWN_MS)
          : new Date();

        if (fight.nextFightAvailableAt) {
          syncAvailableAt(fight.nextFightAvailableAt);
        }

        navigate(`/${brute.name}/fight/${fight.id}`);

        // Defer local stats updates to avoid showing the result in Arena before route transition.
        setTimeout(() => {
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
        }, 0);
      } catch (error) {
        const errorStatus = typeof error === 'object' && error !== null && 'status' in error
          ? (error as { status?: number }).status
          : undefined;

        if (errorStatus === 409) {
          syncAvailableAt(Date.now() + PANTHEON_FIGHT_COOLDOWN_MS);
        }

        catchError(Alert, error);
        setLoading(false);
      }
    } else {
      navigate(`/${bruteName || ''}/versus/${opponent.name}`, {
        state: { opponent },
      });
    }
  }, [
    Alert,
    Server.Fight,
    brute,
    bruteName,
    isCoolingDown,
    loading,
    navigate,
    syncAvailableAt,
    updateBrute,
    updateData,
    user,
  ]);

  return brute && (
    <Page headerUrl={`/${brute.name}/cell`}>
      <Paper sx={{
        mx: 3,
        px: 2.5,
        py: 1.25,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 1.5,
        borderRadius: 2,
        backgroundImage: `url(${panelSkin.headerFriezeImage})`,
        backgroundSize: 'auto 100%',
        backgroundRepeat: 'repeat-x',
        bgcolor: panelSkin.palette.headerBannerBg,
        border: `3px solid ${panelSkin.palette.outerBorder}`,
        boxShadow: '0 6px 14px rgba(0, 0, 0, 0.30)',
        position: 'relative',
        zIndex: 3,
      }}
      >
        <Text
          h3
          bold
          upperCase
          typo="handwritten"
          sx={{
            px: 2,
            py: 0.25,
            borderRadius: 1,
            bgcolor: panelSkin.palette.headerBannerBg,
            color: panelSkin.palette.headerTitleColor,
            border: `2px solid ${panelSkin.palette.headerBannerBorder}`,
            textShadow: panelSkin.palette.headerTitleShadow,
          }}
        >
          {t('title')}
        </Text>
        {isEventBrute ? (
          <Text
            bold
            sx={{
              px: 1.25,
              py: 0.3,
              borderRadius: 1,
              bgcolor: '#8B1E1E',
              color: '#FFFFFF',
              border: '1.5px solid #4A0E0E',
            }}
          >
            {fightsLeft > 1 ? t('fightsLeft', { value: getFightsLeft(brute) }) : t('fightLeft')}
          </Text>
        ) : (
          <Text
            bold
            sx={{
              px: 1.25,
              py: 0.3,
              borderRadius: 1,
              bgcolor: panelSkin.palette.arenaBadgeBg,
              color: panelSkin.palette.arenaBadgeColor,
              border: `1.5px solid ${panelSkin.palette.arenaBadgeBorder}`,
            }}
          >
            {t('pantheon.unlimitedArena')}
          </Text>
        )}
        {isCoolingDown && (
          <Text
            bold
            sx={{
              px: 1.25,
              py: 0.3,
              borderRadius: 1,
              bgcolor: '#D85A1A',
              color: '#FFFFFF',
              border: '1.5px solid #5C2408',
            }}
          >
            {t('pantheon.cooldownCountdown', { seconds: remainingSeconds })}
          </Text>
        )}
      </Paper>
      <Paper sx={{
        bgcolor: panelSkin.palette.panelBg,
        backgroundImage: `url(${panelSkin.frameTextureImage})`,
        backgroundSize: '512px 256px',
        border: `3px solid ${panelSkin.palette.outerBorder}`,
        borderRadius: 2,
        pt: 3,
        mt: -1.5,
        boxShadow: '0 10px 24px rgba(20, 10, 4, 0.36)',
      }}>
        {brute && loading ? <Loader height={420} /> : (
          <>
            {/* No XP won for event brutes at max level */}
            {brute.eventId && brute.level >= (currentEvent?.maxLevel ?? 999) && (
              <MuiAlert severity="info" sx={{ borderRadius: 0 }}>
                {t('noXP')}
              </MuiAlert>
            )}
            <Grid container spacing={1} sx={{ px: 1 }}>
              <Grid item xs={12} md={4.5}>
                <Text h4 bold color="secondary" center>{brute.name}</Text>
                <BruteLevelAndXP
                  brute={brute}
                  textProps={{
                    h3: false,
                    h5: true,
                    color: 'primary.text',
                    center: true,
                  }}
                  sx={{
                    mb: 1,
                    width: 120,
                    mx: 'auto',
                  }}
                />
                <BruteBodyAndStats brute={brute} isMd={isMd} />
                <Box sx={{
                  textAlign: 'center',
                  mt: 1,
                }}>
                  <Link to={`/${brute.name}/cell`}>
                    <Text bold>{t('backToCell')}</Text>
                  </Link>
                  {!isMd && (
                    <Box component="img" src={`/images${theme.palette.mode === 'dark' ? '/dark' : ''}/arena/bear.webp`} sx={{ maxWidth: 1 }} />
                  )}
                </Box>
              </Grid>
              <Grid item xs={12} md={5.3}>
                {loading ? <Loader height={346} /> : (
                  <Grid container spacing={1} mb={3}>
                    {opponents.map((opponent) => {
                      const oppDivision = getPantheonRankedDivision(opponent.rankedRating ?? 1000);

                      return (
                        <Grid item key={opponent.name} xs={12} sm={6}>
                          <Box sx={{
                            position: 'relative',
                            width: 192,
                            mx: 'auto',
                            height: 1,
                            p: 0.4,
                            borderRadius: 1.5,
                            bgcolor: panelSkin.palette.cardBg,
                            border: `2px solid ${panelSkin.palette.cardBorder}`,
                            transition: 'border-color 0.15s ease',
                            '&:hover': {
                              borderColor: panelSkin.palette.cardHoverBorder,
                            },
                          }}>
                            <BruteButton
                              brute={opponent}
                              onClick={goToVersus(opponent)}
                              displayDetails={user?.displayOpponentDetails}
                              shiftMargin
                              sx={{
                                width: 185,
                                height: 1,
                              }}
                            />
                            <Box
                              component="img"
                              src={oppDivision.shieldImage}
                              alt={oppDivision.id}
                              sx={{
                                position: 'absolute',
                                top: -10,
                                right: -10,
                                zIndex: 3,
                                width: 32,
                                height: 32,
                                objectFit: 'contain',
                                pointerEvents: 'none',
                                filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.5))',
                              }}
                            />
                          </Box>
                        </Grid>
                      );
                    })}
                  </Grid>
                )}
                <Box sx={{
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  justifyContent: 'center',
                  mt: 1,
                }}>
                  <StyledInput
                    onChange={changeSearch}
                    value={search}
                    sx={{ mr: 2 }}
                  />
                  <Button onClick={searchOpponent} variant="mybrute">{t('search')}</Button>
                </Box>
              </Grid>
              {!isMd && (
                <Grid item xs={12} md={2.2}>
                  <Text bold>{t('selectedOpponents')}</Text>
                  <Box component="img" src={`/images${theme.palette.mode === 'dark' ? '/dark' : ''}/arena/referee.webp`} sx={{ maxWidth: 1 }} />
                </Grid>
              )}
            </Grid>
          </>
        )}
      </Paper>
    </Page>
  );
};
