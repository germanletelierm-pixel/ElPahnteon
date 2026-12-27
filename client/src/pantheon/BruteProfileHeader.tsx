import {
  getPantheonPanelSkin,
  getPantheonRankedDivision,
  getPantheonTitleById,
} from '@labrute/core';
import {
  AccountTree,
  BookmarkAdd,
  BookmarkRemove,
  Check,
  ContentCopy,
  EmojiEvents,
  Groups,
  MilitaryTech,
  Palette,
  Person,
  SmartToy,
} from '@mui/icons-material';
import {
  Box, Button, Chip, IconButton, Tooltip,
} from '@mui/material';
import dayjs from 'dayjs';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router';
import { ActivityStatus } from '../components/ActivityStatus';
import { Link } from '../components/Link';
import { Text } from '../components/Text';
import { useAlert } from '../hooks/useAlert';
import { useAuth } from '../hooks/useAuth';
import { useBrute } from '../hooks/useBrute';
import { useLanguage } from '../hooks/useLanguage';
import { useServer } from '../hooks/useServer';
import { getCachedRanking, setCachedRanking } from '../utils/cache';
import { catchError } from '../utils/catchError';
import { getBruteWinrate } from '../utils/getBruteWinrate';

const formatShortActivity = (
  createdAt: Date | string,
  t: (key: string, opts?: Record<string, string>) => string,
): string => {
  const now = dayjs.utc();
  const then = dayjs.utc(createdAt);
  const diffDays = Math.max(0, now.diff(then, 'day'));

  if (diffDays === 0) {
    const diffHours = Math.max(0, now.diff(then, 'hour'));

    if (diffHours === 0) {
      return t('pantheon.header.today');
    }

    return t('pantheon.header.agoShort', { val: `${diffHours}h` });
  }

  if (diffDays < 30) {
    return t('pantheon.header.agoShort', { val: `${diffDays}d` });
  }

  const diffMonths = Math.max(1, now.diff(then, 'month'));

  if (diffMonths < 12) {
    return t('pantheon.header.agoShort', { val: `${diffMonths}m` });
  }

  return t('pantheon.header.agoShort', { val: `${Math.max(1, now.diff(then, 'year'))}y` });
};

/**
 * Shared handcrafted profile header displayed at the exact same width and height
 * above both CellView and ArenaView (inspired by the wood & iron banner reference).
 * Built with strict CSS Grid tracks — zero negative margins, zero absolute overlap.
 */
