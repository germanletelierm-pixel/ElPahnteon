import {
  getFightsLeft,
  getGoldNeededForNewBrute,
  PANTHEON_FIGHT_SPEEDS,
  PantheonCellThemeId,
  PantheonFightSpeed,
  UserUpdateSettingsRequest,
} from '@labrute/core';
import {
  Add, AdminPanelSettings, Diamond, Event, Fullscreen, FullscreenExit, Home,
  Info, Language, Logout, Menu, MilitaryTech,
  MoreHoriz, MusicNote, NewReleases, Palette, Person, PersonSearch, Policy, RssFeed,
  Settings, Speed, SportsKabaddi, Tune, VolumeUp,
} from '@mui/icons-material';
import {
  Badge, Box, Button, ButtonGroup, Chip, Drawer, GlobalStyles,
  IconButton, List, ListItem, ListItemIcon,
  ListItemText, ListSubheader, MenuItem, Alert as MuiAlert,
  Select, SelectChangeEvent, Stack, Switch, ThemeProvider, Tooltip,
  useMediaQuery, useTheme,
} from '@mui/material';
import React, {
  useCallback, useEffect, useMemo, useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import {
  Outlet, Link as RouterLink, useLocation, useNavigate,
} from 'react-router';
import { ActionButton } from '../components/ActionButton';
import { BruteRender } from '../components/Brute/Body/BruteRender';
import { BruteSearch } from '../components/BruteSearch';
import { Link } from '../components/Link';
import { Text } from '../components/Text';
import { useAlert } from '../hooks/useAlert';
import { useAuth } from '../hooks/useAuth';
import { useBrute } from '../hooks/useBrute';
import { dark } from '../theme/dark';
import { getGameColorStyles } from '../theme/gameColors';
import { apiOrigin } from '../utils/Fetch';
import { useFingerprint } from '../hooks/useFingerprint';
import { useServer } from '../hooks/useServer';
import { catchError } from '../utils/catchError';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { useLanguage } from '../hooks/useLanguage';
import { Lang } from '@labrute/prisma';
import {
  LS_KEY_FIGHT_BACKGROUND_MUSIC,
  LS_KEY_FIGHT_SFX,
  LS_KEY_FIGHT_SPEED,
} from '../utils/constants';
import {
  formatFightSpeedLabel,
  normalizeFightSpeed,
  parseStoredFightSpeed,
} from '../pantheon/fightSpeed';
import { AuthDialog } from '../pantheon/AuthDialog';
import { CellBackdropLayer } from '../pantheon/CellBackdropLayer';
import { CellThemeDialog } from '../pantheon/CellThemeDialog';

const LANGUAGE_LABELS: Record<Lang, string> = {
  [Lang.es]: 'Español',
  [Lang.en]: 'English',
  [Lang.fr]: 'Français',
  [Lang.de]: 'Deutsch',
  [Lang.pt]: 'Português',
  [Lang.ru]: 'Русский',
};

const ThemeSettingsLink = ({ onClick }: { onClick: () => void }) => {
  const { t } = useTranslation();

  return (
    <ActionButton
      to="/settings/theme"
      onClick={onClick}
      Icon={Palette}
      title={t('gameTheme:title')}
    />
  );
};

export const Main = () => {
  const theme = useTheme();

  const gameColorStyles = useMemo(
    () => getGameColorStyles(theme.palette.game),
    [theme.palette.game],
  );

  const { pathname } = useLocation();

  const {
    authing, user, signout, updateData, currentEvent, openAuthDialog,
  } = useAuth();

  const Alert = useAlert();
  const { t, i18n } = useTranslation();
  const { language, setLanguage } = useLanguage();
  const navigate = useNavigate();
  const { brute } = useBrute();
  const smallScreen = useMediaQuery('(max-width: 935px)');

  // Load fingerprint data as early as possible
  useFingerprint();
  const Server = useServer();

  const [open, setOpen] = useState(false);
  const [themeDialogOpen, setThemeDialogOpen] = useState(false);
  const [previewThemeId, setPreviewThemeId] = useState<PantheonCellThemeId | null>(null);
  const [sfxEnabled, setSfxEnabled] = useState(() => localStorage.getItem(LS_KEY_FIGHT_SFX) !== 'false');
  const [isFullscreen, setIsFullscreen] = useState(() => Boolean(document.fullscreenElement));

  const isCellRoute = /^\/[^/]+\/cell\/?$/.test(pathname);
  const isArenaRoute = /^\/[^/]+\/arena\/?$/.test(pathname);
  const isPantheonStageRoute = isCellRoute || isArenaRoute;

  const activeBackdropTheme = previewThemeId
    ?? brute?.user?.activeCellTheme
    ?? user?.activeCellTheme
    ?? 'classic_colosseum';

  const activePanelSkinId = brute?.user?.activePanelSkin
    ?? user?.activePanelSkin
    ?? 'classic_wood';

  useEffect(() => {
    const onOpenThemes = () => {
      setThemeDialogOpen(true);
    };

    window.addEventListener('pantheon-open-themes', onOpenThemes);

    return () => {
      window.removeEventListener('pantheon-open-themes', onOpenThemes);
    };
  }, []);

  const [settings, setSettings] = useState<UserUpdateSettingsRequest>(() => ({
    fightSpeed: parseStoredFightSpeed(localStorage.getItem(LS_KEY_FIGHT_SPEED)),
    backgroundMusic: localStorage.getItem(LS_KEY_FIGHT_BACKGROUND_MUSIC) !== 'false',
    displayVersusPage: true,
    alwaysDisplayScrubber: false,
    displayOpponentDetails: false,
  }));

  const favoriteCount = user?.brutes.filter((b) => b.favorite).length || 0;

  // Keep fullscreen toggle synced with ESC / browser controls
  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener('fullscreenchange', onFullscreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, []);

  // Sync audio switches when toggled inside FightComponent
  useEffect(() => {
    const onAudioSettings = () => {
      setSfxEnabled(localStorage.getItem(LS_KEY_FIGHT_SFX) !== 'false');
      setSettings((prev) => ({
        ...prev,
        fightSpeed: parseStoredFightSpeed(localStorage.getItem(LS_KEY_FIGHT_SPEED)),
        backgroundMusic: localStorage.getItem(LS_KEY_FIGHT_BACKGROUND_MUSIC) !== 'false',
      }));
    };

    window.addEventListener('pantheon-audio-settings', onAudioSettings);

    return () => {
      window.removeEventListener('pantheon-audio-settings', onAudioSettings);
    };
  }, []);

  // Sync settings with user
  useEffect(() => {
    if (!user) {
      return;
    }

    setSettings({
      fightSpeed: user.fightSpeed,
      backgroundMusic: user.backgroundMusic,
      displayVersusPage: user.displayVersusPage,
      alwaysDisplayScrubber: user.alwaysDisplayScrubber,
      displayOpponentDetails: user.displayOpponentDetails,
    });
  }, [user]);

  const toggleDrawer = (newOpen: boolean) => () => {
    setOpen(newOpen);
  };

  // Login
  const openLogin = useCallback(() => {
    openAuthDialog('login');
  }, [openAuthDialog]);

  // Logout
  const logout = useCallback(async () => {
    try {
      await signout();
      Alert.open('success', t('logoutSuccess'));
      toggleDrawer(false)();
    } catch (error) {
      catchError(Alert, error);
    }
  }, [Alert, signout, t]);

  // Redirect to page
  const goTo = (path: string) => () => {
    let processedPath = path;

    if (path.includes('{bruteName}')) {
      if (!brute && !user?.brutes[0]) {
        return;
      }

      processedPath = path.replace('{bruteName}', brute?.name ?? user?.brutes[0]?.name ?? '');
    }

    navigate(processedPath);
  };

  // Select fight speed (x1 / x2 / x3)
  const selectFightSpeed = (speed: PantheonFightSpeed) => async () => {
    const newSettings: UserUpdateSettingsRequest = {
      ...settings,
      fightSpeed: speed,
    };

    setSettings(newSettings);
    localStorage.setItem(LS_KEY_FIGHT_SPEED, String(speed));
    window.dispatchEvent(new window.Event('pantheon-audio-settings'));

    if (!user) {
      return;
    }

    try {
      await Server.User.updateSettings(newSettings);
      updateData((d) => (d ? {
        ...d,
        fightSpeed: speed,
      } : null));
    } catch (error) {
      catchError(Alert, error);
    }
  };

  // Unified language switch updating state, i18next, localStorage, and DB when authenticated
  const selectLanguage = useCallback(async (nextLang: Lang) => {
    setLanguage(nextLang);
    await i18n.changeLanguage(nextLang);

    if (user && user.lang !== nextLang) {
      try {
        await Server.User.changeLanguage(nextLang);
        updateData((d) => (d ? {
          ...d,
          lang: nextLang,
        } : null));
      } catch (error) {
        catchError(Alert, error);
      }
    }
  }, [Alert, Server.User, i18n, setLanguage, updateData, user]);

  // Language selector handler with visible labels
  const handleLanguageChange = async (event: SelectChangeEvent<Lang>) => {
    await selectLanguage(event.target.value as Lang);
  };

  // Toggle fight SFX (persisted locally)
  const toggleSfx = () => {
    const nextValue = !sfxEnabled;

    setSfxEnabled(nextValue);
    localStorage.setItem(LS_KEY_FIGHT_SFX, String(nextValue));
    window.dispatchEvent(new window.Event('pantheon-audio-settings'));
  };

  // Toggle browser fullscreen
  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch (error) {
      catchError(Alert, error);
    }
  };

  // Toggle setting
  const toggle = (key: keyof UserUpdateSettingsRequest) => async () => {
    const newSettings: UserUpdateSettingsRequest = {
      fightSpeed: settings.fightSpeed,
      backgroundMusic: settings.backgroundMusic,
      displayVersusPage: settings.displayVersusPage,
      alwaysDisplayScrubber: settings.alwaysDisplayScrubber,
      displayOpponentDetails: settings.displayOpponentDetails,
    };

    if (key === 'fightSpeed') {
      newSettings.fightSpeed = settings.fightSpeed >= 2 ? 1 : 2;
    } else {
      newSettings[key] = !settings[key];
    }

    setSettings(newSettings);

    if (key === 'backgroundMusic') {
      localStorage.setItem(LS_KEY_FIGHT_BACKGROUND_MUSIC, String(newSettings.backgroundMusic));
      window.dispatchEvent(new window.Event('pantheon-audio-settings'));
    }

    if (!user) {
      return;
    }

    try {
      await Server.User.updateSettings(newSettings);
      updateData((d) => (d ? {
        ...d,
        fightSpeed: newSettings.fightSpeed,
        backgroundMusic: newSettings.backgroundMusic,
        displayVersusPage: newSettings.displayVersusPage,
        alwaysDisplayScrubber: newSettings.alwaysDisplayScrubber,
        displayOpponentDetails: newSettings.displayOpponentDetails,
      } : null));
    } catch (error) {
      catchError(Alert, error);
    }
  };

  // All notifications read
  const allRead = async () => {
    try {
      await Server.Notification.setAllRead();
      updateData((d) => (d ? {
        ...d,
        notifications: [],
      } : null));
    } catch (error) {
      catchError(Alert, error);
    }
  };

  const renderAccountButton = () => {
    if (user) {
      return (
        <Badge
          badgeContent={user.notifications.length}
          color="success"
          componentsProps={{
            badge: { style: { marginTop: 4 } },
          }}
        >
          <Button
            onClick={toggleDrawer(true)}
            endIcon={<Person />}
            variant="contained"
            size="medium"
            sx={{
              height: 38,
              px: 1.75,
              fontSize: 14,
              fontWeight: 800,
              bgcolor: '#1E3A5F',
              color: '#FFFFFF',
              border: '1.5px solid #4A90E2',
              textTransform: 'uppercase',
              '&:hover': {
                bgcolor: '#274C7A',
                borderColor: '#6EB0F5',
              },
            }}
          >
            {user.name.length > 12 ? `${user.name.slice(0, 12)}…` : user.name}
          </Button>
        </Badge>
      );
    }

    if (authing) {
      return null;
    }

    return (
      <Button
        onClick={openLogin}
        color="success"
        variant="contained"
        size="medium"
        sx={{
          height: 38,
          px: 1.75,
          fontSize: 14,
          fontWeight: 800,
          minWidth: 'auto',
        }}
      >
        {t('login')}
      </Button>
    );
  };

  // Dashboard routes own their navigation and presentation.
  if (pathname.startsWith('/admin-panel') || pathname.startsWith('/moderator-panel')) {
    return <Outlet />;
  }

  return (
    <>
      {/* TOPBAR */}
      <Box
        sx={{
          position: 'sticky',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 100,
          height: 60,
          bgcolor: theme.palette.topbar.background,
          borderBottom: '2px solid #7A4924',
          boxShadow: '0 3px 12px rgba(0, 0, 0, 0.45)',
          color: theme.palette.topbar.color,
          px: 2,
          py: 0.75,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
          overflow: 'hidden',
        }}
      >
        <Box sx={{
          display: 'flex',
          alignItems: 'center',
          minWidth: 0,
          gap: 1,
          overflowX: 'auto',
          overflowY: 'hidden',
          scrollbarWidth: 'none', // Firefox
          '&::-webkit-scrollbar': {
            display: 'none', // Chrome, Safari, Edge
          },
        }}
        >
          {smallScreen ? (
            <Tooltip title={t('pantheon.nav.homeCreateBrute')}>
              <IconButton
                component={RouterLink}
                to="/"
                sx={{
                  width: 38,
                  height: 38,
                  color: theme.palette.topbar.contrast,
                }}
              >
                <Home />
              </IconButton>
            </Tooltip>
          ) : (
            <Button
              component={RouterLink}
              to="/"
              variant="contained"
              color="warning"
              startIcon={<Home />}
              sx={{
                height: 38,
                px: 1.75,
                minWidth: 'auto',
                fontSize: 14,
                fontWeight: 800,
                flexShrink: 0,
              }}
            >
              {t('pantheon.nav.homeCreateBrute')}
            </Button>
          )}
          {user?.brutes.slice(0, favoriteCount || 3).map((b) => (
            <Box
              key={b.id}
              mr={0.5}
            >
              <Badge
                badgeContent={b.eventId ? getFightsLeft(b) : '∞'}
                color={b.eventId ? 'info' : 'success'}
                componentsProps={{
                  badge: {
                    style: {
                      marginTop: 4,
                      fontWeight: 800,
                      fontSize: 11,
                    },
                  },
                }}
              >
                <Link
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: '50%',
                    border: '1.5px solid #7A4924',
                    overflow: 'hidden',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                  to={`/${b.name}/cell`}
                >
                  <BruteRender
                    brute={b}
                    small
                  />
                </Link>
              </Badge>
            </Box>
          ))}
          {user && user.brutes.length > 3 && (
            <IconButton component={RouterLink} to="/hall" sx={{ color: theme.palette.topbar.color }}>
              <MoreHoriz />
            </IconButton>
          )}
          {user && (
            <IconButton component={RouterLink} to="/" sx={{ color: theme.palette.topbar.contrast }}>
              <Add />
            </IconButton>
          )}
        </Box>
        <Box sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.25,
        }}>
          {!smallScreen && (
            <BruteSearch />
          )}
          {user && (
            <Stack direction="row" spacing={1} alignItems="center">
              <Tooltip title={t('goldNeededForNewBrute', { gold: getGoldNeededForNewBrute(user) })}>
                <Button
                  onClick={goTo('/')}
                  endIcon={(
                    <Box
                      component="img"
                      src="/images/gold.png"
                      sx={{
                        width: 18,
                        height: 18,
                      }}
                    />
                  )}
                  variant="outlined"
                  color="primary"
                  sx={{
                    height: 38,
                    px: 1.25,
                    minWidth: 'auto',
                    fontSize: 15,
                    fontWeight: 800,
                    '& .MuiButton-endIcon': {
                      ml: 0.75,
                    },
                  }}
                >
                  {user.gold}
                </Button>
              </Tooltip>
              <Tooltip title={t('pantheon.levelUp.diamondsBalance')}>
                <Chip
                  icon={<Diamond sx={{ fontSize: '18px !important' }} />}
                  label={user.diamonds}
                  color="info"
                  variant="outlined"
                  sx={{
                    height: 38,
                    px: 0.5,
                    fontWeight: 800,
                    fontSize: 15,
                  }}
                />
              </Tooltip>
            </Stack>
          )}
          <ButtonGroup
            size="small"
            variant="outlined"
            aria-label={String(t('pantheon.settings.language'))}
            sx={{ flexShrink: 0 }}
          >
            {([Lang.es, Lang.en] as const).map((langOption) => {
              const active = language === langOption;

              return (
                <Button
                  key={langOption}
                  variant={active ? 'contained' : 'outlined'}
                  color={active ? 'warning' : 'inherit'}
                  onClick={() => {
                    void selectLanguage(langOption);
                  }}
                  sx={{
                    height: 36,
                    minWidth: 36,
                    px: 1,
                    fontSize: 13,
                    fontWeight: 800,
                    lineHeight: 1.4,
                    color: active ? '#FFF8E7' : theme.palette.topbar.color,
                    borderColor: 'rgba(255,255,255,0.28)',
                  }}
                >
                  {langOption.toUpperCase()}
                </Button>
              );
            })}
          </ButtonGroup>
          <Tooltip title={t('settings')}>
            <IconButton
              onClick={toggleDrawer(true)}
              aria-label={t('settings')}
              sx={{
                width: 38,
                height: 38,
                color: theme.palette.topbar.color,
              }}
            >
              <Settings sx={{ fontSize: 24 }} />
            </IconButton>
          </Tooltip>
          {renderAccountButton()}
        </Box>
      </Box>
      {/* USER DRAWER */}
      <Drawer
        open={open}
        onClose={toggleDrawer(false)}
        PaperProps={{
          variant: 'elevation',
          sx: {
            width: {
              xs: '100vw',
              sm: 370,
            },
            bgcolor: theme.palette.topbar.background,
            color: theme.palette.topbar.color,
            backgroundImage: 'none',
          },
        }}
        anchor="right"
      >
        {user && (
          <>
            {/* Close drawer + name */}
            <Box
              sx={{
                display: 'flex',
                alignItems: 'stretch',
                color: theme.palette.topbar.colorLight,
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  bgcolor: theme.palette.topbar.contrastLight,
                }}
              >
                <IconButton
                  onClick={toggleDrawer(false)}
                  size="small"
                  sx={{ color: theme.palette.topbar.colorLight }}
                >
                  <Menu />
                </IconButton>
              </Box>
              <Text
                h2
                bold
                sx={{
                  bgcolor: theme.palette.topbar.contrast,
                  flexGrow: 1,
                  px: 2,
                  textAlign: 'right',
                }}
              >
                {user.name}
              </Text>
            </Box>
            {/* Actions */}
            <Box sx={{
              p: 2,
              bgcolor: theme.palette.topbar.backgroundLight,
            }}
            >
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'center',
                  flexWrap: 'wrap',
                }}
              >
                <ActionButton
                  to={`/user/${user.id}`}
                  Icon={Person}
                  title={t('profile')}
                />
                {(brute || user?.brutes[0]) && (
                  <ActionButton
                    to={`/${(brute || user?.brutes[0])?.name}/event/current`}
                    Icon={Event}
                    title={t('events')}
                    badge={currentEvent ? 1 : 0}
                  />
                )}
                <ActionButton
                  to="/wiki"
                  Icon={Info}
                  title={t('wiki')}
                />
                <ActionButton
                  to={`/user/${user.id}/feed`}
                  Icon={RssFeed}
                  title={t('feed')}
                />
                <ActionButton
                  to="/achievements/rankings"
                  Icon={MilitaryTech}
                  title={t('ranking')}
                />
                <ActionButton
                  to="/patch-notes"
                  Icon={NewReleases}
                  title={t('patchNotes')}
                />
                <ThemeSettingsLink onClick={toggleDrawer(false)} />
                {user.moderator && (
                  <ActionButton
                    to="/moderator-panel/report"
                    Icon={Policy}
                    iconColor={theme.palette.info.main}
                    title={t('moderation')}
                  />
                )}
                {user.admin && (
                  <ActionButton
                    to="/admin-panel"
                    Icon={AdminPanelSettings}
                    iconColor={theme.palette.success.main}
                    title={t('adminPanel')}
                  />
                )}
                <ActionButton
                  onClick={logout}
                  Icon={Logout}
                  iconColor={theme.palette.error.main}
                  title={t('logout')}
                />
              </Box>
              <LanguageSwitch sx={{ pt: 1 }} />
            </Box>
            {/* Mobile search */}
            {smallScreen && (
              <Box sx={{
                textAlign: 'center',
                mt: 1,
              }}
              >
                <BruteSearch />
              </Box>
            )}
            {/* Quick navigation to home & player's own brutes */}
            <Box sx={{
              px: 1.5,
              py: 1,
              bgcolor: theme.palette.topbar.backgroundLight,
              borderBottom: '1px solid rgba(255,255,255,0.12)',
            }}
            >
              <Button
                component={RouterLink}
                to="/"
                onClick={toggleDrawer(false)}
                fullWidth
                size="small"
                variant="contained"
                color="warning"
                startIcon={<Add />}
                sx={{
                  fontWeight: 700,
                  mb: user.brutes.length > 0 ? 1 : 0,
                }}
              >
                {t('pantheon.nav.homeCreateBrute')}
              </Button>
              {user.brutes.length > 0 && (
                <Stack direction="row" flexWrap="wrap" gap={0.5}>
                  {user.brutes.slice(0, 6).map((b) => (
                    <Chip
                      key={b.id}
                      label={b.name}
                      size="small"
                      clickable
                      onClick={() => {
                        toggleDrawer(false)();
                        navigate(`/${b.name}/cell`);
                      }}
                      sx={{
                        bgcolor: theme.palette.topbar.contrast,
                        color: theme.palette.topbar.colorLight,
                        fontWeight: 600,
                      }}
                    />
                  ))}
                  {user.brutes.length > 6 && (
                    <Chip
                      label={t('pantheon.nav.allBrutes')}
                      size="small"
                      clickable
                      onClick={() => {
                        toggleDrawer(false)();
                        navigate('/hall');
                      }}
                      variant="outlined"
                      sx={{ color: theme.palette.topbar.colorLight }}
                    />
                  )}
                </Stack>
              )}
            </Box>
            {/* Notifs */}
            <Box sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              p: 1,
            }}
            >
              <Badge
                badgeContent={user.notifications.length}
                color="success"
              >
                <Text h3 color={theme.palette.topbar.colorDark}>{t('notifications')}</Text>
              </Badge>
              <Button size="small" onClick={allRead} sx={{ color: theme.palette.topbar.contrast }}>{t('allRead')}</Button>
            </Box>
            <ThemeProvider theme={dark}>
              {user.notifications.length > 0 ? user.notifications.map((notification) => (
                <MuiAlert
                  key={notification.id}
                  variant="outlined"
                  severity={notification.severity}
                  icon={false}
                  action={notification.link && (
                    <Button
                      color={notification.severity}
                      size="small"
                      variant="outlined"
                      {...(notification.link === '/api/eternaltwin/messages'
                        ? {
                          href: `${apiOrigin}${notification.link}`,
                          target: '_blank',
                          rel: 'noopener noreferrer',
                        }
                        : { onClick: goTo(notification.link) })}
                    >
                      {t('go')}
                    </Button>
                  )}
                  sx={{
                    mt: 0,
                    mb: 1,
                    '& .MuiAlert-action': {
                      alignItems: 'center',
                    },
                  }}
                >
                  <Text>{t(notification.message)}</Text>
                </MuiAlert>
              )) : (
                <Text center color={theme.palette.topbar.colorDark} sx={{ py: 2 }}>{t('noNotifications')}</Text>
              )}
            </ThemeProvider>
          </>
        )}
        {!user && (
          <Box sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            px: 2,
            py: 1,
            bgcolor: theme.palette.topbar.contrast,
            color: theme.palette.topbar.colorLight,
          }}>
            <Text h3 bold>{t('settings')}</Text>
            <IconButton
              onClick={toggleDrawer(false)}
              size="small"
              sx={{ color: theme.palette.topbar.colorLight }}
            >
              <Menu />
            </IconButton>
          </Box>
        )}
        <ThemeProvider theme={dark}>
          <List
            sx={{
              '& .MuiListItemText-primary': {
                fontSize: 15,
                fontWeight: 600,
              },
              '& .MuiListItemIcon-root': {
                minWidth: 40,
                '& svg': {
                  fontSize: 23,
                },
              },
            }}
            subheader={<ListSubheader sx={{
              lineHeight: 'inherit',
              py: 1.25,
              fontSize: 14,
              fontWeight: 800,
            }}>{t('settings')}</ListSubheader>}
          >
            <ListItem>
              <ListItemIcon>
                <Language />
              </ListItemIcon>
              <ListItemText id="select-language" primary={t('pantheon.settings.language')} />
              <Select<Lang>
                size="small"
                value={language}
                onChange={(event) => {
                  void handleLanguageChange(event);
                }}
                aria-labelledby="select-language"
                sx={{
                  minWidth: 120,
                  fontSize: 12,
                }}
              >
                {Object.values(Lang).map((lang) => (
                  <MenuItem key={lang} value={lang}>
                    <Box sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                    }}>
                      <Box
                        component="img"
                        src={`/images/${lang}/flag.svg`}
                        alt={lang}
                        sx={{ width: 16 }}
                      />
                      <span>{LANGUAGE_LABELS[lang]}</span>
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </ListItem>
            <ListItem>
              <ListItemIcon>
                <Palette />
              </ListItemIcon>
              <ListItemText primary={t('pantheon.themes.button')} />
              <Button
                size="small"
                variant="outlined"
                onClick={() => {
                  setOpen(false);
                  setThemeDialogOpen(true);
                }}
                sx={{
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {t('pantheon.themes.change')}
              </Button>
            </ListItem>
            <ListItem>
              <ListItemIcon>
                <Speed />
              </ListItemIcon>
              <ListItemText id="switch-fightSpeed" primary={t('fasterFights')} />
              <ButtonGroup
                size="small"
                variant="outlined"
                aria-labelledby="switch-fightSpeed"
              >
                {PANTHEON_FIGHT_SPEEDS.map((speedOption) => (
                  <Button
                    key={speedOption}
                    variant={normalizeFightSpeed(settings.fightSpeed) === speedOption ? 'contained' : 'outlined'}
                    color={normalizeFightSpeed(settings.fightSpeed) === speedOption ? 'success' : 'inherit'}
                    onClick={selectFightSpeed(speedOption)}
                    sx={{
                      minWidth: 34,
                      px: 0.75,
                      fontSize: 11,
                    }}
                  >
                    {formatFightSpeedLabel(speedOption)}
                  </Button>
                ))}
              </ButtonGroup>
            </ListItem>
            <ListItem>
              <ListItemIcon>
                <MusicNote />
              </ListItemIcon>
              <ListItemText id="switch-backgroundMusic" primary={t('enableBackgroundMusic')} />
              <Switch
                edge="end"
                size="small"
                onChange={toggle('backgroundMusic')}
                checked={settings.backgroundMusic}
                inputProps={{
                  'aria-labelledby': 'switch-backgroundMusic',
                }}
              />
            </ListItem>
            <ListItem>
              <ListItemIcon>
                <VolumeUp />
              </ListItemIcon>
              <ListItemText id="switch-sfx" primary={t('pantheon.settings.sfx')} />
              <Switch
                edge="end"
                size="small"
                onChange={toggleSfx}
                checked={sfxEnabled}
                inputProps={{
                  'aria-labelledby': 'switch-sfx',
                }}
              />
            </ListItem>
            <ListItem>
              <ListItemIcon>
                {isFullscreen ? <FullscreenExit /> : <Fullscreen />}
              </ListItemIcon>
              <ListItemText id="switch-fullscreen" primary={t('pantheon.settings.fullscreen')} />
              <Switch
                edge="end"
                size="small"
                onChange={() => {
                  void toggleFullscreen();
                }}
                checked={isFullscreen}
                inputProps={{
                  'aria-labelledby': 'switch-fullscreen',
                }}
              />
            </ListItem>
            {user && (
            <>
              <ListItem>
                <ListItemIcon>
                  <SportsKabaddi />
                </ListItemIcon>
                <ListItemText id="switch-displayVersusPage" primary={t('displayVersusPage')} />
                <Switch
                  edge="end"
                  size="small"
                  onChange={toggle('displayVersusPage')}
                  checked={settings.displayVersusPage}
                  inputProps={{
                    'aria-labelledby': 'switch-displayVersusPage',
                  }}
                />
              </ListItem>
              <ListItem>
                <ListItemIcon>
                  <Tune />
                </ListItemIcon>
                <ListItemText id="switch-alwaysDisplayScrubber" primary={t('alwaysDisplayScrubber')} />
                <Switch
                  edge="end"
                  size="small"
                  onChange={toggle('alwaysDisplayScrubber')}
                  checked={settings.alwaysDisplayScrubber}
                  inputProps={{
                    'aria-labelledby': 'switch-alwaysDisplayScrubber',
                  }}
                />
              </ListItem>
              <ListItem>
                <ListItemIcon>
                  <PersonSearch />
                </ListItemIcon>
                <ListItemText id="switch-displayOpponentDetails" primary={t('displayOpponentDetails')} />
                <Switch
                  edge="end"
                  size="small"
                  onChange={toggle('displayOpponentDetails')}
                  checked={settings.displayOpponentDetails}
                  inputProps={{
                    'aria-labelledby': 'switch-displayOpponentDetails',
                  }}
                />
              </ListItem>
            </>
            )}
          </List>
        </ThemeProvider>
      </Drawer>
      {isPantheonStageRoute && (
        <CellBackdropLayer
          themeId={activeBackdropTheme}
          panelSkinId={activePanelSkinId}
          usePanelSkinBackdrop={isArenaRoute || activeBackdropTheme === 'classic_colosseum'}
        />
      )}
      <Box sx={{
        position: 'relative',
        zIndex: 1,
        height: 1,
        m: '0 auto',
        width: isPantheonStageRoute ? 1150 : 930,
        maxWidth: 'calc(100vw - 20px)',
        boxSizing: 'border-box',
      }}
      >
        <GlobalStyles styles={{
          html: {
            height: '100%',
            ...gameColorStyles,
          },
          body: {
            margin: 0,
            height: '100%',
            fontFamily: 'arial,sans-serif',
          },
          '#root': {
            minHeight: '100%',
            background: isPantheonStageRoute
              ? 'transparent'
              : `linear-gradient(180deg, ${theme.palette.background.light} 0%, ${theme.palette.background.default} 160px)`,
          },
        }}
        />
        <Outlet />
      </Box>
      <AuthDialog />
      <CellThemeDialog
        open={themeDialogOpen}
        onClose={() => setThemeDialogOpen(false)}
        previewThemeId={previewThemeId}
        onPreviewTheme={setPreviewThemeId}
      />
    </>
  );
};
