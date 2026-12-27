import {
  getPantheonPanelSkin,
  getPantheonRankedDivision,
  getPantheonTitleById,
} from '@labrute/core';
import {
  AccountTree, BookmarkAdd, BookmarkRemove, CopyAll, EmojiEvents, MilitaryTech, Palette,
  Person, SmartToy, Today,
} from '@mui/icons-material';
import {
  Box, Button, Chip, Grid, IconButton, Paper, PaperProps, Stack, Tooltip,
} from '@mui/material';
import dayjs from 'dayjs';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router';
import { useAlert } from '../../hooks/useAlert';
import { useAuth } from '../../hooks/useAuth';
import { useBrute } from '../../hooks/useBrute';
import { useLanguage } from '../../hooks/useLanguage';
import { getBruteWinrate } from '../../utils/getBruteWinrate';
import { ActivityStatus } from '../ActivityStatus';
import { Link } from '../Link';
import { Text } from '../Text';
import { useServer } from '../../hooks/useServer';
import { catchError } from '../../utils/catchError';
import { getCachedRanking, setCachedRanking } from '../../utils/cache';
import { DojoRankIcon } from '../Brute/DojoRankIcon';

export interface CellSocialsProps extends PaperProps {
  smallScreen?: boolean;
}

export const CellSocials = ({
  smallScreen,
  sx,
  ...rest
}: CellSocialsProps) => {
  const { brute, owner } = useBrute();
  const { user, updateData } = useAuth();
  const { language } = useLanguage();
  const localeKey = language === 'es' ? 'es' : 'en';
  const { t } = useTranslation();
  const Alert = useAlert();
  const Server = useServer();

  const [ranking, setRanking] = useState<number | null>(null);

  // Fetch ranking if not fresh
  useEffect(() => {
    if (!brute?.name) {
      return;
    }

    if (getCachedRanking(brute.name) !== null) {
      setRanking(getCachedRanking(brute.name));

      return;
    }

    Server.Brute.getRanking(brute.name)
      .then((data) => {
        setRanking(data.ranking);

        // Cache ranking in client for the day
        setCachedRanking(brute.name, data.ranking);
      })
      .catch((error) => catchError(Alert, error));
  }, [brute?.name, Server.Brute, Alert, updateData, ranking]);

  const isFollowing = user?.following.some((following) => following.id === brute?.id);

  const copyUserId = () => {
    if (!brute) {
      return;
    }

    if (brute.userId) {
      navigator.clipboard.writeText(brute.userId).then(() => {
        Alert.open('success', t('userIdCopied'));
      }).catch(() => { });
    }
  };

  // Toggle follow
  const toggleFollow = async () => {
    if (!brute) {
      return;
    }

    try {
      await Server.User.toggleFollow(brute.id);
      Alert.open('success', isFollowing ? t('unfollowed') : t('followed'));
      updateData((prev) => (prev ? {
        ...prev,
        following: isFollowing
          ? prev.following.filter((following) => following.id !== brute.id)
          : prev.following.concat({ id: brute.id }),
      } : null));
    } catch (error) {
      catchError(Alert, error);
    }
  };

  const division = !brute?.eventId
    ? getPantheonRankedDivision(brute?.rankedRating ?? 1000)
    : null;

  const activeTitle = !brute?.eventId
    ? getPantheonTitleById(brute?.equippedTitle)
    : null;

  const panelSkin = getPantheonPanelSkin(user?.activePanelSkin ?? brute?.user?.activePanelSkin);

  return brute && (
    <Paper sx={{
      position: 'relative',
      overflow: 'visible',
      p: 1.5,
      borderRadius: 1.5,
      backgroundImage: `url(${panelSkin.headerBannerImage})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      bgcolor: panelSkin.palette.headerBannerBg,
      border: `2.5px solid ${panelSkin.palette.headerBannerBorder}`,
      boxShadow: '0 6px 14px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255,255,255,0.2)',
      ...sx,
    }} {...rest}>
      <Grid container spacing={1.25} alignItems="center">
        <Grid item xs={smallScreen ? 12 : 6.5}>
          <Stack direction="row" spacing={1.25} alignItems="center">
            {division && (
              <Box
                sx={{
                  width: smallScreen ? 58 : 74,
                  height: smallScreen ? 58 : 74,
                  borderRadius: '50%',
                  flexShrink: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  bgcolor: panelSkin.palette.headerAccentBg,
                  border: `3px solid ${panelSkin.palette.headerStatBorder}`,
                  boxShadow: `0 4px 10px ${division.accentGlow}`,
                }}
              >
                <Box
                  component="img"
                  src={division.shieldImage}
                  alt={division.name[localeKey]}
                  sx={{
                    width: smallScreen ? 46 : 58,
                    height: smallScreen ? 46 : 58,
                    objectFit: 'contain',
                  }}
                />
              </Box>
            )}
            <Box sx={{ minWidth: 0 }}>
              <Stack direction="row" spacing={0.5} alignItems="center" flexWrap="wrap">
                {/* No achievements for bots */}
                {brute.userId && (
                  <Tooltip title={t('achievements')}>
                    <Link
                      to={`/${brute.name}/achievements`}
                      sx={{ display: 'inline-flex' }}
                    >
                      <MilitaryTech sx={{ color: division ? '#FFD54F' : 'warning.main' }} />
                    </Link>
                  </Tooltip>
                )}
                {/* No destiny for bots */}
                {brute.userId ? (
                  <Tooltip title={`${t('destinyOf')} ${brute.name}`}>
                    <Link
                      to={`/${brute.name}/destiny`}
                      sx={{ display: 'inline-flex' }}
                    >
                      <AccountTree sx={{ color: division ? '#A5D6A7' : 'success.main' }} />
                    </Link>
                  </Tooltip>
                ) : (
                  <Tooltip title={t('bot')}>
                    <SmartToy sx={{ color: '#FFD54F' }} />
                  </Tooltip>
                )}
                <Text
                  h2
                  smallCaps
                  sx={{
                    display: 'inline-block',
                    px: 1,
                    py: 0.15,
                    borderRadius: 0.75,
                    bgcolor: panelSkin.palette.headerBannerBg,
                    color: panelSkin.palette.headerTitleColor,
                    border: `1.5px solid ${panelSkin.palette.headerBannerBorder}`,
                    textShadow: panelSkin.palette.headerTitleShadow,
                    lineHeight: 1.08,
                  }}
                >
                  {brute.name}
                </Text>
              </Stack>

              {division && (
                <Stack
                  direction="row"
                  spacing={0.6}
                  flexWrap="wrap"
                  useFlexGap
                  alignItems="center"
                  sx={{ mt: 0.4 }}
                >
                  <Chip
                    size="small"
                    icon={<EmojiEvents sx={{
                      fontSize: '13px !important',
                      color: `${division.color} !important`,
                    }} />}
                    label={`${division.name[localeKey]} · ${brute.rankedRating ?? 1000}`}
                    sx={{
                      height: 21,
                      fontSize: 11,
                      fontWeight: 900,
                      bgcolor: division.bgColor,
                      color: division.color,
                      border: `1.5px solid ${division.frameBorder}`,
                    }}
                  />
                  {activeTitle && (
                    <Tooltip title={activeTitle.bonusSummary[localeKey]}>
                      <Chip
                        size="small"
                        label={activeTitle.name[localeKey]}
                        sx={{
                          height: 21,
                          fontSize: 10.5,
                          fontWeight: 800,
                          bgcolor: activeTitle.badgeColor,
                          color: '#FFF8E7',
                          border: '1px solid #FFE082',
                        }}
                      />
                    </Tooltip>
                  )}
                </Stack>
              )}

              <Box sx={{ mt: 0.35 }}>
                {brute.user && (
                  <>
                    {user?.moderator && (
                      <Tooltip title={t('copyUserId')}>
                        <IconButton size="small" onClick={copyUserId} sx={{ p: 0.25 }}>
                          <CopyAll sx={{ color: division ? '#FFE082' : 'primary.main' }} />
                        </IconButton>
                      </Tooltip>
                    )}
                    <Button
                      component={RouterLink}
                      to={`/user/${brute.user.id}`}
                      size="small"
                      startIcon={<Person fontSize="small" />}
                      sx={{
                        px: 0.65,
                        py: 0.2,
                        bgcolor: panelSkin.palette.headerAccentBg,
                        color: panelSkin.palette.headerAccentColor,
                        border: `1px solid ${panelSkin.palette.headerBannerBorder}`,
                        textTransform: 'none',
                      }}
                    >
                      <Text
                        smallCaps
                        subtitle2
                        sx={{ color: panelSkin.palette.headerAccentColor }}
                      >
                        {brute.user.name}
                      </Text>
                      <ActivityStatus user={brute.user} sx={{
                        fontSize: 10,
                        ml: 0.5,
                      }} />
                    </Button>
                  </>
                )}
              </Box>
            </Box>
          </Stack>
        </Grid>
        <Grid
          item
          xs={smallScreen ? 12 : 5.5}
          sx={{ pr: owner && !smallScreen ? 9.5 : 0 }}
        >
          <Grid container spacing={0.5}>
            {!!brute.master && (
              <Grid item xs={6}>
                <Box sx={{
                  px: 0.85,
                  py: 0.4,
                  borderRadius: 1,
                  bgcolor: panelSkin.palette.headerStatBg,
                  border: `1.5px solid ${panelSkin.palette.headerStatBorder}`,
                }}>
                  <Text
                    bold
                    component="span"
                    sx={{ color: panelSkin.palette.headerStatLabel }}
                  >
                    {t('master')}:{' '}
                  </Text>
                  <Text bold component="span">
                    <Link
                      to={`/${brute.master.name}/cell`}
                      sx={{ color: panelSkin.palette.headerStatValue }}
                    >
                      {brute.master.name}
                    </Link>
                  </Text>
                </Box>
              </Grid>
            )}
            <Grid item xs={6}>
              <Tooltip title={t('rankingUpdatedDaily')}>
                <Box sx={{
                  px: 0.7,
                  py: 0.35,
                  borderRadius: 1,
                  bgcolor: panelSkin.palette.headerStatBg,
                  border: `1.5px solid ${panelSkin.palette.headerStatBorder}`,
                  overflow: 'hidden',
                }}>
                  <Link
                    to={`/${brute.name}/ranking/${brute.eventId ? -1 : brute.ranking}`}
                    sx={{
                      display: 'block',
                      fontSize: 12,
                      lineHeight: 1.25,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    <Text
                      bold
                      component="span"
                      sx={{
                        color: panelSkin.palette.headerStatLabel,
                        fontSize: 11.5,
                      }}
                    >
                      {t('ranking')}:{' '}
                    </Text>
                    <Text
                      bold
                      component="span"
                      sx={{
                        color: panelSkin.palette.headerStatValue,
                        fontSize: 12,
                      }}
                    >
                      {ranking || 'NA'}
                    </Text>
                  </Link>
                </Box>
              </Tooltip>
            </Grid>
            <Grid item xs={6}>
              <Tooltip title={t('wins-losses', {
                wins: brute.victories,
                losses: brute.losses,
              })}>
                <Box sx={{
                  px: 0.85,
                  py: 0.4,
                  borderRadius: 1,
                  bgcolor: panelSkin.palette.headerStatBg,
                  border: `1.5px solid ${panelSkin.palette.headerStatBorder}`,
                }}>
                  <Text
                    bold
                    component="span"
                    sx={{ color: panelSkin.palette.headerStatLabel }}
                  >
                    {t('winrate')}:{' '}
                  </Text>
                  <Text bold component="span" sx={{ color: panelSkin.palette.headerStatValue }}>
                    {getBruteWinrate(brute)}
                  </Text>
                </Box>
              </Tooltip>
            </Grid>
            <Grid item xs={6}>
              <Tooltip title={t('created', { date: dayjs.utc(brute.createdAt).format('LLL') })}>
                <Box sx={{
                  px: 0.85,
                  py: 0.4,
                  borderRadius: 1,
                  bgcolor: panelSkin.palette.headerStatBg,
                  border: `1.5px solid ${panelSkin.palette.headerStatBorder}`,
                }}>
                  <Text bold component="span" sx={{ color: panelSkin.palette.headerStatValue }}>
                    <Today sx={{
                      verticalAlign: 'middle',
                      mr: 0.5,
                      fontSize: 16,
                      color: panelSkin.palette.headerStatLabel,
                    }} />
                    {dayjs.utc(brute.createdAt).fromNow()}
                  </Text>
                </Box>
              </Tooltip>
            </Grid>
            {!!brute.pupilsCount && (
              <Grid item xs={6}>
                <Box sx={{
                  px: 0.85,
                  py: 0.4,
                  borderRadius: 1,
                  bgcolor: panelSkin.palette.headerStatBg,
                  border: `1.5px solid ${panelSkin.palette.headerStatBorder}`,
                }}>
                  <Link to={`/${brute.name}/dojo`}>
                    <Text
                      bold
                      component="span"
                      sx={{ color: panelSkin.palette.headerStatLabel }}
                    >
                      {t('pupils')}:{' '}
                    </Text>
                    <Text bold component="span" sx={{ color: panelSkin.palette.headerStatValue }}>
                      {brute.pupilsCount}
                    </Text>
                    <DojoRankIcon pupilsCount={brute.pupilsCount} sx={{ ml: 0.5 }} />
                  </Link>
                </Box>
              </Grid>
            )}
          </Grid>
        </Grid>
      </Grid>
      {/* OWNER QUICK THEME PICKER */}
      {owner && (
        <Tooltip title={t('pantheon.themes.title')}>
          <Button
            size="small"
            startIcon={<Palette sx={{ fontSize: 14 }} />}
            onClick={() => window.dispatchEvent(new window.Event('pantheon-open-themes'))}
            sx={{
              position: 'absolute',
              top: 4,
              right: 6,
              minWidth: 'auto',
              px: 1,
              py: 0.25,
              fontSize: 11,
              fontWeight: 800,
              color: '#5C3A21',
              bgcolor: '#F6E7C1',
              border: '1.5px solid #8C6239',
              textTransform: 'none',
              '&:hover': { bgcolor: '#EAD39C' },
            }}
          >
            {t('pantheon.themes.button')}
          </Button>
        </Tooltip>
      )}
      {/* FOLLOW BUTTON */}
      {user && brute.userId !== user.id && (
        <Tooltip title={isFollowing ? t('unfollow') : t('follow')}>
          <IconButton
            sx={{
              position: 'absolute',
              top: 0,
              right: 0,
            }}
            size="small"
            onClick={toggleFollow}
          >
            {isFollowing ? <BookmarkRemove color="error" /> : <BookmarkAdd color="success" />}
          </IconButton>
        </Tooltip>
      )}
    </Paper>
  );
};
