import {
  isValidPantheonEmail,
  isValidPantheonUsername,
  PANTHEON_MIN_PASSWORD_LENGTH,
  UsersAuthenticateResponse,
} from '@labrute/core';
import {
  Alert as MuiAlert,
  Button,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  Stack,
  Tab,
  Tabs,
  TextField,
} from '@mui/material';
import React, {
  useCallback, useEffect, useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { useAlert } from '../hooks/useAlert';
import { AuthDialogTab, useAuth } from '../hooks/useAuth';
import { useFingerprint } from '../hooks/useFingerprint';
import { useServer } from '../hooks/useServer';
import { isError } from '../utils/catchError';

const getErrorMessage = (error: unknown, fallback: string): string => {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }

  return fallback;
};

export const AuthDialog = () => {
  const { t } = useTranslation();
  const Alert = useAlert();
  const Server = useServer();
  const fingerprint = useFingerprint();

  const {
    authDialogOpen,
    authDialogTab,
    openAuthDialog,
    closeAuthDialog,
    applyAuthenticatedSession,
  } = useAuth();

  const [tab, setTab] = useState<AuthDialogTab>(authDialogTab);
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (authDialogOpen) {
      setTab(authDialogTab);
      setErrorMessage(null);
    }
  }, [authDialogOpen, authDialogTab]);

  const handleTabChange = useCallback((_event: React.SyntheticEvent, nextTab: AuthDialogTab) => {
    setTab(nextTab);
    setErrorMessage(null);
    openAuthDialog(nextTab);
  }, [openAuthDialog]);

  const executeWithEventId = useCallback(async (
    run: (eventId: string) => Promise<UsersAuthenticateResponse>,
  ): Promise<UsersAuthenticateResponse> => {
    const currentEventId = fingerprint.eventId ?? await fingerprint.refreshEventId();

    try {
      return await run(currentEventId);
    } catch (error) {
      // Retry once with a fresh fingerprint receipt if the tab stayed open past its 15m TTL.
      if (isError(error, 403)) {
        const refreshedEventId = await fingerprint.refreshEventId();

        return run(refreshedEventId);
      }

      throw error;
    }
  }, [fingerprint]);

  const handleSubmit = useCallback(async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submitting) {
      return;
    }

    setErrorMessage(null);

    if (tab === 'login') {
      const trimmedIdentifier = identifier.trim();

      if (!trimmedIdentifier || !password) {
        setErrorMessage(t('pantheon.auth.invalidCredentials'));

        return;
      }

      setSubmitting(true);

      try {
        const response = await executeWithEventId((eventId) => Server.Pantheon.login({
          identifier: trimmedIdentifier,
          password,
          eventId,
        }));

        applyAuthenticatedSession(response);
        setPassword('');
        closeAuthDialog();
        Alert.open('success', t('pantheon.auth.loginSuccess'));
      } catch (error) {
        setErrorMessage(getErrorMessage(error, t('pantheon.auth.invalidCredentials')));
      } finally {
        setSubmitting(false);
      }

      return;
    }

    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim();

    if (!isValidPantheonUsername(trimmedUsername)) {
      setErrorMessage(t('pantheon.auth.usernameRules'));

      return;
    }

    if (trimmedEmail.length > 0 && !isValidPantheonEmail(trimmedEmail)) {
      setErrorMessage(t('pantheon.auth.invalidEmail'));

      return;
    }

    if (password.length < PANTHEON_MIN_PASSWORD_LENGTH) {
      setErrorMessage(t('pantheon.auth.passwordMinLength', { count: PANTHEON_MIN_PASSWORD_LENGTH }));

      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage(t('pantheon.auth.passwordMismatch'));

      return;
    }

    setSubmitting(true);

    try {
      const response = await executeWithEventId((eventId) => Server.Pantheon.register({
        username: trimmedUsername,
        email: trimmedEmail.length > 0 ? trimmedEmail : undefined,
        password,
        eventId,
      }));

      applyAuthenticatedSession(response);
      setPassword('');
      setConfirmPassword('');
      closeAuthDialog();
      Alert.open('success', t('pantheon.auth.registerSuccess'));
    } catch (error) {
      setErrorMessage(getErrorMessage(error, t('pantheon.auth.registerError')));
    } finally {
      setSubmitting(false);
    }
  }, [
    Alert,
    Server.Pantheon,
    applyAuthenticatedSession,
    closeAuthDialog,
    confirmPassword,
    email,
    executeWithEventId,
    identifier,
    password,
    submitting,
    t,
    tab,
    username,
  ]);

  return (
    <Dialog
      open={authDialogOpen}
      onClose={submitting ? undefined : closeAuthDialog}
      maxWidth="xs"
      fullWidth
    >
      <DialogTitle sx={{ pb: 1 }}>
        {t('pantheon.auth.modalTitle')}
      </DialogTitle>
      <DialogContent>
        <Tabs
          value={tab}
          onChange={handleTabChange}
          variant="fullWidth"
          sx={{ mb: 2 }}
        >
          <Tab value="login" label={t('pantheon.auth.loginTab')} />
          <Tab value="register" label={t('pantheon.auth.registerTab')} />
        </Tabs>

        <form onSubmit={(event) => {
          void handleSubmit(event);
        }}>
          <Stack spacing={2}>
            {errorMessage && (
              <MuiAlert severity="error">
                {errorMessage}
              </MuiAlert>
            )}

            {tab === 'login' ? (
              <TextField
                label={t('pantheon.auth.identifierLabel')}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                autoComplete="username"
                autoFocus
                fullWidth
                size="small"
                required
              />
            ) : (
              <>
                <TextField
                  label={t('pantheon.auth.usernameLabel')}
                  helperText={t('pantheon.auth.usernameRules')}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  autoFocus
                  fullWidth
                  size="small"
                  required
                />
                <TextField
                  label={t('pantheon.auth.emailOptionalLabel')}
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  fullWidth
                  size="small"
                />
              </>
            )}

            <TextField
              label={t('pantheon.auth.passwordLabel')}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
              fullWidth
              size="small"
              required
            />

            {tab === 'register' && (
              <TextField
                label={t('pantheon.auth.confirmPasswordLabel')}
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                fullWidth
                size="small"
                required
              />
            )}

            <Stack direction="row" spacing={1} justifyContent="flex-end" sx={{ pt: 1 }}>
              <Button
                onClick={closeAuthDialog}
                disabled={submitting}
              >
                {t('cancel')}
              </Button>
              <Button
                type="submit"
                variant="contained"
                color="success"
                disabled={submitting}
                startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : undefined}
              >
                {tab === 'login'
                  ? t('pantheon.auth.loginSubmit')
                  : t('pantheon.auth.registerSubmit')}
              </Button>
            </Stack>
          </Stack>
        </form>
      </DialogContent>
    </Dialog>
  );
};
