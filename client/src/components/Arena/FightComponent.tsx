import {
  alpha,
  Box, Button, CircularProgress, IconButton, Slider, Stack, Tooltip, useMediaQuery, useTheme,
} from '@mui/material';
import {
  Fighter,
  FightGetResponse,
  FightStep,
  getNextFightSpeed,
  PantheonFightSpeed,
  StepType,
} from '@labrute/core';
import {
  FastForward, FastRewind, Favorite, FavoriteBorder, Home,
  MusicNote, MusicOff, Pause, PlayArrow, Replay, Rtt, SportsKabaddi, VolumeOff, VolumeUp,
} from '@mui/icons-material';
import { sound } from '@pixi/sound';
import {
  Application, Assets, Spritesheet,
} from 'pixi.js';
import React, {
  useCallback, useEffect, useMemo, useRef, useState,
} from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import {
  LS_KEY_FIGHT_BACKGROUND_MUSIC,
  LS_KEY_FIGHT_SFX,
  LS_KEY_FIGHT_SPEED,
} from '../../utils/constants';
import { useAlert } from '../../hooks/useAlert';
import { useAuth } from '../../hooks/useAuth';
import { useRenderer } from '../../hooks/useRenderer';
import { translateFightStep } from '../../utils/translateFightStep';
import { BruteTooltip } from '../Brute/BruteTooltip';
import { SkillTooltip } from '../Brute/SkillTooltip';
import { WeaponTooltip } from '../Brute/WeaponTooltip';
import { Link } from '../Link';
import { Text } from '../Text';
import { sfx } from './sfx';
import { useServer } from '../../hooks/useServer';
import { catchError } from '../../utils/catchError';
import { BruteName } from '../Brute/BruteName';
import { setupFight } from '../../utils/fight/setupFight';
import { Spritesheets } from '../../utils/fight/utils/spritesheet';
import { setFightDisposing } from '../../utils/fight/utils/lifecycle';
import { FightTooltipTarget, ToggleFightTooltip } from '../../utils/fight/utils/fightTooltip';
import { FightClock } from '../../utils/fight/utils/FightClock';
import {
  formatFightSpeedLabel,
  normalizeFightSpeed,
  parseStoredFightSpeed,
} from '../../pantheon/fightSpeed';
import { resetCritScreenShake } from '../../pantheon/critShake';
import { PANTHEON_COLORS, PANTHEON_UI } from '../../pantheon/pantheonUiTheme';
import { useFightCooldown } from '../../pantheon/useFightCooldown';

const sounds = [
  'arrive',
  'loose',
  'block1',
  'block2',
  'block3',
  'block4',
  'axe1',
  'spy',
  'axe2',
  'shuriken',
  'baton1',
  'baton2',
  'baton3',
  'broadsword1',
  'broadsword2',
  'scimitar1',
  'scimitar2',
  'fan1',
  'fan2',
  'fryingPan1',
  'fryingPan2',
  'hatchet1',
  'hatchet2',
  'keyboard1',
  'keyboard2',
  'knife1',
  'knife2',
  'leek',
  'mammothBone',
  'noodleBowl1',
  'noodleBowl2',
  'racquet',
  'panther',
  'haste',
  'chaining',
  'win',
  'equip',
  'evade',
  'poison',
  'blunt1',
  'blunt2',
  'blunt3',
  'blunt4',
  'blunt5',
  'blunt6',
  'blunt7',
  'blunt8',
  'fist1',
  'fist2',
  'fist3',
  'lance1',
  'lance2',
  'piopio',
  'sharp1',
  'sharp2',
  'sharp3',
  'sharp4',
  'sharp5',
  'sharp6',
  'sharp7',
  'sharp8',
  'sword',
  'trombone1',
  'trombone2',
  'whip',
  'bear',
  'dog',
  'bomb',
  'cryOfTheDamned',
  'fierceBrute',
  'flashFlood',
  'hammer',
  'hypnosis',
  'net',
  'saboteur',
  'tamer1',
  'tamer2',
  'thief',
  'tragicPotion',
  'vampirism',
];