export const BruteProfileHeader = () => {
  const { brute, owner } = useBrute();
  const { user, updateData } = useAuth();
  const { language } = useLanguage();
  const localeKey = language === 'es' ? 'es' : 'en';
  const { t } = useTranslation();
  const Alert = useAlert();
  const Server = useServer();

  const [ranking, setRanking] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!brute?.name) {
      return;
    }

    const cached = getCachedRanking(brute.name);

    if (cached !== null) {
      setRanking(cached);

      return;
    }

    Server.Brute.getRanking(brute.name)
      .then((data) => {
        setRanking(data.ranking);
        setCachedRanking(brute.name, data.ranking);
      })
      .catch((error) => catchError(Alert, error));
  }, [Alert, Server.Brute, brute?.name]);

  if (!brute) {
    return null;
  }

  const panelSkin = getPantheonPanelSkin(user?.activePanelSkin ?? brute.user?.activePanelSkin);
  const isMarble = panelSkin.id === 'olympus_marble';

  const division = !brute.eventId
    ? getPantheonRankedDivision(brute.rankedRating ?? 1000)
    : null;

  const activeTitle = !brute.eventId
    ? getPantheonTitleById(brute.equippedTitle)
    : null;

  const isFollowing = user?.following.some((following) => following.id === brute.id);
  const showClan = (Boolean(owner) || Boolean(brute.clanId)) && !brute.eventId;
  const refQuery = `ref=${brute.name}`;
  const fullRefUrl = `${window.location.origin}?${refQuery}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(fullRefUrl)
      .then(() => {
        setCopied(true);
        Alert.open('success', t('pantheon.recruit.copied'));
        setTimeout(() => setCopied(false), 1800);
      })
      .catch(() => {
        Alert.open('info', fullRefUrl);
      });
  };

  const toggleFollow = async () => {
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

  const moduleSurfaceSx = {
    boxSizing: 'border-box' as const,
    borderRadius: '10px',
    backgroundImage: `url(${panelSkin.headerBannerImage})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    bgcolor: panelSkin.palette.headerBannerBg,
    border: `3px solid ${panelSkin.palette.headerBannerBorder}`,
    boxShadow: '0 6px 16px rgba(15, 8, 2, 0.36), inset 0 1px 0 rgba(255,255,255,0.22)',
  };

  const statCardSx = {
    boxSizing: 'border-box' as const,
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 0,
    minHeight: 54,
    px: 0.75,
    py: 0.55,
    borderRadius: '7px',
    bgcolor: panelSkin.palette.headerStatBg,
    border: `2px solid ${panelSkin.palette.headerStatBorder}`,
    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.65), 0 2px 4px rgba(0,0,0,0.28)',
    textAlign: 'center' as const,
  };

  const statLabelSx = {
    fontSize: 10,
    fontWeight: 900,
    lineHeight: 1.15,
    letterSpacing: '0.03em',
    textTransform: 'uppercase' as const,
    color: panelSkin.palette.headerStatLabel,
    whiteSpace: 'nowrap' as const,
  };

  const statValueSx = {
    fontSize: 14.5,
    fontWeight: 900,
    lineHeight: 1.25,
    color: panelSkin.palette.headerStatValue,
    whiteSpace: 'nowrap' as const,
    mt: 0.15,
  };

  return (
    <Box
      component="section"
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: 'minmax(0, 1fr)',
          md: 'minmax(0, 1fr) 298px',
        },
        gap: '12px',
        alignItems: 'stretch',
        width: '100%',
        mb: '12px',
        boxSizing: 'border-box',
      }}
    >
      {/* LEFT MODULE (~70%): Warrior Banner */}
      <Box
        sx={{
          ...moduleSurfaceSx,
          display: 'grid',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            lg: 'auto minmax(0, 1fr) 336px',
          },
          gap: '12px',
          alignItems: 'center',
          px: 1.5,
          py: 1.25,
          minWidth: 0,
        }}
      >
        {/* 1. Ranked Shield Socket */}
        <Box
          sx={{
            width: 82,
            height: 82,
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            justifySelf: {
              xs: 'center',
              lg: 'start',
            },
            bgcolor: isMarble ? '#142E54' : '#3C2716',
            border: `3.5px solid ${division ? division.frameBorder : panelSkin.palette.headerStatBorder}`,
            boxShadow: division
              ? `0 0 12px ${division.accentGlow}, inset 0 2px 6px rgba(0,0,0,0.6)`
              : 'inset 0 2px 6px rgba(0,0,0,0.6)',
          }}
        >
          {division ? (
            <Box
              component="img"
              src={division.shieldImage}
              alt={division.name[localeKey]}
              sx={{
                width: 68,
                height: 68,
                objectFit: 'contain',
                filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.5))',
              }}
            />
          ) : (
            <EmojiEvents sx={{
              fontSize: 40,
              color: '#FFD54F',
            }} />
          )}
        </Box>

        {/* 2. Brute Nameplate, Ranked Ribbon & Owner Pill */}
        <Box sx={{
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: 0.65,
        }}>
          {/* Name parchment strip + small medal icons */}
          <Box sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.75,
            minWidth: 0,
            flexWrap: 'wrap',
          }}>
            <Box
              sx={{
                px: 1.25,
                py: 0.25,
                borderRadius: '6px',
                bgcolor: isMarble ? 'rgba(255, 252, 242, 0.96)' : '#F5E4BE',
                border: `2px solid ${isMarble ? '#C9A23F' : '#5C3A21'}`,
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.75), 0 2px 4px rgba(0,0,0,0.28)',
                maxWidth: '100%',
              }}
            >
              <Text
                h2
                smallCaps
                sx={{
                  fontSize: {
                    xs: 18,
                    sm: 21,
                  },
                  fontWeight: 900,
                  lineHeight: 1.1,
                  color: isMarble ? '#132B4C' : '#2B180E',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {brute.name}
              </Text>
            </Box>
            {brute.userId ? (
              <>
                <Tooltip title={t('achievements')}>
                  <Link to={`/${brute.name}/achievements`} sx={{ display: 'inline-flex' }}>
                    <MilitaryTech sx={{
                      fontSize: 20,
                      color: '#FFD54F',
                      filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.7))',
                    }} />
                  </Link>
                </Tooltip>
                <Tooltip title={`${t('destinyOf')} ${brute.name}`}>
                  <Link to={`/${brute.name}/destiny`} sx={{ display: 'inline-flex' }}>
                    <AccountTree sx={{
                      fontSize: 18,
                      color: '#A5D6A7',
                      filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.7))',
                    }} />
                  </Link>
                </Tooltip>
              </>
            ) : (
              <Tooltip title={t('bot')}>
                <SmartToy sx={{
                  fontSize: 19,
                  color: '#FFD54F',
                }} />
              </Tooltip>
            )}
          </Box>

          {/* Ranked ribbon + active Title */}
          {division && (
            <Box sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.65,
              flexWrap: 'wrap',
            }}>
              <Chip
                size="small"
                icon={<EmojiEvents sx={{
                  fontSize: '13px !important',
                  color: `${division.color} !important`,
                }} />}
                label={`${division.name[localeKey]} · ${brute.rankedRating ?? 1000}`}
                sx={{
                  height: 22,
                  fontSize: 11.5,
                  fontWeight: 900,
                  bgcolor: division.bgColor,
                  color: division.color,
                  border: `1.5px solid ${division.frameBorder}`,
                  boxShadow: '0 2px 4px rgba(0,0,0,0.3)',
                }}
              />
              {activeTitle && (
                <Tooltip title={activeTitle.bonusSummary[localeKey]}>
                  <Chip
                    size="small"
                    label={activeTitle.name[localeKey]}
                    sx={{
                      height: 22,
                      fontSize: 11,
                      fontWeight: 800,
                      bgcolor: activeTitle.badgeColor,
                      color: '#FFF8E7',
                      border: '1px solid #FFE082',
                    }}
                  />
                </Tooltip>
              )}
            </Box>
          )}

          {/* Owner pill & visitor follow */}
          <Box sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.75,
            flexWrap: 'wrap',
          }}>
            {brute.user && (
              <Button
                component={RouterLink}
                to={`/user/${brute.user.id}`}
                size="small"
                startIcon={<Person sx={{ fontSize: '14px !important' }} />}
                sx={{
                  minHeight: 22,
                  py: 0.15,
                  px: 0.85,
                  borderRadius: '5px',
                  bgcolor: panelSkin.palette.headerAccentBg,
                  color: panelSkin.palette.headerAccentColor,
                  border: `1px solid ${panelSkin.palette.headerBannerBorder}`,
                  textTransform: 'uppercase',
                  fontSize: 11,
                  fontWeight: 900,
                  '&:hover': {
                    bgcolor: isMarble ? '#1E467A' : '#5E3B1E',
                  },
                }}
              >
                {brute.user.name}
                <ActivityStatus user={brute.user} sx={{
                  fontSize: 9,
                  ml: 0.6,
                }} />
              </Button>
            )}
            {user && brute.userId !== user.id && (
              <Tooltip title={isFollowing ? t('unfollow') : t('follow')}>
                <IconButton
                  size="small"
                  onClick={() => {
                    void toggleFollow();
                  }}
                  sx={{
                    p: 0.35,
                    bgcolor: panelSkin.palette.headerStatBg,
                    border: `1px solid ${panelSkin.palette.headerStatBorder}`,
                  }}
                >
                  {isFollowing
                    ? <BookmarkRemove fontSize="small" color="error" />
                    : <BookmarkAdd fontSize="small" color="success" />}
                </IconButton>
              </Tooltip>
            )}
          </Box>
        </Box>

        {/* 3. Right Stack: Temas button + Single uniform horizontal row of 3 parchment stat cards */}
        <Box sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          minWidth: 0,
          width: '100%',
        }}>
          <Box sx={{
            display: 'flex',
            justifyContent: 'flex-end',
            minHeight: 24,
          }}>
            {owner && (
              <Tooltip title={t('pantheon.themes.title')}>
                <Button
                  size="small"
                  startIcon={<Palette sx={{ fontSize: '14px !important' }} />}
                  onClick={() => window.dispatchEvent(new window.Event('pantheon-open-themes'))}
                  sx={{
                    py: 0.25,
                    px: 1.25,
                    fontSize: 11.5,
                    fontWeight: 900,
                    color: panelSkin.palette.recruitTitleColor,
                    bgcolor: panelSkin.palette.recruitTitleBg,
                    border: `1.5px solid ${panelSkin.palette.headerBannerBorder}`,
                    borderRadius: '6px',
                    textTransform: 'none',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.32)',
                    '&:hover': {
                      opacity: 0.92,
                      bgcolor: panelSkin.palette.recruitTitleBg,
                    },
                  }}
                >
                  {t('pantheon.themes.button')}
                </Button>
              </Tooltip>
            )}
          </Box>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: '8px',
              width: '100%',
            }}
          >
            {/* Card 1: Ranking */}
            <Tooltip title={t('rankingUpdatedDaily')}>
              <Link
                to={`/${brute.name}/ranking/${brute.eventId ? -1 : brute.ranking}`}
                sx={{
                  textDecoration: 'none',
                  minWidth: 0,
                }}
              >
                <Box sx={statCardSx}>
                  <Box component="span" sx={statLabelSx}>
                    {t('pantheon.header.ranking')}
                  </Box>
                  <Box component="span" sx={statValueSx}>
                    {ranking ? `#${ranking}` : 'NA'}
                  </Box>
                </Box>
              </Link>
            </Tooltip>

            {/* Card 2: Winrate */}
            <Tooltip title={t('wins-losses', {
              wins: brute.victories,
              losses: brute.losses,
            })}>
              <Box sx={statCardSx}>
                <Box component="span" sx={statLabelSx}>
                  {t('pantheon.header.winrate')}
                </Box>
                <Box component="span" sx={statValueSx}>
                  {getBruteWinrate(brute)}
                </Box>
              </Box>
            </Tooltip>

            {/* Card 3: Activity */}
            <Tooltip title={t('created', { date: dayjs.utc(brute.createdAt).format('LLL') })}>
              <Box sx={statCardSx}>
                <Box component="span" sx={statLabelSx}>
                  {t('pantheon.header.activity')}
                </Box>
                <Box component="span" sx={statValueSx}>
                  {formatShortActivity(brute.createdAt, t)}
                </Box>
              </Box>
            </Tooltip>
          </Box>
        </Box>
      </Box>

      {/* RIGHT MODULE (~30%): Recruit a Pupil + Clan (exact same height) */}
      <Box
        sx={{
          ...moduleSurfaceSx,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: '8px',
          px: 1.5,
          py: 1.25,
          minWidth: 0,
        }}
      >
        <Box sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
        }}>
          <Box
            sx={{
              bgcolor: panelSkin.palette.recruitTitleBg,
              color: panelSkin.palette.recruitTitleColor,
              px: 1,
              py: 0.35,
              borderRadius: '6px',
              border: `1.5px solid ${panelSkin.palette.headerBannerBorder}`,
              textAlign: 'center',
              fontSize: 11.5,
              fontWeight: 900,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              boxShadow: '0 2px 4px rgba(0,0,0,0.32)',
              whiteSpace: 'nowrap',
            }}
          >
            {t('pantheon.recruit.title')}
          </Box>

          <Tooltip title={fullRefUrl}>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                px: 0.85,
                py: 0.5,
                borderRadius: '6px',
                bgcolor: panelSkin.palette.recruitBoxBg,
                border: `1.5px solid ${panelSkin.palette.recruitBoxBorder}`,
                minWidth: 0,
              }}
            >
              <Box
                component="span"
                sx={{
                  flex: 1,
                  minWidth: 0,
                  fontSize: 11.5,
                  fontWeight: 800,
                  color: panelSkin.palette.recruitBoxText,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {refQuery}
              </Box>
              <Button
                size="small"
                startIcon={copied
                  ? <Check sx={{ fontSize: '12px !important' }} />
                  : <ContentCopy sx={{ fontSize: '12px !important' }} />}
                onClick={handleCopy}
                sx={{
                  flexShrink: 0,
                  minWidth: 'auto',
                  px: 0.9,
                  py: 0.25,
                  fontSize: 10.5,
                  fontWeight: 900,
                  bgcolor: copied ? '#2E7D32' : '#D85A1A',
                  color: '#FFFFFF',
                  border: `1.5px solid ${copied ? '#1B4B1E' : '#5C2408'}`,
                  textTransform: 'uppercase',
                  '&:hover': { bgcolor: copied ? '#1B5E20' : '#B5450E' },
                }}
              >
                {copied ? t('pantheon.recruit.copiedShort') : t('pantheon.recruit.copy')}
              </Button>
            </Box>
          </Tooltip>
        </Box>

        {showClan && (
          <Button
            component={Link}
            to={brute.clan ? `/${brute.name}/clan/${brute.clan.id}` : `/${brute.name}/clan/ranking`}
            startIcon={<Groups sx={{ fontSize: 18 }} />}
            sx={{
              width: '100%',
              py: 0.65,
              px: 1,
              fontSize: 12,
              fontWeight: 900,
              textTransform: 'uppercase',
              borderRadius: '6px',
              bgcolor: panelSkin.palette.headerStatBg,
              color: panelSkin.palette.headerStatValue,
              border: `2px solid ${panelSkin.palette.headerStatBorder}`,
              borderBottom: `3.5px solid ${panelSkin.palette.outerBorder}`,
              boxShadow: '0 2px 6px rgba(0,0,0,0.28)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              '&:hover': {
                bgcolor: panelSkin.palette.cardBg,
                color: panelSkin.palette.headerStatValue,
              },
            }}
          >
            {brute.clan ? `${t('clan')} ${brute.clan.name}` : t('joinAClan')}
          </Button>
        )}
      </Box>
    </Box>
  );
};
