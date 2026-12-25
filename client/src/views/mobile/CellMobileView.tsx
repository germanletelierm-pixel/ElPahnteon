import { Lang, Log } from '@labrute/prisma';
import {
  GpsFixed, History, Policy, Shield,
} from '@mui/icons-material';
import {
  Box, Grid, IconButton, Paper, Tooltip, useMediaQuery, useTheme,
} from '@mui/material';
import dayjs from 'dayjs';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router';
import { CellClan } from '../../components/Cell/CellClan';
import { CellGlobalTournament } from '../../components/Cell/CellGlobalTournament';
import { CellLog } from '../../components/Cell/CellLog';
import { CellMain } from '../../components/Cell/CellMain';
import { CellPets } from '../../components/Cell/CellPets';
import { CellSkills } from '../../components/Cell/CellSkills';
import { CellSocials } from '../../components/Cell/CellSocials';
import { CellTournament } from '../../components/Cell/CellTournament';
import { CellWeapons } from '../../components/Cell/CellWeapons';
import { FantasyButton } from '../../components/FantasyButton';
import { Page } from '../../components/Page';
import { Text } from '../../components/Text';
import { useAuth } from '../../hooks/useAuth';
import { useBrute } from '../../hooks/useBrute';
import { AdSlot } from '../../pantheon/AdSlot';
import { BrutePlaqueButton } from '../../pantheon/BrutePlaqueButton';
import { CellDivineSkillsTray } from '../../pantheon/CellDivineSkillsTray';
import { CellColosseumActivities } from '../../pantheon/CellColosseumActivities';
import { WeekendEventBanner } from '../../pantheon/WeekendEventBanner';
import {
  keys, PANTHEON_MAX_BELT_WEAPONS, PantheonColosseumSummaryResponse,
} from '@labrute/core';

export type CellMobileViewProps = {
  logs: (Log & { currentBrute: { name: string } })[];
  language: Lang;
  confirmReport: () => void;
  confirmSacrifice: () => void;
  confirmReset: () => void;
  onOpenWeaponBelt: () => void;
  onOpenTrainingDummy: () => void;
  onOpenAltar: () => void;
  weaponBeltCount: number;
  colosseumSummary: PantheonColosseumSummaryResponse | null;
  onRefreshColosseum: () => void;
}

