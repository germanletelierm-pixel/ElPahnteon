import {
  Box, Grid, IconButton, Paper, Tooltip, useMediaQuery, useTheme,
} from '@mui/material';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Page } from '../../components/Page';
import { StyledButton } from '../../components/StyledButton';
import { StyledInput } from '../../components/StyledInput';
import { FantasyButton } from '../../components/FantasyButton';
import { Text } from '../../components/Text';
import { AdSlot } from '../../pantheon/AdSlot';
import { LockOpen, Lock } from '@mui/icons-material';

export type HomeMobileViewProps = {
  changeName: (event: React.ChangeEvent<HTMLInputElement>) => void;
  name: string;
  changeAppearance: () => void;
  changeColors: () => void;
  createBrute: () => void;
  character: React.JSX.Element;
  fixBruteAppearance: boolean;
  setFixBruteAppearance: React.Dispatch<React.SetStateAction<boolean>>;
  eventToggle: React.ReactNode;
  isLoggedIn: boolean;
  onLogin: () => void;
}

export const HomeMobileView = ({
  changeName,
  name,
  changeAppearance,
  changeColors,
  createBrute,
  character,
  fixBruteAppearance,
  setFixBruteAppearance,
  eventToggle,
  isLoggedIn,
  onLogin,
}: HomeMobileViewProps) => {
  const { t } = useTranslation('home');
  const theme = useTheme();
  const isSx = useMediaQuery(theme.breakpoints.only('xs'));

  const adverts = (
    <Box sx={{ mt: !isSx ? 4 : 1 }}>
      <AdSlot placement="home" />
    </Box>
  );

  return (
    <Page>
      <Grid container spacing={1}>
        {/* FIRST TEXT */}
        <Grid item xs={12} sm={6}>
          <Paper sx={{ bgcolor: 'background.paperLight' }}>
            <Text h4 bold typo="handwritten" color="secondary">{t('heroTitle')}</Text>
            <Text bold color="text.primary">{t('heroBody')}</Text>
          </Paper>
          {!isSx && adverts}
        </Grid>
        {/* CHARACTER CREATION */}
        <Grid item xs={12} sm={6}>
          <Paper sx={{
            bgcolor: 'background.paperLight',
            height: isSx ? null : `calc(100% - ${theme.spacing(4)})`,
          }}>
            {/* CREATION HEADER */}
            <Grid container>
              <Grid item xs={6}>
                <Text sx={{
                  typography: 'Pixelized',
                  fontSize: 7,
                }} color="secondary">{t('chooseName')}</Text>
              </Grid>
              <Grid item xs={6}>
                <Box component="img" src="/images/creation/arrow.png" />
              </Grid>
            </Grid>
            {/* NAME INPUT */}
            <Box sx={{
              width: 202,
              mx: 'auto',
            }}>
              <StyledInput
                onChange={changeName}
                value={name}
                sx={{ mx: 'auto' }}
              />
              <Tooltip title={fixBruteAppearance
                ? t('unlockBruteAppearance')
                : t('lockBruteAppearance')}
              >
                <IconButton onClick={() => setFixBruteAppearance((prev) => !prev)} size="small" sx={{
                  float: 'right',
                  mt: 1,
                }}>
                  {fixBruteAppearance ? <Lock /> : <LockOpen />}
                </IconButton>
              </Tooltip>
              {eventToggle}
              {/* CHARACTER */}
              {character}
              {/* CUSTOMIZATION BUTTONS */}
              <Box sx={{
                display: 'flex',
                justifyContent: 'space-between',
              }}>
                <Tooltip title={t('changeAppearance')}>
                  <StyledButton
                    onClick={changeAppearance}
                    image="/images/creation/bodyType.svg"
                    swapImage={false}
                    sx={{
                      width: 89,
                      height: 89,
                      mt: -9.5,
                    }}
                  />
                </Tooltip>
                <Tooltip title={t('changeColors')}>
                  <StyledButton
                    onClick={changeColors}
                    image="/images/creation/color.svg"
                    swapImage={false}
                    sx={{
                      width: 89,
                      height: 89,
                      mt: -9.5,
                    }}
                  />
                </Tooltip>
              </Box>
            </Box>
            {/* VALIDATION */}
            <Box sx={{ textAlign: 'center' }}>
              <StyledButton
                image="/images/button.gif"
                imageHover="/images/button-hover.gif"
                shadow={false}
                contrast={false}
                onClick={createBrute}
                sx={{
                  fontVariant: 'small-caps',
                  m: '0 auto',
                  mt: 2,
                  height: 56,
                  width: 246,
                }}
              >
                {t('validate')}
              </StyledButton>
              {!isLoggedIn && (
                <FantasyButton
                  color="success"
                  onClick={onLogin}
                  sx={{ mt: 2 }}
                >
                  {t('connect')}
                </FantasyButton>
              )}
            </Box>
          </Paper>
        </Grid>
        {isSx && adverts}
      </Grid>
    </Page>
  );
};
