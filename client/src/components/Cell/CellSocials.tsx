import {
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

  return brute && (
    <Paper sx={{
      position: 'relative',
      overflow: 'visible',
      p: division ? 1.5 : undefined,
      background: division ? division.headerGradient : undefined,
      border: division ? `2.5px solid ${division.frameBorder}` : undefined,
      boxShadow: division
        ? `0 6px 18px ${division.accentGlow}, inset 0 1px 0 rgba(255,255,255,0.18)`
        : undefined,
      ...sx,
    }} {...rest}>
      <Grid container spacing={1.25} alignItems="center">
        <Grid item xs={smallScreen ? 12 : 6.5}>
          <Stack direction="row" spacing={1.25} alignItems="center">
            {division && (
              <Box
                component="img"
                src={division.shieldImage}
                alt={division.name[localeKey]}
                sx={{
                  width: smallScreen ? 52 : 66,
                  height: smallScreen ? 52 : 66,
                  objectFit: 'contain',
                  flexShrink: 0,
                  filter: `drop-shadow(0 4px 10px ${division.accentGlow})`,
                }}
              />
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
                    color: division ? '#FFF8E7' : undefined,
                    textShadow: division ? '0 2px 4px rgba(0,0,0,0.65)' : undefined,
                    lineHeight: 1.05,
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
                        p: 0.25,
                        color: division ? '#F6E7C1' : 'secondary.main',
                        textTransform: 'none',
                      }}
                    >
                      <Text
                        smallCaps
                        subtitle2
                        sx={{ color: division ? '#F6E7C1' : undefined }}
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
          sx={{ pr: owner && !smallScreen ? 11 : 0 }}
        >
          <Grid container spacing={0.65}>
            {!!brute.master && (
              <Grid item xs={6}>
                <Box sx={division ? {
                  px: 0.85,
                  py: 0.4,
                  borderRadius: 1,
                  bgcolor: 'rgba(15, 10, 5, 0.48)',
                  border: '1px solid rgba(255, 224, 130, 0.28)',
                } : undefined}>
                  <Text
                    bold
                    component="span"
                    sx={{ color: division ? '#FFE082' : 'secondary.main' }}
                  >
                    {t('master')}:{' '}
                  </Text>
                  <Text bold component="span">
                    <Link
                      to={`/${brute.master.name}/cell`}
                      sx={{ color: division ? '#FFF8E7' : undefined }}
                    >
                      {brute.master.name}
                    </Link>
                  </Text>
                </Box>
              </Grid>
            )}
            <Grid item xs={6}>
              <Tooltip title={t('rankingUpdatedDaily')}>
                <Box sx={division ? {
                  px: 0.85,
                  py: 0.4,
                  borderRadius: 1,
                  bgcolor: 'rgba(15, 10, 5, 0.48)',
                  border: '1px solid rgba(255, 224, 130, 0.28)',
                } : undefined}>
                  <Link to={`/${brute.name}/ranking/${brute.eventId ? -1 : brute.ranking}`}>
                    <Text
                      bold
                      component="span"
                      sx={{ color: division ? '#FFE082' : 'secondary.main' }}
                    >
                      {t('ranking')}:{' '}
                    </Text>
                    <Text bold component="span" sx={{ color: division ? '#FFF8E7' : undefined }}>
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
                <Box sx={division ? {
                  px: 0.85,
                  py: 0.4,
                  borderRadius: 1,
                  bgcolor: 'rgba(15, 10, 5, 0.48)',
                  border: '1px solid rgba(255, 224, 130, 0.28)',
                } : undefined}>
                  <Text
                    bold
                    component="span"
                    sx={{ color: division ? '#FFE082' : 'secondary.main' }}
                  >
                    {t('winrate')}:{' '}
                  </Text>
                  <Text bold component="span" sx={{ color: division ? '#FFF8E7' : undefined }}>
                    {getBruteWinrate(brute)}
                  </Text>
                </Box>
              </Tooltip>
            </Grid>
            <Grid item xs={6}>
              <Tooltip title={t('created', { date: dayjs.utc(brute.createdAt).format('LLL') })}>
                <Box sx={division ? {
                  px: 0.85,
                  py: 0.4,
                  borderRadius: 1,
                  bgcolor: 'rgba(15, 10, 5, 0.48)',
                  border: '1px solid rgba(255, 224, 130, 0.28)',
                } : undefined}>
                  <Text bold component="span" sx={{ color: division ? '#FFF8E7' : undefined }}>
                    <Today sx={{
                      verticalAlign: 'middle',
                      mr: 0.5,
                      fontSize: 16,
                      color: division ? '#FFE082' : 'secondary.main',
                    }} />
                    {dayjs.utc(brute.createdAt).fromNow()}
                  </Text>
                </Box>
              </Tooltip>
            </Grid>
            {!!brute.pupilsCount && (
              <Grid item xs={6}>
                <Box sx={division ? {
                  px: 0.85,
                  py: 0.4,
                  borderRadius: 1,
                  bgcolor: 'rgba(15, 10, 5, 0.48)',
                  border: '1px solid rgba(255, 224, 130, 0.28)',
                } : undefined}>
                  <Link to={`/${brute.name}/dojo`}>
                    <Text
                      bold
                      component="span"
                      sx={{ color: division ? '#FFE082' : 'secondary.main' }}
                    >
                      {t('pupils')}:{' '}
                    </Text>
                    <Text bold component="span" sx={{ color: division ? '#FFF8E7' : undefined }}>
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
