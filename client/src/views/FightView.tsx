import { FightGetResponse } from '@labrute/core';
import {
  Box, useMediaQuery, useTheme,
} from '@mui/material';
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { FightComponent } from '../components/Arena/FightComponent';
import { BoxBg } from '../components/BoxBg';
import { Page } from '../components/Page';
import { useAlert } from '../hooks/useAlert';
import { AdSlot } from '../pantheon/AdSlot';
import { FightMobileView } from './mobile/FightMobileView';
import { useServer } from '../hooks/useServer';
import { catchError } from '../utils/catchError';

export const FightView = () => {
  const { bruteName, fightId } = useParams();
  const Alert = useAlert();
  const navigate = useNavigate();
  const smallScreen = useMediaQuery('(max-width: 935px)');
  const { palette: { mode } } = useTheme();
  const Server = useServer();

  // Fight data
  const [fight, setFight] = useState<FightGetResponse | null>(null);

  // Fetch fight and brutes
  useEffect(() => {
    let isSubscribed = true;

    const cleanup = () => {
      isSubscribed = false;
    };

    if (!fightId) {
      navigate('/');

      return cleanup;
    }

    Server.Fight.get(fightId).then((result) => {
      if (isSubscribed) {
        setFight(result);
      }
    }).catch(catchError(Alert));

    return cleanup;
  }, [Alert, Server.Fight, fightId, navigate]);

  if (smallScreen) {
    return (
      <FightMobileView
        headerUrl={bruteName ? `/${bruteName}/cell` : '/'}
        fight={fight}
      />
    );
  }

  return fightId ? (
    <Page headerUrl={bruteName ? `/${bruteName}/cell` : '/'}>
      <BoxBg
        src={`/images${mode === 'dark' ? '/dark' : ''}/fight/background.webp`}
        sx={{
          width: 930,
          height: 460,
        }}
      >
        <Box display="flex">
          {/* PANTHEON INTERNAL BANNER */}
          <Box sx={{
            width: 236,
            mt: 6,
            pl: 2,
          }}>
            <AdSlot placement="fight" />
          </Box>
          {/* FIGHT */}
          <Box sx={{
            ml: 5,
            alignSelf: 'center',
          }}>
            <FightComponent fight={fight} />
          </Box>
        </Box>
      </BoxBg>
    </Page>
  ) : null;
};