export const CellMobileView = ({
  logs,
  language,
  confirmReport,
  confirmSacrifice,
  confirmReset,
  onOpenWeaponBelt,
  onOpenTrainingDummy,
  onOpenAltar,
  weaponBeltCount,
  colosseumSummary,
  onRefreshColosseum,
}: CellMobileViewProps) => {
  const { t } = useTranslation('cell');
  const { brute, owner } = useBrute();
  const { user } = useAuth();
  const theme = useTheme();
  const isXs = useMediaQuery(theme.breakpoints.only('xs'));

  return brute && (
    <Page
      headerUrl={`/${brute.name}/cell`}
    >
      <WeekendEventBanner weekendEvent={colosseumSummary?.weekendEvent} />
      <Grid container spacing={1} alignItems="center">
        {/* BRUTE NAME + SOCIALS */}
        <Grid item xs={12} sm={6} order={isXs ? 1 : 0}>
          <CellSocials smallScreen />
        </Grid>
        <Grid item xs={12} sm={6} order={isXs ? 6 : 0} alignSelf="stretch">
          {/* REF LINK + CLAN */}
          <Paper sx={{
            bgcolor: 'background.paperLight',
            px: 0,
            py: 1,
            height: 'calc(100% - 32px)',
            display: 'flex',
            justifyContent: 'center',
            alignContent: 'center',
            flexDirection: 'column',
            textAlign: 'center',
          }}
          >
            <Tooltip title={t('refLink')}>
              <Text bold center>{`${window.location.origin}?ref=${brute.name}`}</Text>
            </Tooltip>
            {(owner || !!brute.clanId) && (
              <CellClan brute={brute} />
            )}
          </Paper>
        </Grid>
        <Grid item xs={12} sm={6} order={isXs ? 3 : 0} sx={{
          textAlign: 'center',
          px: 1,
          alignSelf: 'center',
        }}>
          <Box sx={{ mx: 1 }}>
            {/* WEAPONS */}
            <CellWeapons sx={{ width: 1 }} />
            {owner && (
              <Box sx={{
                display: 'flex',
                justifyContent: 'center',
                flexWrap: 'nowrap',
                gap: 1,
                my: 1,
              }}>
                <BrutePlaqueButton
                  variant="leather"
                  size="sm"
                  icon={<Shield sx={{ fontSize: 14 }} />}
                  onClick={onOpenWeaponBelt}
                  sx={{
                    flex: 1,
                    minWidth: 0,
                  }}
                >
                  {t('pantheon.hub.openWeaponsBtn', {
                    count: weaponBeltCount,
                    max: PANTHEON_MAX_BELT_WEAPONS,
                  })}
                </BrutePlaqueButton>
                <BrutePlaqueButton
                  variant="forge"
                  size="sm"
                  icon={<GpsFixed sx={{ fontSize: 14 }} />}
                  onClick={onOpenTrainingDummy}
                  sx={{
                    flex: 1,
                    minWidth: 0,
                  }}
                >
                  {t('pantheon.trainingDummyButton')}
                </BrutePlaqueButton>
              </Box>
            )}
            {/* SKILLS */}
            <CellSkills />
            {/* DIVINE SKILLS (PANTHEON) */}
            <CellDivineSkillsTray
              brute={brute}
              onOpenAltar={onOpenAltar}
            />
          </Box>
        </Grid>
        <Grid item xs={12} sm={6} order={isXs ? 2 : 0}>
          <Paper sx={{ bgcolor: 'background.paperLight' }}>
            {/* MAIN */}
            <CellMain
              language={language}
              smallScreen
            />
          </Paper>
          <Text
            smallCaps
            subtitle2
            center
            onClick={confirmReport}
            color={theme.palette.mode === 'dark' ? 'text.primary' : undefined}
            sx={{ cursor: 'pointer' }}
          >
            {t('report')}
          </Text>
          {user?.admin && (
            <Box sx={{
              display: 'flex',
              justifyContent: 'center',
            }}>
              <Tooltip title={t('adminPanel')}>
                <IconButton
                  component={RouterLink}
                  to={`/admin-panel/brute/${brute.name}`}
                  color="error"
                >
                  <Policy />
                </IconButton>
              </Tooltip>
            </Box>
          )}
        </Grid>
        <Grid item xs={12} sm={6} sx={{ textAlign: 'center' }} order={isXs ? 4 : 0}>
          {/* PETS OR PANTHEON BANNER */}
          {keys(brute.pets).length > 0 ? (
            <CellPets />
          ) : (
            <AdSlot placement="cell" />
          )}
        </Grid>
        {!brute.eventId && (
          <Grid item xs={12} sm={6} sx={{ textAlign: 'center' }} order={isXs ? 5 : 0}>
            {/* TOURNAMENT */}
            <CellTournament
              language={language}
            />
          </Grid>
        )}
        <Grid item xs={12} sm={6} sx={{ textAlign: 'center' }} order={isXs ? 6 : 0}>
          {/* GLOBAL TOURNAMENT */}
          <CellGlobalTournament />
        </Grid>
      </Grid>
      {/* LOGS */}
      <CellColosseumActivities
        brute={brute}
        isOwner={Boolean(owner)}
        summary={colosseumSummary}
        onRefresh={onRefreshColosseum}
      />
      {!!logs.length && (
        <Paper
          sx={{
            bgcolor: 'background.paperLight',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          {logs.map((log) => <CellLog key={log.id} log={log} />)}
        </Paper>
      )}
      <Box sx={{
        display: 'flex',
        justifyContent: 'center',
      }}>
        <FantasyButton to={`/${brute.name}/tournaments`} color="secondary" sx={{ m: 1 }}>
          <History sx={{
            verticalAlign: 'middle',
            mr: 1,
          }} />
          {t('tournaments')}
        </FantasyButton>
      </Box>
      <Box sx={{
        display: 'flex',
        justifyContent: 'center',
      }}>
        <FantasyButton to={`/${brute.name}/event/history`} color="primary" sx={{ m: 1 }}>
          <History sx={{
            verticalAlign: 'middle',
            mr: 1,
          }} />
          {t('eventHistory')}
        </FantasyButton>
      </Box>
      {/* BRUTE SACRIFICE */}
      {owner
        && dayjs.utc().isAfter(dayjs.utc(brute.createdAt), 'day')
        && (
          <Box sx={{
            display: 'flex',
            justifyContent: 'center',
          }}>
            <FantasyButton
              color="error"
              onClick={confirmSacrifice}
              sx={{
                mt: 1,
              }}
            >
              {t('sacrifice')}
            </FantasyButton>
          </Box>
        )}
      {/* BRUTE RESET */}
      {owner && (
        <Box sx={{
          display: 'flex',
          justifyContent: 'center',
        }}>
          <FantasyButton
            color="warning"
            onClick={confirmReset}
            sx={{
              mt: 2,
            }}
          >
            {t('reset')}
          </FantasyButton>
        </Box>
      )}
    </Page>
  );
};