const SHOW_FIGHT_PERFORMANCE_STATS = localStorage.getItem('showFightPerformanceStats') === 'true';

const loadFightSpritesheet = async (path: string, cachePrefix: string): Promise<Spritesheet> => {
  const spritesheet = await Assets.load({
    src: path,
    data: { cachePrefix },
  }) as Spritesheet;

  return spritesheet;
};

export type FightComponentProps = {
  fight: FightGetResponse | null;
  ephemeral?: boolean;
}

export const FightComponent = ({
  fight,
  ephemeral = false,
}: FightComponentProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const theme = useTheme();
  const smallScreen = useMediaQuery('(max-width: 935px)');
  const { t } = useTranslation();
  const { user, updateData } = useAuth();
  const Alert = useAlert();
  const renderer = useRenderer();
  const Server = useServer();
  const navigate = useNavigate();
  const { bruteName } = useParams();

  const fightSteps = useMemo(() => (fight
    ? JSON.parse(fight.steps) as FightStep[]
    : undefined), [fight]);

  // Fight status
  const appRef = useRef<Application | null>(null);
  const [playing, setPlaying] = useState(true);
  const [ready, setReady] = useState(false);
  const [playbackFailed, setPlaybackFailed] = useState(false);
  const [ended, setEnded] = useState(false);
  const [firstWatch, setFirstWatch] = useState(true);
  const displayScrubber = !firstWatch || !!user?.alwaysDisplayScrubber;
  const [progress, setProgress] = useState(0);
  const [scrubPosition, setScrubPosition] = useState<number | null>(null);

  const [playbackRequest, setPlaybackRequest] = useState<{
    fightId: string; step: number;
  } | null>(null);

  // Fight speed (Pantheon x1 / x2 / x3)
  const initialSpeed = parseStoredFightSpeed(localStorage.getItem(LS_KEY_FIGHT_SPEED));
  const speedRef = useRef<PantheonFightSpeed>(initialSpeed);
  const [speed, setSpeed] = useState<PantheonFightSpeed>(initialSpeed);

  // Fight sound (SFX persisted independently from background music)
  const initialSfxOn = localStorage.getItem(LS_KEY_FIGHT_SFX) !== 'false';
  const soundRef = useRef(initialSfxOn);
  const [soundOn, setSoundOn] = useState(initialSfxOn);
  const backgroundMusicRef = useRef(localStorage.getItem(LS_KEY_FIGHT_BACKGROUND_MUSIC) !== 'false');
  const [backgroundMusicOn, setBackgroundMusicOn] = useState(backgroundMusicRef.current);

  // Logs display
  const [displayLogs, setDisplayLogs] = useState(false);

  // Fight tooltip
  const [tooltipTarget, setTooltipTarget] = useState<FightTooltipTarget | null>(null);

  // Favorite
  const [isFavorite, setFavorite] = useState(false);

  useEffect(() => {
    if (!user || !fight) {
      return;
    }

    setFavorite(fight.favoritedBy.some((f) => f.id === user.id));
  }, [fight, user]);

  const toggleFavorite = useCallback(async () => {
    if (!user || !fight) {
      return;
    }

    try {
      await Server.Fight.toggleFavorite(fight.id);

      setFavorite((prev) => {
        const newFav = !prev;

        Alert.open('success', t(`fight.${newFav ? 'favoriteAdded' : 'favoriteRemoved'}`));

        return newFav;
      });
    } catch (error) {
      catchError(Alert, error);
    }
  }, [Alert, fight, Server.Fight, t, user]);

  // Tooltip
  const toggleTooltip = useCallback<ToggleFightTooltip>((target, open) => {
    setTooltipTarget((previous) => {
      if (open) {
        return target;
      }

      if (!target || previous === target) {
        return null;
      }

      return previous;
    });
  }, []);

  const fighters = useMemo(() => (fight
    ? JSON.parse(fight.fighters) as Fighter[]
    : undefined), [fight]);

  const brute1 = useMemo(() => fight && fighters && fighters
    .find((fighter) => !fighter.master
      && fighter.id === fight.brute1Id), [fight, fighters]);

  const brute2 = useMemo(() => fight && fighters && fighters
    .find((fighter) => !fighter.master
      && fighter.id === fight.brute2Id), [fight, fighters]);

  const ownedBrute = useMemo(() => {
    if (!user || ephemeral) {
      return null;
    }

    if (bruteName) {
      const fromParam = user.brutes.find(
        (b) => b.name.toLowerCase() === bruteName.toLowerCase(),
      );

      if (fromParam) {
        return fromParam;
      }
    }

    return user.brutes.find((b) => b.id === brute1?.id || b.id === brute2?.id) ?? null;
  }, [brute1?.id, brute2?.id, bruteName, ephemeral, user]);

  const cooldownRefDate = useMemo(() => {
    if (!ownedBrute) {
      return null;
    }

    if (ownedBrute.lastFightAt) {
      return ownedBrute.lastFightAt;
    }

    return fight?.date ?? null;
  }, [fight?.date, ownedBrute]);

  const {
    isCoolingDown,
    remainingSeconds,
  } = useFightCooldown(cooldownRefDate);

  // Update settings on user change
  useEffect(() => {
    if (!user) {
      return;
    }

    const nextSpeed = normalizeFightSpeed(user.fightSpeed);

    setSpeed(nextSpeed);
    speedRef.current = nextSpeed;

    setBackgroundMusicOn(user.backgroundMusic);
    backgroundMusicRef.current = user.backgroundMusic;
  }, [user]);

  // Live-sync audio/speed changes made from the Settings drawer while a fight is mounted
  useEffect(() => {
    const handleAudioSettings = () => {
      const nextSfx = localStorage.getItem(LS_KEY_FIGHT_SFX) !== 'false';
      const nextMusic = localStorage.getItem(LS_KEY_FIGHT_BACKGROUND_MUSIC) !== 'false';
      const nextSpeed = parseStoredFightSpeed(localStorage.getItem(LS_KEY_FIGHT_SPEED));

      soundRef.current = nextSfx;
      setSoundOn(nextSfx);
      sound.volume('sfx', nextSfx ? 1 : 0);

      backgroundMusicRef.current = nextMusic;
      setBackgroundMusicOn(nextMusic);
      sound.volume('background', nextMusic ? 1 : 0);

      speedRef.current = nextSpeed;
      setSpeed(nextSpeed);
    };

    window.addEventListener('pantheon-audio-settings', handleAudioSettings);

    return () => {
      window.removeEventListener('pantheon-audio-settings', handleAudioSettings);
    };
  }, []);

  // Renderer setup
  useEffect(() => {
    const app = new Application();
    let disposed = false;
    let initialized = false;
    let appDestroyed = false;
    let mountedCanvas: HTMLCanvasElement | null = null;
    let clock: FightClock | null = null;

    const targetStep = playbackRequest && playbackRequest.fightId === fight?.id
      ? playbackRequest.step : 0;

    setReady(false);
    setPlaybackFailed(false);
    setEnded(false);
    setPlaying(true);
    setProgress(targetStep);
    setScrubPosition(null);
    setTooltipTarget(null);

    const destroyApp = () => {
      if (appDestroyed || !initialized) {
        return;
      }

      appDestroyed = true;

      clock?.destroy();
      resetCritScreenShake(app);

      if (initialized) {
        app.stage?.removeAllListeners();
        app.ticker?.stop();

        try {
          app.destroy(
            { removeView: false },
            {
              children: true,
              texture: false,
              textureSource: false,
              context: true,
            },
          );
        } catch (error) {
          console.error('Error destroying fight app', error);
        }
      }

      if (appRef.current === app) {
        appRef.current = null;
      }

      if (mountedCanvas && ref.current?.contains(mountedCanvas)) {
        ref.current.removeChild(mountedCanvas);
      }

      mountedCanvas = null;
    };

    const setup = async () => {
      if (!ref.current || !fight || disposed) {
        return undefined;
      }

      setFightDisposing(false);

      await app.init({
        backgroundColor: theme.palette.game.fight.canvas,
        width: 500,
        height: 300,
        resolution: window.devicePixelRatio,
      });
      initialized = true;

      if (disposed) {
        destroyApp();

        return undefined;
      }

      appRef.current = app;
      clock = new FightClock(app);
      mountedCanvas = app.canvas;
      ref.current.appendChild(mountedCanvas);

      app.ticker.speed = 0.5;

      const spritesheets: Spritesheets = {
        thrownWeapons: await loadFightSpritesheet('/images/game/thrown-weapons.json', 'fight/thrownWeapons/'),
        misc: await loadFightSpritesheet('/images/game/misc.json', 'fight/misc/'),
        skills: await loadFightSpritesheet('/images/game/skills.json', 'fight/skills/'),
      };

      if (!spritesheets.thrownWeapons || !spritesheets.misc || !spritesheets.skills) {
        console.warn(spritesheets);
        throw new Error('Spritesheets not found');
      }

      if (disposed) {
        destroyApp();

        return undefined;
      }

      // Register shared sounds once; reuse across remount/HMR.
      if (!sound.exists('background')) {
        sound.add('background', '/sfx/background.mp3');
      }

      // build sounds from sprites
      const spritesNew: { [key: string]: { start: number; end: number; loop: boolean } } = {};

      sounds.forEach((soundName) => {
        spritesNew[soundName] = {
          start: sfx.spritemap[soundName]?.start ?? 0,
          end: sfx.spritemap[soundName]?.end ?? 0,
          loop: sfx.spritemap[soundName]?.loop ?? false,
        };
      });

      if (!sound.exists('sfx')) {
        sound.add('sfx', {
          url: sfx.resources[0],
          sprites: spritesNew,
          preload: true,
        });
      }

      // Keep master volume muted only while seeking; SFX and music have independent volumes.
      sound.volumeAll = targetStep > 0 ? 0 : 1;
      sound.volume('sfx', soundRef.current ? 1 : 0);
      sound.volume('background', backgroundMusicRef.current ? 1 : 0);

      if (disposed) {
        destroyApp();

        return undefined;
      }

      await setupFight(
        theme,
        fight,
        app,
        speedRef,
        t,
        toggleTooltip,
        renderer,
        spritesheets,
        SHOW_FIGHT_PERFORMANCE_STATS,
        () => disposed,
        {
          startStep: targetStep,
          onReady: () => {
            if (disposed) {
              return;
            }

            sound.volumeAll = 1;
            sound.volume('sfx', soundRef.current ? 1 : 0);
            sound.volume('background', backgroundMusicRef.current ? 1 : 0);
            setReady(true);
          },
          onStep: (index) => {
            if (disposed) {
              return;
            }

            setProgress(index);
          },
          onComplete: () => {
            if (disposed) {
              return;
            }

            resetCritScreenShake(app);
            setEnded(true);
            setFirstWatch(false);
            setPlaying(false);
          },
        },
      );

      return undefined;
    };

    setup().catch((error) => {
      if (!disposed) {
        console.error('Error setting up fight:', error);
        catchError(Alert, error);
        setPlaybackFailed(true);
        setEnded(true);
        setPlaying(false);
      }
    });

    return () => {
      disposed = true;
      setFightDisposing(true);
      destroyApp();

      // Stop all sounds
      sound.stopAll();
    };
  }, [Alert, fight, playbackRequest, toggleTooltip, t, theme, renderer]);

  const seek = useCallback((step: number) => {
    if (!fight) {
      return;
    }

    resetCritScreenShake(appRef.current);
    setPlaybackRequest({
      fightId: fight.id,
      step,
    });
  }, [fight]);

  // Play/pause
  const toggleAnimation = useCallback(() => {
    if (ended) {
      seek(0);

      return;
    }

    setPlaying((prev) => {
      if (prev) {
        resetCritScreenShake(appRef.current);
        appRef.current?.ticker.stop();
      } else {
        appRef.current?.ticker.start();
      }

      return !prev;
    });
  }, [ended, seek]);

  // Speed (cycles x1 -> x2 -> x3 -> x1)
  const toggleSpeed = useCallback(async () => {
    const newSpeed = getNextFightSpeed(speedRef.current);

    speedRef.current = newSpeed;
    setSpeed(newSpeed);
    localStorage.setItem(LS_KEY_FIGHT_SPEED, newSpeed.toString());

    // Update user settings
    if (!user) {
      return;
    }

    try {
      await Server.User.changeFightSpeed(newSpeed);
      updateData({
        ...user,
        fightSpeed: newSpeed,
      });
    } catch (error) {
      catchError(Alert, error);
    }
  }, [Alert, Server.User, updateData, user]);

  // Sound (SFX toggle)
  const toggleSound = useCallback(() => {
    const newSound = !soundRef.current;

    soundRef.current = newSound;
    setSoundOn(newSound);
    sound.volume('sfx', newSound ? 1 : 0);
    localStorage.setItem(LS_KEY_FIGHT_SFX, newSound.toString());
    window.dispatchEvent(new Event('pantheon-audio-settings'));
  }, []);

  const toggleBackgroundMusic = useCallback(async () => {
    const newBackgroundMusic = !backgroundMusicRef.current;

    backgroundMusicRef.current = newBackgroundMusic;
    setBackgroundMusicOn(newBackgroundMusic);
    sound.volume('background', newBackgroundMusic ? 1 : 0);
    localStorage.setItem(LS_KEY_FIGHT_BACKGROUND_MUSIC, newBackgroundMusic.toString());
    window.dispatchEvent(new Event('pantheon-audio-settings'));

    // Update user settings
    if (!user) {
      return;
    }

    try {
      await Server.User.toggleBackgroundMusic(newBackgroundMusic);
      updateData({
        ...user,
        backgroundMusic: newBackgroundMusic,
      });
    } catch (error) {
      catchError(Alert, error);
    }
  }, [Alert, Server.User, updateData, user]);

  // Logs
  const toggleLogs = useCallback(() => {
    setDisplayLogs((prev) => !prev);
  }, []);

  // Scrubber methods
  const getScrubberAriaLabel = useCallback((value: number) => `${Math.round(value / (fightSteps?.length || 1) * 100)}%`, [fightSteps?.length]);

  const onScrubberChange = useCallback((_event: Event, value: number | number[]) => {
    if (typeof value === 'number') {
      setScrubPosition(value);
    }
  }, []);

  const onScrubberCommit = useCallback((
    _event: Event | React.SyntheticEvent<Element, Event>,
    value: number | number[],
  ) => {
    if (typeof value === 'number') {
      setScrubPosition(null);
      seek(value);
    }
  }, [seek]);

  let playbackLabel: string;
  let playbackIcon: React.ReactNode;

  if (ended) {
    playbackLabel = t('fight.replay');
    playbackIcon = <Replay />;
  } else if (playing) {
    playbackLabel = t('fight.pause');
    playbackIcon = <Pause />;
  } else {
    playbackLabel = t('fight.play');
    playbackIcon = <PlayArrow />;
  }

  return (fight) ? (
    <>
      {/* Hidden typographies */}
      <Text typo="Blocky" sx={{ display: 'none' }}> </Text>
      {/* Fight */}
      <BruteTooltip
        tooltipSx={{
          borderRadius: 0,
          maxWidth: 200,
          px: 1,
          py: 0.5,
        }}
        open={tooltipTarget?.type === 'brute'}
        fighter={tooltipTarget?.type === 'brute' ? tooltipTarget.fighter : null}
        displaySkills
      >
        <SkillTooltip
          open={tooltipTarget?.type === 'skill'}
          skill={tooltipTarget?.type === 'skill' ? tooltipTarget.skill : null}
          tier={tooltipTarget?.type === 'skill' ? tooltipTarget.tier : undefined}
        >
          <WeaponTooltip
            open={tooltipTarget?.type === 'weapon'}
            weapon={tooltipTarget?.type === 'weapon' ? tooltipTarget.weapon : null}
            tier={tooltipTarget?.type === 'weapon' ? tooltipTarget.tier : undefined}
          >
            <Box
              ref={ref}
              sx={{
                ml: smallScreen ? 0 : 5,
                alignSelf: 'center',
                position: 'relative',
                fontSize: 0,
                maxWidth: 500,
                mx: smallScreen ? 'auto' : undefined,
                '& canvas': {
                  maxWidth: '100%',
                  visibility: ready ? 'visible' : 'hidden',
                },
              }}
            >
              {!ready && !playbackFailed && (
                <CircularProgress
                  size={24}
                  sx={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    ml: '-12px',
                    mt: '-12px',
                  }}
                />
              )}
              {/* LOGS */}
              {displayLogs && (
                <Box sx={{
                  height: 1,
                  width: 1,
                  overflowY: 'auto',
                  position: 'absolute',
                  top: 0,
                  bgcolor: alpha(theme.palette.game.fight.controlOverlay, 0.5),
                  zIndex: 500,
                  pl: 1,
                  textAlign: 'left',
                }}
                >
                  {fightSteps
                    ?.filter((step) => ![StepType.Move, StepType.MoveBack].includes(step.a))
                    .map((step, i) => (

                      <Text key={i}>{translateFightStep(fighters || [], step, t)}</Text>
                    ))}
                </Box>
              )}
              <Stack
                direction="row"
                sx={{
                  position: 'absolute',
                  bottom: displayScrubber ? 12 : 0,
                  left: 0,
                  zIndex: 501,
                  bgcolor: alpha(theme.palette.game.fight.controlOverlay, 0.3),
                  borderRadius: 4,
                  m: 0.5,
                }}
              >
                {/* Play/Pause */}
                <Tooltip title={playbackLabel}>
                  <span>
                    <IconButton
                      onClick={toggleAnimation}
                      size="small"
                      disabled={!ready && !playbackFailed}
                      aria-label={playbackLabel}
                    >
                      {playbackIcon}
                    </IconButton>
                  </span>
                </Tooltip>
                {/* Speed x1 / x2 / x3 */}
                <Tooltip title={formatFightSpeedLabel(getNextFightSpeed(speed))}>
                  <IconButton onClick={toggleSpeed} size="small">
                    <Box
                      component="span"
                      sx={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 0.25,
                      }}
                    >
                      {speed === 3 ? <FastRewind /> : <FastForward />}
                      <Text component="span" sx={{
                        fontSize: 11,
                        fontWeight: 'bold',
                      }}>
                        {formatFightSpeedLabel(speed)}
                      </Text>
                    </Box>
                  </IconButton>
                </Tooltip>
                {/* SOUND */}
                <Tooltip title={soundOn ? t('disableSound') : t('enableSound')}>
                  <IconButton onClick={toggleSound} size="small">
                    {soundOn ? <VolumeOff /> : <VolumeUp />}
                  </IconButton>
                </Tooltip>
                {/* BACKGROUND MUSIC */}
                <Tooltip title={backgroundMusicOn ? t('disableBackgroundMusic') : t('enableBackgroundMusic')}>
                  <IconButton onClick={toggleBackgroundMusic} size="small">
                    {backgroundMusicOn ? <MusicOff /> : <MusicNote />}
                  </IconButton>
                </Tooltip>
                {/* Favorite */}
                {user && !ephemeral && (
                  <Tooltip title={isFavorite ? t('fight.unfavorite') : t('fight.favorite')}>
                    <IconButton onClick={toggleFavorite} size="small">
                      {isFavorite ? <FavoriteBorder /> : <Favorite />}
                    </IconButton>
                  </Tooltip>
                )}
              </Stack>
              {/* LOGS TOGGLE */}
              <Stack
                direction="row"
                sx={{
                  position: 'absolute',
                  bottom: displayScrubber ? 12 : 0,
                  right: 0,
                  zIndex: 501,
                  bgcolor: alpha(theme.palette.game.fight.controlOverlay, 0.3),
                  borderRadius: 4,
                  m: 0.5,
                }}
              >
                <Tooltip title={t('fight.toggleLogs')}>
                  <IconButton
                    onClick={toggleLogs}
                    size="small"
                  >
                    <Rtt />
                  </IconButton>
                </Tooltip>
              </Stack>
              {displayScrubber && (
                <Slider
                  aria-label={t('fight.seek')}
                  getAriaValueText={getScrubberAriaLabel}
                  min={0}
                  max={fightSteps?.length ?? 1}
                  step={1}
                  value={scrubPosition ?? progress}
                  disabled={!ready || !fightSteps?.length}
                  onChange={onScrubberChange}
                  onChangeCommitted={onScrubberCommit}
                  size="small"
                  sx={{
                    position: 'absolute',
                    bottom: 0,
                    left: 10,
                    width: 'calc(100% - 20px)',
                    height: 3,
                    // Keep the rail aligned when MUI increases padding for touch screens.
                    '&&': { py: '6px' },
                    zIndex: 502,
                    '& .MuiSlider-thumb': {
                      width: 8,
                      height: 8,
                      '&::after': {
                        width: 28,
                        height: 28,
                      },
                    },
                    '& .MuiSlider-rail': { opacity: 0.5 },
                  }}
                />
              )}
            </Box>
          </WeaponTooltip>
        </SkillTooltip>
      </BruteTooltip>
      {!ephemeral && brute1 && (
        <Box sx={{
          ml: smallScreen ? 0 : 5,
          bgcolor: 'background.paper',
          border: 1,
          display: 'flex',
          justifyContent: 'space-between',
          px: 1,
        }}
        >
          <Link
            to={`/${brute1.name}/cell`}
          >
            <Text component="span" bold color="secondary">
              <Trans
                i18nKey="bruteCell"
                components={{
                  name: <BruteName brute={brute1} />,
                }}
              />
            </Text>
          </Link>
          {brute2 && (
            <Link
              to={`/${brute2.name}/cell`}
            >
              <Text component="span" bold color="secondary">
                <Trans
                  i18nKey="bruteCell"
                  components={{
                    name: <BruteName brute={brute2} />,
                  }}
                />
              </Text>
            </Link>
          )}
        </Box>
      )}
      {!ephemeral && ownedBrute && (
        <Box sx={{
          ml: smallScreen ? 0 : 5,
          mt: 1,
          p: 1,
          maxWidth: 500,
          mx: smallScreen ? 'auto' : undefined,
          bgcolor: PANTHEON_COLORS.parchment,
          border: `2px solid ${PANTHEON_COLORS.wood}`,
          borderRadius: 1.5,
          boxShadow: ended
            ? '0 4px 14px rgba(30, 15, 5, 0.35)'
            : '0 2px 6px rgba(30, 15, 5, 0.2)',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 1,
        }}
        >
          <Button
            size="small"
            startIcon={<SportsKabaddi />}
            disabled={isCoolingDown}
            onClick={() => navigate(`/${ownedBrute.name}/arena`)}
            sx={PANTHEON_UI.primaryGreenBtn}
          >
            {isCoolingDown
              ? t('pantheon.postFight.arenaCooldown', { seconds: remainingSeconds })
              : t('pantheon.postFight.backToArena')}
          </Button>
          <Button
            size="small"
            startIcon={<Home />}
            onClick={() => navigate(`/${ownedBrute.name}/cell`)}
            sx={PANTHEON_UI.secondaryBtn}
          >
            {t('pantheon.postFight.goToMyCell')}
          </Button>
        </Box>
      )}
    </>
  ) : null;
};
