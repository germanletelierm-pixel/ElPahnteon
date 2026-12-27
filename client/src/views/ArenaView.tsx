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
  Alert as MuiAlert, Box, Button, Paper, useMediaQuery, useTheme,
} from '@mui/material';
import React, {
  useCallback, useEffect, useMemo, useRef, useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { BruteBodyAndStats } from '../components/Brute/BruteBodyAndStats';
import { BruteButton } from '../components/Brute/BruteButton';
import { BruteLevelAndXP } from '../components/Brute/BruteLevelAndXP';
import { Loader } from '../components/Loader';
import { Page } from '../components/Page';
import { StyledInput } from '../components/StyledInput';
import { Text } from '../components/Text';
import { useAlert } from '../hooks/useAlert';
import { useAuth } from '../hooks/useAuth';
import { useBrute } from '../hooks/useBrute';
import { useServer } from '../hooks/useServer';
import { BrutePlaqueButton } from '../pantheon/BrutePlaqueButton';
import { BruteProfileHeader } from '../pantheon/BruteProfileHeader';
import { useFightCooldown } from '../pantheon/useFightCooldown';
import { catchError } from '../utils/catchError';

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

  const isMarble = panelSkin.id === 'olympus_marble';

  const {
    isCoolingDown,
    remainingSeconds,
    syncAvailableAt,
  } = useFightCooldown(brute?.lastFightAt);

  useEffect(() => {
    let isSubscribed = true;

    const cleanup = () => {
      isSubscribed = false;
    };

    if (!brute || !user || authing) {
      return cleanup;
    }

    if (xpNeededForNextLevel && brute.xp >= xpNeededForNextLevel) {
      if (!brute.eventId || brute.level < (currentEvent?.maxLevel ?? 999)) {
        setTimeout(() => {
          if (isSubscribed) {
            navigate(`/${brute.name}/cell`);
          }
        }, 500);
      }
    }

    if (isEventBrute && fightsLeft <= 0) {
      setTimeout(() => {
        if (isSubscribed) {
          navigate(`/${brute.name}/cell`);
        }
      }, 500);
    }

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
  }, [Alert, Server.Brute, brute, bruteName, navigate, search, t]);

  const goToVersus = useCallback((
    opponent: CalculatedBruteGetOpponentsResponse[0],
  ) => async () => {
    if (!user || !brute || loading) {
      return;
    }

    if (!user.displayVersusPage) {
      if (isCoolingDown) {
        return;
      }

      setLoading(true);

      try {
        const fight = await Server.Fight.create(brute.name, opponent.name);

        const lastFightAt = fight.nextFightAvailableAt
          ? new Date(new Date(fight.nextFightAvailableAt).getTime() - PANTHEON_FIGHT_COOLDOWN_MS)
          : new Date();

        if (fight.nextFightAvailableAt) {
          syncAvailableAt(fight.nextFightAvailableAt);
        }

        navigate(`/${brute.name}/fight/${fight.id}`);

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

  const cornerBracketSx = {
    position: 'absolute' as const,
    width: 18,
    height: 18,
    pointerEvents: 'none' as const,
    zIndex: 4,
    bgcolor: isMarble ? '#D4AF37' : '#8A5A32',
    border: `2px solid ${isMarble ? '#8C6A1A' : '#3E220D'}`,
    borderRadius: '3px',
    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45)',
  };

  return brute && (
    <Page headerUrl={`/${brute.name}/cell`}>
      {/* SHARED UNIFIED PROFILE HEADER (matches CellView 1:1) */}
      <BruteProfileHeader />

      {/* MAIN ARENA FRAME (zero negative margins, real architectural skin) */}
      <Paper
        sx={{
          position: 'relative',
          width: '100%',
          boxSizing: 'border-box',
          overflow: 'hidden',
          borderRadius: '14px',
          bgcolor: panelSkin.palette.panelBg,
          backgroundImage: `url(${panelSkin.frameTextureImage})`,
          backgroundSize: '512px 256px',
          border: `4px solid ${panelSkin.palette.outerBorder}`,
          boxShadow: '0 12px 28px rgba(20, 10, 4, 0.42), inset 0 0 0 2px rgba(255,255,255,0.22)',
        }}
      >
        {/* Decorative riveted corner brackets */}
        <Box aria-hidden="true" sx={{
          ...cornerBracketSx,
          top: 6,
          left: 6,
        }} />
        <Box aria-hidden="true" sx={{
          ...cornerBracketSx,
          top: 6,
          right: 6,
        }} />
        <Box aria-hidden="true" sx={{
          ...cornerBracketSx,
          bottom: 6,
          left: 6,
        }} />
        <Box aria-hidden="true" sx={{
          ...cornerBracketSx,
          bottom: 6,
          right: 6,
        }} />

        {/* Architectural Header Frieze with ARENA crest & unlimited ribbon */}
        <Box
          sx={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '8px',
            px: 3,
            py: 1.5,
            backgroundImage: `url(${panelSkin.headerFriezeImage})`,
            backgroundSize: 'auto 100%',
            backgroundRepeat: 'repeat-x',
            borderBottom: `3px solid ${panelSkin.palette.outerBorder}`,
            boxShadow: 'inset 0 -4px 10px rgba(0,0,0,0.18)',
          }}
        >
          <Box
            sx={{
              px: 4.5,
              py: 0.4,
              borderRadius: '8px',
              bgcolor: isMarble ? '#1E62A8' : '#7A4E27',
              border: `3px solid ${isMarble ? '#D4AF37' : '#3E220D'}`,
              boxShadow: '0 4px 10px rgba(0,0,0,0.34), inset 0 1px 0 rgba(255,255,255,0.3)',
            }}
          >
            <Text
              h3
              bold
              upperCase
              typo="handwritten"
              sx={{
                color: '#FFFDF5',
                fontSize: {
                  xs: 22,
                  sm: 26,
                },
                letterSpacing: '0.06em',
                textShadow: '0 2px 4px rgba(0,0,0,0.55)',
                lineHeight: 1.05,
              }}
            >
              {t('title')}
            </Text>
          </Box>
          <Box sx={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 1,
          }}>
            {isEventBrute ? (
              <Text
                bold
                sx={{
                  px: 1.5,
                  py: 0.25,
                  borderRadius: '999px',
                  bgcolor: '#8B1E1E',
                  color: '#FFFFFF',
                  border: '2px solid #4A0E0E',
                  fontSize: 12.5,
                }}
              >
                {fightsLeft > 1 ? t('fightsLeft', { value: getFightsLeft(brute) }) : t('fightLeft')}
              </Text>
            ) : (
              <Text
                bold
                sx={{
                  px: 1.75,
                  py: 0.25,
                  borderRadius: '999px',
                  bgcolor: panelSkin.palette.arenaBadgeBg,
                  color: panelSkin.palette.arenaBadgeColor,
                  border: `2px solid ${panelSkin.palette.arenaBadgeBorder}`,
                  fontSize: 12.5,
                  boxShadow: '0 2px 6px rgba(0,0,0,0.26)',
                }}
              >
                {t('pantheon.unlimitedArena')}
              </Text>
            )}
            {isCoolingDown && (
              <Text
                bold
                sx={{
                  px: 1.5,
                  py: 0.25,
                  borderRadius: '999px',
                  bgcolor: '#D85A1A',
                  color: '#FFFFFF',
                  border: '2px solid #5C2408',
                  fontSize: 12.5,
                }}
              >
                {t('pantheon.cooldownCountdown', { seconds: remainingSeconds })}
              </Text>
            )}
          </Box>
        </Box>

        {loading ? <Loader height={420} /> : (
          <>
            {brute.eventId && brute.level >= (currentEvent?.maxLevel ?? 999) && (
              <MuiAlert severity="info" sx={{ borderRadius: 0 }}>
                {t('noXP')}
              </MuiAlert>
            )}

            {/* STRICT 3-COLUMN CSS GRID: Zero overlap between stats, 6 rivals, and referee */}
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: 'minmax(0, 1fr)',
                  md: '330px minmax(0, 1fr)',
                  lg: '336px minmax(0, 1fr) 216px',
                },
                gap: '16px',
                p: '16px',
                alignItems: 'start',
                boxSizing: 'border-box',
              }}
            >
              {/* COLUMN 1: Player Brute + Aura + Stats + Architectural Pet Niche */}
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  minWidth: 0,
                  p: 1.25,
                  borderRadius: '10px',
                  bgcolor: isMarble ? 'rgba(255,255,255,0.75)' : 'rgba(246, 230, 194, 0.72)',
                  border: `2px solid ${panelSkin.palette.cardBorder}`,
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.6), 0 3px 8px rgba(0,0,0,0.12)',
                }}
              >
                <Box
                  sx={{
                    px: 1.25,
                    py: 0.65,
                    borderRadius: '7px',
                    bgcolor: isMarble ? '#FAF6EC' : '#EAD39C',
                    border: `2px solid ${panelSkin.palette.cardBorder}`,
                    textAlign: 'center',
                  }}
                >
                  <Text
                    h4
                    bold
                    sx={{
                      color: panelSkin.palette.panelText,
                      fontSize: 17,
                      lineHeight: 1.15,
                    }}
                  >
                    {`${brute.name} — ${t('level')} ${brute.level}`}
                  </Text>
                  <BruteLevelAndXP
                    brute={brute}
                    textProps={{
                      h3: false,
                      h5: true,
                      color: 'primary.text',
                      center: true,
                    }}
                    sx={{
                      mt: 0.35,
                      width: 140,
                      mx: 'auto',
                    }}
                  />
                </Box>

                <BruteBodyAndStats brute={brute} isMd={isMd} />

                {/* Architectural Pet Niche (transparent bear, zero cream box) */}
                <Box
                  sx={{
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'center',
                    minHeight: 196,
                    pt: 2,
                    pb: 1.25,
                    px: 2,
                    borderRadius: '10px',
                    bgcolor: isMarble ? '#EAE4D4' : '#DEC391',
                    border: `2.5px solid ${isMarble ? '#C9A23F' : '#8C6239'}`,
                    boxShadow: 'inset 0 12px 24px rgba(30, 16, 4, 0.22)',
                    overflow: 'hidden',
                  }}
                >
                  {/* Side Ionic pillars (Olympus) or stone arch framing (Classic Wood) */}
                  <Box
                    aria-hidden="true"
                    sx={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      left: 0,
                      width: 18,
                      bgcolor: isMarble ? '#F7F3E9' : '#B9925F',
                      borderRight: `2px solid ${isMarble ? '#C9A23F' : '#6E4B2A'}`,
                    }}
                  />
                  <Box
                    aria-hidden="true"
                    sx={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      right: 0,
                      width: 18,
                      bgcolor: isMarble ? '#F7F3E9' : '#B9925F',
                      borderLeft: `2px solid ${isMarble ? '#C9A23F' : '#6E4B2A'}`,
                    }}
                  />
                  <Box
                    component="img"
                    src="/images/arena/bear.webp"
                    alt=""
                    sx={{
                      position: 'relative',
                      zIndex: 1,
                      maxHeight: 174,
                      maxWidth: '100%',
                      objectFit: 'contain',
                      filter: 'drop-shadow(0 6px 8px rgba(0,0,0,0.28))',
                    }}
                  />
                </Box>

                <Box sx={{
                  display: 'flex',
                  justifyContent: 'center',
                }}>
                  <BrutePlaqueButton
                    variant="leather"
                    size="sm"
                    onClick={() => navigate(`/${brute.name}/cell`)}
                    sx={{ minWidth: 180 }}
                  >
                    {t('backToCell')}
                  </BrutePlaqueButton>
                </Box>
              </Box>

              {/* COLUMN 2: Clean 2x3 Opponents Grid + Search bar & GO! */}
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                  minWidth: 0,
                }}
              >
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: {
                      xs: 'minmax(0, 1fr)',
                      sm: 'repeat(2, minmax(0, 1fr))',
                    },
                    gap: '12px',
                    width: '100%',
                  }}
                >
                  {opponents.map((opponent) => {
                    const oppDivision = getPantheonRankedDivision(opponent.rankedRating ?? 1000);

                    return (
                      <Box
                        key={opponent.name}
                        sx={{
                          position: 'relative',
                          width: '100%',
                          boxSizing: 'border-box',
                          p: '4px',
                          borderRadius: '10px',
                          bgcolor: panelSkin.palette.cardBg,
                          border: `2.5px solid ${panelSkin.palette.cardBorder}`,
                          boxShadow: isMarble
                            ? 'inset 0 0 0 1px rgba(212,175,55,0.45), 0 3px 8px rgba(15,30,60,0.12)'
                            : 'inset 0 1px 0 rgba(255,255,255,0.5), 0 3px 8px rgba(43,24,14,0.18)',
                          transition: 'border-color 0.15s ease, transform 0.15s ease',
                          '&:hover': {
                            borderColor: panelSkin.palette.cardHoverBorder,
                            transform: 'translateY(-1px)',
                          },
                        }}
                      >
                        <BruteButton
                          brute={opponent}
                          onClick={goToVersus(opponent)}
                          displayDetails={user?.displayOpponentDetails}
                          shiftMargin
                          sx={{
                            width: '100%',
                            m: 0,
                          }}
                        />
                        <Box
                          component="img"
                          src={oppDivision.shieldImage}
                          alt={oppDivision.id}
                          sx={{
                            position: 'absolute',
                            top: 4,
                            right: 6,
                            zIndex: 3,
                            width: 30,
                            height: 30,
                            objectFit: 'contain',
                            pointerEvents: 'none',
                            filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.5))',
                          }}
                        />
                      </Box>
                    );
                  })}
                </Box>

                {/* Override grid wrapper cleanly via CSS Grid above */}
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexWrap: 'wrap',
                    gap: '10px',
                    p: 1.25,
                    borderRadius: '10px',
                    bgcolor: isMarble ? 'rgba(255,255,255,0.78)' : 'rgba(234, 211, 156, 0.85)',
                    border: `2px solid ${panelSkin.palette.cardBorder}`,
                  }}
                >
                  <StyledInput
                    onChange={changeSearch}
                    value={search}
                    sx={{
                      flex: '1 1 200px',
                      maxWidth: 280,
                    }}
                  />
                  <Button
                    onClick={searchOpponent}
                    sx={{
                      px: 3,
                      py: 0.9,
                      fontWeight: 900,
                      fontSize: 15,
                      borderRadius: '7px',
                      bgcolor: isMarble ? '#1E62A8' : '#8A5629',
                      color: '#FFFFFF',
                      border: `2px solid ${isMarble ? '#D4AF37' : '#3E220D'}`,
                      borderBottom: `4px solid ${isMarble ? '#0E355E' : '#2A1608'}`,
                      '&:hover': {
                        bgcolor: isMarble ? '#164B82' : '#6E421D',
                      },
                    }}
                  >
                    {t('search')}
                  </Button>
                </Box>
              </Box>

              {/* COLUMN 3: Rolled Welcome Parchment + Transparent Referee */}
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '14px',
                  minWidth: 0,
                }}
              >
                {/* Handcrafted rolled scroll card */}
                <Box sx={{ width: '100%' }}>
                  <Box
                    aria-hidden="true"
                    sx={{
                      height: 14,
                      borderRadius: '7px',
                      background: isMarble
                        ? 'linear-gradient(180deg, #E8CA64 0%, #B88D2A 100%)'
                        : 'linear-gradient(180deg, #D8B77C 0%, #966B36 100%)',
                      border: `2px solid ${isMarble ? '#8C6A1A' : '#4E3114'}`,
                      boxShadow: '0 2px 4px rgba(0,0,0,0.25)',
                    }}
                  />
                  <Box
                    sx={{
                      mx: 0.75,
                      px: 1.5,
                      py: 1.75,
                      bgcolor: isMarble ? '#FAF5E4' : '#F2E0B5',
                      borderLeft: `2px solid ${isMarble ? '#C9A23F' : '#8C6239'}`,
                      borderRight: `2px solid ${isMarble ? '#C9A23F' : '#8C6239'}`,
                      boxShadow: 'inset 0 6px 10px rgba(43, 24, 14, 0.12)',
                      textAlign: 'center',
                    }}
                  >
                    <Text
                      bold
                      sx={{
                        color: panelSkin.palette.panelText,
                        fontSize: 13,
                        lineHeight: 1.45,
                      }}
                    >
                      {t('selectedOpponents')}
                    </Text>
                  </Box>
                  <Box
                    aria-hidden="true"
                    sx={{
                      height: 14,
                      borderRadius: '7px',
                      background: isMarble
                        ? 'linear-gradient(180deg, #B88D2A 0%, #E8CA64 100%)'
                        : 'linear-gradient(180deg, #966B36 0%, #D8B77C 100%)',
                      border: `2px solid ${isMarble ? '#8C6A1A' : '#4E3114'}`,
                      boxShadow: '0 3px 6px rgba(0,0,0,0.25)',
                    }}
                  />
                </Box>

                {/* Transparent Referee floating cleanly over any skin */}
                <Box
                  component="img"
                  src="/images/arena/referee.webp"
                  alt=""
                  sx={{
                    width: '100%',
                    maxWidth: 196,
                    objectFit: 'contain',
                    filter: 'drop-shadow(0 8px 10px rgba(0,0,0,0.26))',
                  }}
                />
              </Box>
            </Box>
          </>
        )}
      </Paper>
    </Page>
  );
};
