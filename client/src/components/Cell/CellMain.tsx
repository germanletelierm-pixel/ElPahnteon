import {
  BruteRanking, getFightsLeft, getMaxFightsPerDay, getXPNeeded,
} from '@labrute/core';
import { Lang } from '@labrute/prisma';
import {
  AlertTitle, Box, BoxProps, Alert as MuiAlert, Stack, Tooltip,
} from '@mui/material';
import dayjs from 'dayjs';
import React, { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';
import { useBrute } from '../../hooks/useBrute';
import { BruteBodyAndStats } from '../Brute/BruteBodyAndStats';
import { BruteLevelAndXP } from '../Brute/BruteLevelAndXP';
import { FantasyButton } from '../FantasyButton';
import { Link } from '../Link';
import { StyledButton } from '../StyledButton';
import { Text } from '../Text';
import { CellGlobalTournament } from './CellGlobalTournament';
import { CellTournament } from './CellTournament';

export interface CellMainProps extends BoxProps {
  language: Lang;
  smallScreen?: boolean;
  confirmSacrifice?: () => void;
  confirmReset?: () => void;
}

export const CellMain = ({
  language,
  smallScreen,
  confirmSacrifice,
  confirmReset,
  ...rest
}: CellMainProps) => {
  const { t } = useTranslation('cell');
  const { brute, owner } = useBrute();

  const {
    user, authing, currentEvent, openAuthDialog,
  } = useAuth();

  const xpNeededForNextLevel = useMemo(
    () => (brute ? getXPNeeded(brute.level + 1) : 0),
    [brute],
  );

  const fightsLeft = useMemo(
    () => (brute ? getFightsLeft(brute) : 0),
    [brute],
  );

  // Login
  const login = useCallback(() => {
    openAuthDialog('login');
  }, [openAuthDialog]);

  const renderArenaAction = () => {
    if (!brute) {
      return null;
    }

    const isEventBrute = Boolean(brute.eventId);

    if ((brute.xp < xpNeededForNextLevel
        || (brute.eventId && brute.level >= (currentEvent?.maxLevel ?? 999)))) {
      if (!isEventBrute || fightsLeft > 0) {
        return (
          <Stack spacing={1} sx={{
            alignItems: 'center',
            mt: 1,
          }}>
            <Text bold sx={{ pl: 1 }}>{t('callToFight')}</Text>
            <Link to={`/${brute.name}/arena`}>
              <StyledButton
                sx={{
                  height: 72,
                  width: 218,
                }}
                image={`/images/${language}/cell/arena.webp`}
                imageHover={`/images/${language}/cell/arena-hover.webp`}
                shadow={false}
                contrast={false}
              />
            </Link>
            {isEventBrute ? (
              <Text bold color="error">{fightsLeft > 1 ? t('fightsLeft', { value: fightsLeft }) : t('fightLeft')}</Text>
            ) : (
              <Text bold color="success.main">{t('pantheon.unlimitedArena')}</Text>
            )}
          </Stack>
        );
      }

      return (
        <Box sx={{ textAlign: 'center' }}>
          <Text bold color="error">{t('bruteIsResting', { brute: brute.name })}</Text>
          <Text color="error">{t('newFightsTomorrow', { amount: getMaxFightsPerDay(brute) })}</Text>
        </Box>
      );
    }

    if ((!brute.eventId || brute.level < (currentEvent?.maxLevel ?? 999))) {
      return (
        <FantasyButton color="success" to={`/${brute.name}/level-up`}>
          {t('levelUp')}
        </FantasyButton>
      );
    }

    return null;
  };

  return brute && (
    <Box {...rest}>
      {/* DELETION ALERT */}
      {owner && brute.willBeDeletedAt && (
        <MuiAlert
          severity="error"
          variant="filled"
        >
          <AlertTitle>{t('taggedForDeletion', { days: dayjs.utc(brute.willBeDeletedAt).diff(dayjs.utc(), 'days') })}</AlertTitle>
          {t(`deletionReason.${brute.deletionReason}`, { days: dayjs.utc(brute.willBeDeletedAt).diff(dayjs.utc(), 'days') })}
        </MuiAlert>
      )}
      <Box
        sx={{
          position: 'relative',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 1,
          width: '100%',
          maxWidth: '100%',
          boxSizing: 'border-box',
          mb: 2,
          px: 1.5,
          py: 1,
          borderRadius: 1.5,
          background: 'linear-gradient(180deg, #6E4726 0%, #4A2E17 100%)',
          border: '2.5px solid #2E1B0C',
          boxShadow: 'inset 0 1px 0 rgba(255, 224, 160, 0.25), 0 4px 8px rgba(30, 15, 5, 0.35)',
        }}
      >
        {/* Corner metallic rivets */}
        <Box sx={{
          position: 'absolute',
          top: 4,
          left: 4,
          width: 6,
          height: 6,
          borderRadius: '50%',
          bgcolor: '#C49A45',
          border: '1px solid #3A260E',
        }} />
        <Box sx={{
          position: 'absolute',
          top: 4,
          right: 4,
          width: 6,
          height: 6,
          borderRadius: '50%',
          bgcolor: '#C49A45',
          border: '1px solid #3A260E',
        }} />
        <Box sx={{
          position: 'absolute',
          bottom: 4,
          left: 4,
          width: 6,
          height: 6,
          borderRadius: '50%',
          bgcolor: '#C49A45',
          border: '1px solid #3A260E',
        }} />
        <Box sx={{
          position: 'absolute',
          bottom: 4,
          right: 4,
          width: 6,
          height: 6,
          borderRadius: '50%',
          bgcolor: '#C49A45',
          border: '1px solid #3A260E',
        }} />

        {/* LEVEL + XP */}
        <BruteLevelAndXP
          brute={brute}
          textProps={{ sx: { color: '#FFF8E7' } }}
          sx={{ pl: 0.5 }}
        />
        {/* RANKING */}
        {!brute.eventId && (
          <Box sx={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 0.5,
            pr: 0.5,
          }}>
            <Box component="img" sx={{
              width: 38,
              height: 38,
            }} src={`/images/rankings/lvl_${brute.ranking}.webp`} />
            <Box sx={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
            }}>
              <Text bold sx={{
                color: '#FFE082',
                textShadow: '0 1px 2px rgba(0,0,0,0.65)',
              }}>
                {t(`lvl_${brute.ranking as BruteRanking}`)}
              </Text>
              {brute.ascensions > 0 && (
                <Tooltip title={t('ascensions')}>
                  <Box sx={{
                    display: 'flex',
                    flexDirection: 'row',
                    marginLeft: 0.5,
                  }}>
                    <Text bold sx={{
                      color: '#FFE082',
                      pl: 0.25,
                    }}>
                      {`x${brute.ascensions}`}
                    </Text>
                    <Box component="img" sx={{
                      width: 16,
                      height: 16,
                    }} src="/images/ear.gif" />
                  </Box>
                </Tooltip>
              )}
            </Box>
          </Box>
        )}
      </Box>
      <BruteBodyAndStats brute={brute} sx={{ mb: 1 }} />
      {!authing && !user && (
        <FantasyButton
          color="success"
          onClick={login}
          sx={{ mt: 2 }}
        >
          {t('connect')}
        </FantasyButton>
      )}
      {owner && (renderArenaAction())}
      {/* TOURNAMENT */}
      {!smallScreen && !brute.eventId && (
        <CellTournament
          language={language}
        />
      )}
      {/* GLOBAL TOURNAMENT */}
      {!smallScreen && !brute.eventId && (
        <CellGlobalTournament sx={{ mt: 3 }} />
      )}
      {/* BRUTE SACRIFICE */}
      {owner
        && dayjs.utc().isAfter(dayjs.utc(brute.createdAt), 'day')
        && !!confirmSacrifice
        && (
          <FantasyButton
            color="error"
            onClick={confirmSacrifice}
            sx={{
              mt: 1,
            }}
          >
            {t('sacrifice')}
          </FantasyButton>
        )}
      {/* BRUTE RESET */}
      {owner && !!confirmReset && (
        <FantasyButton
          color="warning"
          onClick={confirmReset}
          sx={{
            mt: 2,
          }}
        >
          {t('reset')}
        </FantasyButton>
      )}
    </Box>
  );
};
