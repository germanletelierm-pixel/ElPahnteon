import {
  DEFAULT_FEMALE_HERO_APPEARANCE,
  getCalculatedBrute,
  getRandomBody,
  getRandomColors,
  isNameValid,
  refreshChaosSeeds,
  validateHeroAppearance,
  Version,
  type PantheonHeroAppearance,
} from '@labrute/core';
import { EventStatus, Gender } from '@labrute/prisma';
import {
  EmojiEvents, EmojiEventsOutlined,
} from '@mui/icons-material';
import {
  Box, IconButton, Tooltip, useTheme,
} from '@mui/material';
import React, {
  useCallback, useEffect, useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';
import { BoxBg } from '../components/BoxBg';
import { Page } from '../components/Page';
import { Text } from '../components/Text';
import { useAlert } from '../hooks/useAlert';
import { LoggedInUser, useAuth } from '../hooks/useAuth';
import { useFingerprint } from '../hooks/useFingerprint';
import { useLanguage } from '../hooks/useLanguage';
import { useServer } from '../hooks/useServer';
import { AdSlot } from '../pantheon/AdSlot';
import { PantheonHeroEditor } from '../pantheon/hero/PantheonHeroEditor';
import { catchError } from '../utils/catchError';

const HERO_DRAFT_STORAGE_KEY = 'pantheon_hero_draft_v1';

const loadHeroDraft = (): {
  name: string;
  appearance: PantheonHeroAppearance;
} => {
  try {
    const raw = window.sessionStorage.getItem(HERO_DRAFT_STORAGE_KEY);

    if (raw) {
      const parsed = JSON.parse(raw) as {
        name?: unknown;
        appearance?: unknown;
      };

      return {
        name: typeof parsed.name === 'string' ? parsed.name : '',
        appearance: validateHeroAppearance(parsed.appearance, 'female'),
      };
    }
  } catch {
    // Ignore storage read errors in restricted contexts.
  }

  return {
    name: '',
    appearance: DEFAULT_FEMALE_HERO_APPEARANCE,
  };
};

/**
 * HomeView component hosting the Pantheon modular character creation studio.
 */
export const HomeView = () => {
  const { t } = useTranslation(['home', 'event']);
  const Alert = useAlert();

  const {
    authing,
    currentEvent,
    modifiers,
    setAuthing,
    setModifiers,
    setCurrentEvent,
    updateData,
    user,
    openAuthDialog,
  } = useAuth();

  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const eventId = searchParams.get('event');
  const { language, setLanguage } = useLanguage();
  const localeKey = language === 'es' ? 'es' : 'en';
  const { palette: { mode } } = useTheme();
  const Server = useServer();
  const fingerprint = useFingerprint();

  const [initialDraft] = useState(loadHeroDraft);
  const [name, setName] = useState(initialDraft.name);
  const [appearance, setAppearance] = useState<PantheonHeroAppearance>(initialDraft.appearance);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(HERO_DRAFT_STORAGE_KEY, JSON.stringify({
        name,
        appearance,
      }));
    } catch {
      // Ignore storage quota errors.
    }
  }, [appearance, name]);

  // On login error
  useEffect(() => {
    const url = new URL(window.location.href);
    const error = url.searchParams.get('error');

    if (error) {
      Alert.open('error', t('loginError'));
    }
  }, [Alert, t]);

  // On login success (OAuth callback preservation)
  useEffect(() => {
    const cleanUrl = new URL(window.location.href);

    if (cleanUrl.pathname !== '/oauth/callback') {
      return;
    }

    const code = cleanUrl.searchParams.get('code');
    const state = cleanUrl.searchParams.get('state');

    if (!code) {
      return;
    }

    cleanUrl.searchParams.delete('code');
    cleanUrl.searchParams.delete('state');

    if (!state) {
      Alert.open('error', t('loginError'));
      navigate({
        pathname: '/',
        search: cleanUrl.search,
      }, { replace: true });

      return;
    }

    if (authing || user || !fingerprint.eventId) {
      return;
    }

    const cleanUrlSearch = cleanUrl.search;

    window.history.replaceState(window.history.state, '', cleanUrl);
    setAuthing(true);
    Server.OAuth.token({
      code,
      state,
      eventId: fingerprint.eventId,
    }).then((response) => {
      setModifiers(response.modifiers);
      refreshChaosSeeds(response.modifiers);
      setCurrentEvent(response.currentEvent);

      if (response.version !== Version) {
        Alert.open('warning', t('outdatedVersion'));
      }

      if (!response.user) {
        throw new Error('No user returned from OAuth token endpoint');
      }

      setLanguage(response.user.lang);

      const loggedInUser: LoggedInUser = {
        ...response.user,
        brutes: response.user.brutes
          .map((brute) => getCalculatedBrute(brute, response.modifiers)),
      };

      updateData(loggedInUser);
      Alert.open('success', t('loginSuccess'));

      if (loggedInUser.brutes.length) {
        const brutePath = `/${loggedInUser.brutes[0]?.name}/cell`;

        navigate({
          pathname: brutePath,
          search: cleanUrlSearch,
        }, { replace: true });
      } else {
        navigate({
          pathname: '/',
          search: cleanUrlSearch,
        }, { replace: true });
      }
    }).catch((error) => {
      catchError(Alert, error);
      navigate({
        pathname: cleanUrl.pathname,
        search: cleanUrlSearch,
      }, { replace: true });
    }).finally(() => {
      setAuthing(false);
    });
  }, [Alert, Server.OAuth, authing, fingerprint.eventId,
    setAuthing, setLanguage, t, updateData, user, navigate, setModifiers, setCurrentEvent]);

  const login = useCallback(() => {
    openAuthDialog('login');
  }, [openAuthDialog]);

  const createBrute = useCallback(async () => {
    if (!user) {
      Alert.open('info', t('pleaseLogin'));
      openAuthDialog('register');

      return;
    }

    if (!isNameValid(name)) {
      Alert.open('error', t('invalidName'));

      return;
    }

    setCreating(true);

    try {
      const isNameAvailable = await Server.Brute.isNameAvailable(name);

      if (!isNameAvailable) {
        Alert.open('error', t('nameUnavailable'));

        return;
      }

      const url = new URL(window.location.href);
      const referer = url.searchParams.get('ref');
      const legacyGender = appearance.gender === 'female' ? Gender.female : Gender.male;
      const legacyBody = getRandomBody(legacyGender);
      const legacyColors = getRandomColors(legacyGender);

      const response = await Server.Brute.create(
        name,
        user.id,
        legacyGender,
        legacyBody,
        legacyColors,
        referer,
        eventId,
        appearance,
      );

      const createdBrute = getCalculatedBrute(response.brute, modifiers);
      const createdName = createdBrute.name.toLowerCase();

      updateData((data) => {
        if (!data || data.id !== user.id) {
          return data;
        }

        const remainingBrutes = data.brutes.filter((brute) => (
          brute.name.toLowerCase() !== createdName
        ));

        return {
          ...data,
          brutes: [...remainingBrutes, createdBrute],
          gold: data.gold - response.goldLost,
          bruteLimit: response.newLimit,
        };
      });

      try {
        window.sessionStorage.removeItem(HERO_DRAFT_STORAGE_KEY);
      } catch {
        // Ignore storage errors.
      }

      navigate(`/${name}/cell`);
    } catch (error) {
      catchError(Alert, error);
    } finally {
      setCreating(false);
    }
  }, [
    Alert,
    Server.Brute,
    appearance,
    eventId,
    modifiers,
    name,
    navigate,
    openAuthDialog,
    t,
    updateData,
    user,
  ]);

  const toggleEvent = () => {
    if (!currentEvent) {
      return;
    }

    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);

      if (next.get('event') === currentEvent.id) {
        next.delete('event');
      } else {
        next.set('event', currentEvent.id);
      }

      return next;
    }, { replace: true });
  };

  const eventToggle = currentEvent?.status === EventStatus.starting
    && !user?.brutes.some((brute) => brute.eventId === currentEvent.id) && (
      <Tooltip title={t('createForEvent', { event: t(`event:event.${currentEvent.type}`) })}>
        <IconButton
          aria-label={t('createForEvent', { event: t(`event:event.${currentEvent.type}`) })}
          aria-pressed={eventId === currentEvent.id}
          color={eventId === currentEvent.id ? 'default' : 'primary'}
          onClick={toggleEvent}
          size="small"
        >
          {eventId === currentEvent.id ? <EmojiEvents /> : <EmojiEventsOutlined />}
        </IconButton>
      </Tooltip>
  );

  return (
    <Page>
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
          width: '100%',
          maxWidth: 1120,
          mx: 'auto',
          mb: 2,
        }}
      >
        <PantheonHeroEditor
          mode="create"
          appearance={appearance}
          onChange={setAppearance}
          localeKey={localeKey}
          name={name}
          onNameChange={setName}
          eventToggle={eventToggle}
          isLoggedIn={Boolean(user)}
          onLogin={login}
          saving={creating}
          onSubmit={() => {
            void createBrute();
          }}
        />

        {/* Compact Welcome + Internal Ad Slot */}
        <BoxBg
          src={`/images/${mode === 'dark' ? 'dark/' : ''}main-bg.gif`}
          sx={{
            width: '100%',
            p: 2,
            borderRadius: 2,
            border: '2px solid #8C6239',
            display: 'grid',
            gridTemplateColumns: {
              xs: 'minmax(0, 1fr)',
              md: 'minmax(0, 1fr) 320px',
            },
            gap: 2,
            alignItems: 'center',
            boxSizing: 'border-box',
          }}
        >
          <Box>
            <Text h5 bold typo="handwritten" color="secondary">{t('heroTitle')}</Text>
            <Text bold color="text.primary">{t('heroBody')}</Text>
          </Box>
          <AdSlot placement="home" />
        </BoxBg>
      </Box>
    </Page>
  );
};
