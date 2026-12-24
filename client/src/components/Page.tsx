import { Version } from '@labrute/core';
import {
  Box, BoxProps, Paper,
} from '@mui/material';
import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../hooks/useAuth';
import { Header } from './Header';
import { Link } from './Link';
import { Text } from './Text';
import { useFingerprint } from '../hooks/useFingerprint';
import { isError } from '../utils/catchError';
import { useNavigate } from 'react-router';

interface Props extends BoxProps {
  headerUrl?: string,
  children: React.ReactNode;
  sx?: BoxProps['sx'];
}

export const Page = ({
  headerUrl,
  children,
  sx,
  ...rest
}: Props) => {
  const { t } = useTranslation();

  const {
    authing, signin, user,
  } = useAuth();

  const signinInitiated = useRef(false);
  const fingerprint = useFingerprint();
  const navigate = useNavigate();

  // Auth on page load
  useEffect(() => {
    if (!user && !authing && !signinInitiated.current && !fingerprint.loading) {
      signinInitiated.current = true;
      signin();
    }
  }, [authing, signin, user, fingerprint.loading]);

  // Redirect to terms page if user hasn't accepted terms
  useEffect(() => {
    if (user && !user.termsAccepted && window.location.pathname !== '/terms') {
      navigate('/terms');
    }
  }, [navigate, user]);

  const renderPageContent = () => {
    if (fingerprint.loading) {
      return (
        <Paper sx={{
          textAlign: 'center',
          mt: 4,
        }}>
          <Text>
            {t('fingerprintLoading')}
          </Text>
        </Paper>
      );
    }

    if (fingerprint.error) {
      return (
        <Paper sx={{
          textAlign: 'center',
          mt: 4,
        }}>
          <Text color="error">
            {isError(fingerprint.error, 403) ? t('fingerprintError') : t('unableToConnect')}
          </Text>
        </Paper>
      );
    }

    if (authing) {
      return (
        <Paper sx={{
          textAlign: 'center',
          mt: 4,
        }}>
          <Text>
            {t('authing')}
          </Text>
        </Paper>
      );
    }

    return children;
  };

  return (
    <Box
      sx={{
        pb: 2,
        ...sx,
      }}
      {...rest}
    >
      {/* HEADER */}
      <Header url={headerUrl} />
      {renderPageContent()}
      {/* FOOTER */}
      <Box sx={{
        textAlign: 'center',
        mt: 2,
      }}>
        <Text color="secondary" bold>
          {t('MyBrute')} | v{Version} |{' '}
          <Link to="/terms">
            {t('terms')}
          </Link>
        </Text>
      </Box>
    </Box>
  );
};
