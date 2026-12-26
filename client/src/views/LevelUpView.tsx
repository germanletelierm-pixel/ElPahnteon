import {
  getCalculatedBrute,
  getXPNeeded,
  PantheonCurrency,
  PantheonLevelUpOfferResponse,
  PantheonLevelUpOption,
  pets,
  skills,
  weapons,
} from '@labrute/core';
import {
  BruteStat, PetName, SkillName, WeaponName,
} from '@labrute/prisma';
import {
  Autorenew, Diamond, MonetizationOn,
} from '@mui/icons-material';
import {
  Box, Button, Alert as MuiAlert, Paper, Stack, Typography, useMediaQuery, useTheme,
} from '@mui/material';
import React, {
  useCallback, useEffect, useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { BoxBg } from '../components/BoxBg';
import { BruteRender } from '../components/Brute/Body/BruteRender';
import { BruteHP } from '../components/Brute/BruteHP';
import { BruteSmallPetList } from '../components/Brute/BruteSmallPetList';
import { BruteSmallSkillList } from '../components/Brute/BruteSmallSkillList';
import { BruteSmallWeaponList } from '../components/Brute/BruteSmallWeaponList';
import { PetTooltip } from '../components/Brute/PetTooltip';
import { SkillTooltip } from '../components/Brute/SkillTooltip';
import { WeaponTooltip } from '../components/Brute/WeaponTooltip';
import { CellStats } from '../components/Cell/CellStats';
import { Link } from '../components/Link';
import { Loader } from '../components/Loader';
import { Page } from '../components/Page';
import { SkillIcon } from '../components/SkillIcon';
import { Text } from '../components/Text';
import { useAlert } from '../hooks/useAlert';
import { useAuth } from '../hooks/useAuth';
import { useBrute } from '../hooks/useBrute';
import { useServer } from '../hooks/useServer';
import { PANTHEON_COLORS, PANTHEON_UI } from '../pantheon/pantheonUiTheme';
import { gameIconShadow } from '../theme/gameColors';
import { catchError } from '../utils/catchError';
import { StatColor, TieredPerkColor } from '../utils/StatColor';

export const LevelUpView = () => {
  const { t } = useTranslation('levelUp');
  const { bruteName } = useParams();

  const {
    user, updateData, modifiers,
  } = useAuth();

  const navigate = useNavigate();
  const Alert = useAlert();
  const smallScreen = useMediaQuery('(max-width: 638px)');
  const { brute, updateBrute } = useBrute();
  const theme = useTheme();
  const Server = useServer();

  const [loading, setLoading] = useState(false);
  const [rerolling, setRerolling] = useState<PantheonCurrency | null>(null);
  const [offer, setOffer] = useState<PantheonLevelUpOfferResponse | null>(null);

  const loadOffer = useCallback((name: string, isSubscribedRef?: { current: boolean }) => {
    Server.Pantheon.getLevelUpOffer(name).then((data) => {
      if (isSubscribedRef && !isSubscribedRef.current) {
        return;
      }

      setOffer(data);
      setLoading(false);
      updateData((current) => (current ? ({
        ...current,
        gold: data.userGold,
        diamonds: data.userDiamonds,
      }) : null));
    }).catch(() => {
      navigate(`/${name}/cell`);
    });
  }, [Server.Pantheon, navigate, updateData]);

  useEffect(() => {
    const isSubscribedRef = { current: true };

    if (bruteName && brute) {
      if (brute.xp < getXPNeeded(brute.level + 1)) {
        navigate(`/${bruteName}/cell`);

        return () => {
          isSubscribedRef.current = false;
        };
      }

      loadOffer(bruteName, isSubscribedRef);
    }

    return () => {
      isSubscribedRef.current = false;
    };
  }, [brute, bruteName, loadOffer, navigate, user]);

  const handleReroll = useCallback((currency: PantheonCurrency) => async () => {
    if (!brute || !offer || loading || rerolling) {
      return;
    }

    setRerolling(currency);

    try {
      const nextOffer = await Server.Pantheon.rerollLevelUp(brute.name, { currency });

      setOffer(nextOffer);
      updateData((current) => (current ? ({
        ...current,
        gold: nextOffer.userGold,
        diamonds: nextOffer.userDiamonds,
      }) : null));
      Alert.open('success', t('pantheon.levelUp.rerollSuccess'));
    } catch (error) {
      catchError(Alert, error);
    } finally {
      setRerolling(null);
    }
  }, [Alert, Server.Pantheon, brute, loading, offer, rerolling, t, updateData]);

  const chooseOption = useCallback((optionId: string) => async () => {
    if (!brute || !offer || loading || rerolling) {
      return;
    }

    setLoading(true);

    try {
      const { brute: newBrute } = await Server.Pantheon.chooseLevelUp(brute.name, optionId);
      const calculated = getCalculatedBrute(newBrute, modifiers);

      updateData((data) => (data ? ({
        ...data,
        brutes: data.brutes.map((b) => (b.name === brute.name
          ? ({
            ...b,
            ...calculated,
          })
          : b)),
      }) : null));

      updateBrute((data) => (data
        ? ({
          ...data,
          ...calculated,
        })
        : null));

      setOffer(null);

      if (getXPNeeded(calculated.level + 1) <= calculated.xp) {
        loadOffer(calculated.name);
      } else {
        navigate(`/${brute.name}/cell`);
      }
    } catch (error) {
      catchError(Alert, error);
      setLoading(false);
    }
  }, [
    Alert,
    Server.Pantheon,
    brute,
    loadOffer,
    loading,
    modifiers,
    navigate,
    offer,
    rerolling,
    updateBrute,
    updateData,
  ]);

  const hasPerks = Boolean(
    brute
    && (
      Object.keys(brute.weapons).length > 0
      || Object.keys(brute.skills).length > 0
      || Object.keys(brute.pets).length > 0
    ),
  );

  const stats = brute && (
    <Box sx={{
      background: '#FBF1D6',
      border: '2px solid #8C6239',
      borderRadius: '10px',
      padding: '14px 18px',
      boxShadow: '0 4px 10px rgba(43, 24, 14, 0.15)',
      minWidth: smallScreen ? '100%' : 220,
      minHeight: smallScreen ? 'auto' : 196,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      boxSizing: 'border-box',
    }}>
      <Box>
        <Typography sx={{
          bgcolor: '#5C3A21',
          color: '#FFF8E7',
          fontWeight: 800,
          fontSize: 12,
          letterSpacing: 0.7,
          textAlign: 'center',
          borderRadius: '6px',
          py: 0.45,
          px: 1,
          mb: 1.25,
        }}>
          {t('pantheon.levelUp.currentStats')}
        </Typography>
        <Stack spacing={0.85} alignItems="flex-start">
          <Box sx={{
            display: 'flex',
            alignItems: 'center',
          }}>
            <BruteHP hp={brute.hpValue} />
            <Text bold sx={{
              display: 'inline-block',
              ml: 1,
              color: StatColor.hp,
            }}>
              {t('healthPoints')}
            </Text>
          </Box>
          <CellStats value={brute.strengthValue} stat="strength" />
          <CellStats value={brute.agilityValue} stat="agility" />
          <CellStats value={brute.speedValue} stat="speed" />
        </Stack>
      </Box>
      <Box sx={{
        mt: 1.25,
        pt: 1,
        borderTop: '1px dashed #B0895A',
        textAlign: 'center',
      }}>
        <Link to={`/${brute.name}/cell`}>
          <Text bold sx={{
            color: '#5C3A21',
            fontSize: 13,
            '&:hover': { color: '#2B180E' },
          }}>
            {t('backToCell')}
          </Text>
        </Link>
      </Box>
    </Box>
  );

  const weaponsAndSkills = brute && hasPerks && (
    <Box sx={{
      mt: 1.75,
      pt: 1.25,
      borderTop: '1px solid rgba(140, 98, 57, 0.35)',
      display: 'flex',
      flexWrap: 'wrap',
      justifyContent: 'center',
      alignItems: 'center',
      gap: 2,
    }}>
      {Object.keys(brute.weapons).length > 0 && (
        <BruteSmallWeaponList weapons={brute.weapons} />
      )}
      {Object.keys(brute.skills).length > 0 && (
        <BruteSmallSkillList skills={brute.skills} />
      )}
      {Object.keys(brute.pets).length > 0 && (
        <BruteSmallPetList pets={brute.pets} />
      )}
    </Box>
  );

  const renderChoiceCard = (option: PantheonLevelUpOption) => {
    if (!brute) {
      return null;
    }

    let perkUpgrade = false;
    let tier = 0;

    if (option.type === 'skill' && option.skill) {
      tier = brute.skills[option.skill] ?? 0;
      perkUpgrade = tier > 0;
    } else if (option.type === 'weapon' && option.weapon) {
      tier = brute.weapons[option.weapon] ?? 0;
      perkUpgrade = tier > 0;
    } else if (option.type === 'pet' && option.pet) {
      tier = brute.pets[option.pet] ?? 0;
      perkUpgrade = tier > 0;
    }

    tier++;

    const getChoiceLabel = () => {
      if (option.type === 'stats') {
        if (!option.stat2) {
          return `+${option.stat1Value} ${t('in')}`;
        }

        return `+${option.stat1Value}/+${option.stat2Value} ${t('in')}`;
      }

      if (option.type === 'weapon') {
        return `${t('newWeapon')}:`;
      }

      if (option.type === 'skill') {
        return perkUpgrade
          ? `${t('skillUpgrade', {
            level: tier,
            max: 3,
          })}:`
          : `${t('newSkill')}:`;
      }

      if (option.type === 'pet' && option.pet && option.petAscension) {
        return t('pantheon.levelUp.ascendPet');
      }

      return perkUpgrade ? `${t('petUpgrade')}:` : `${t('newPet')}:`;
    };

    const renderChoiceBonus = () => {
      if (option.type === 'skill' && option.skill) {
        return (
          <SkillTooltip skill={skills[option.skill]} tier={tier}>
            <Box sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 0.75,
            }}>
              <SkillIcon
                skill={option.skill}
                tier={tier}
                sx={{
                  width: 28,
                  filter: gameIconShadow,
                }}
              />
              <Typography sx={{
                color: PANTHEON_COLORS.textPrimary,
                fontWeight: 800,
                fontSize: 16,
              }}>
                {t(option.skill as SkillName)}
              </Typography>
            </Box>
          </SkillTooltip>
        );
      }

      if (option.type === 'weapon' && option.weapon) {
        return (
          <WeaponTooltip weapon={weapons[option.weapon]} tier={tier}>
            <Box sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 0.5,
            }}>
              <Box
                component="img"
                src={`/images/weapons/${option.weapon}.png`}
                alt={option.weapon}
                sx={{
                  height: 44,
                  maxWidth: 110,
                  objectFit: 'contain',
                  filter: 'drop-shadow(1px 2px 1px rgba(43, 24, 14, 0.35))',
                }}
              />
              <Typography sx={{
                color: PANTHEON_COLORS.textPrimary,
                fontWeight: 800,
                fontSize: 16,
              }}>
                {t(option.weapon as WeaponName)}
              </Typography>
            </Box>
          </WeaponTooltip>
        );
      }

      if (option.type === 'pet' && option.pet) {
        const currentStars = brute.brutePets?.find((p) => p.pet === option.pet)?.stars ?? 1;
        const nextStars = option.nextStars ?? Math.min(20, currentStars + 1);
        const maxStars = option.maxStars ?? 20;

        return (
          <PetTooltip
            pet={pets[option.pet]}
            tier={option.petAscension ? Math.max(1, tier - 1) : tier}
          >
            <Box sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 0.4,
            }}>
              <Box sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 0.75,
              }}>
                <Box
                  component="img"
                  src={`/images/pets/${option.pet}.svg`}
                  alt={option.pet}
                  sx={{
                    width: 28,
                    filter: tier > 1
                      ? `${gameIconShadow} drop-shadow(0 0 1px ${TieredPerkColor[tier]})`
                      : gameIconShadow,
                  }}
                />
                <Typography sx={{
                  color: PANTHEON_COLORS.textPrimary,
                  fontWeight: 800,
                  fontSize: 16,
                }}>
                  {t(option.pet as PetName)}
                </Typography>
              </Box>
              {option.petAscension && (
                <Typography sx={{
                  color: '#B86E00',
                  fontWeight: 900,
                  fontSize: 12.5,
                }}>
                  {t('pantheon.levelUp.ascendPetStars', {
                    current: currentStars,
                    next: nextStars,
                    max: maxStars,
                  })}
                </Typography>
              )}
            </Box>
          </PetTooltip>
        );
      }

      return (
        <Typography sx={{
          color: PANTHEON_COLORS.textPrimary,
          fontWeight: 800,
          fontSize: 17,
        }}>
          {option.stat2
            ? `${t(option.stat1 as BruteStat)} / ${t(option.stat2)}`
            : t(option.stat1 as BruteStat)}
        </Typography>
      );
    };

    const busy = loading || rerolling !== null;

    return (
      <Box
        key={option.id}
        sx={{
          ...PANTHEON_UI.cardEquipped,
          width: smallScreen ? '100%' : 265,
          minHeight: 164,
          p: 2,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 1.25,
          boxShadow: '0 4px 10px rgba(43, 24, 14, 0.2)',
        }}
      >
        <Typography
          variant="caption"
          sx={{
            color: PANTHEON_COLORS.textSecondary,
            fontWeight: 800,
            textTransform: 'uppercase',
            letterSpacing: 0.5,
          }}
        >
          {getChoiceLabel()}
          {option.pet && !brute.pets[option.pet] && pets[option.pet] && (
            <Box
              component="span"
              sx={{
                color: PANTHEON_COLORS.errorText,
                ml: 0.5,
              }}
            >
              (-{pets[option.pet].hpMalus[0] * 100}% {t('hp')})
            </Box>
          )}
        </Typography>

        <Box sx={{
          flexGrow: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          {renderChoiceBonus()}
        </Box>

        <Button
          fullWidth
          disabled={busy}
          onClick={() => {
            void chooseOption(option.id)();
          }}
          sx={PANTHEON_UI.primaryGreenBtn}
        >
          {loading ? <Loader color="inherit" size="16px" /> : t('validate')}
        </Button>
      </Box>
    );
  };

  const goldRemaining = offer ? Math.max(0, offer.maxGoldRerolls - offer.goldRerollsUsed) : 0;

  const diamondsRemaining = offer
    ? Math.max(0, offer.maxDiamondRerolls - offer.diamondRerollsUsed)
    : 0;

  const canRerollGold = Boolean(
    offer
    && !loading
    && !rerolling
    && goldRemaining > 0
    && offer.userGold >= offer.goldRerollCost,
  );

  const canRerollDiamonds = Boolean(
    offer
    && !loading
    && !rerolling
    && diamondsRemaining > 0
    && offer.userDiamonds >= offer.diamondRerollCost,
  );

  return brute && (
    <Page headerUrl={`/${brute.name}/cell`}>
      <MuiAlert severity="success" variant="filled">
        <Text h5>{t('newLevelFor')} {brute.name} !</Text>
      </MuiAlert>
      <Paper sx={{
        mt: 3,
        p: 2,
        bgcolor: PANTHEON_COLORS.parchment,
        color: PANTHEON_COLORS.textPrimary,
        border: `3px solid ${PANTHEON_COLORS.wood}`,
      }}>
        <Box sx={{
          background: 'linear-gradient(180deg, #F3DFA8 0%, #E7C882 100%)',
          border: '2px solid #7A4924',
          borderRadius: '12px',
          p: {
            xs: 1.5,
            sm: 2.5,
          },
          boxShadow: 'inset 0 1px 0 rgba(255, 248, 231, 0.7), inset 0 0 18px rgba(122, 73, 36, 0.16), 0 4px 12px rgba(43, 24, 14, 0.14)',
        }}>
          <Typography sx={{
            color: PANTHEON_COLORS.textPrimary,
            fontWeight: 600,
            fontSize: 16,
            textAlign: 'center',
            mb: 2,
          }}>
            <Box component="span" sx={{ fontWeight: 800 }}>{brute.name} </Box>
            {t('reached')}
            <Box component="span" sx={{ fontWeight: 800 }}> {t('levelLower')} {brute.level + 1} </Box>
            ! {t('chooseOneOfTheFollowingBonuses')}:
          </Typography>

          <Box sx={{
            display: 'flex',
            flexDirection: smallScreen ? 'column' : 'row',
            justifyContent: 'center',
            alignItems: smallScreen ? 'center' : 'stretch',
            gap: 2.5,
          }}>
            {stats}
            <Box sx={{
              border: '2px solid #8C6239',
              borderRadius: '10px',
              overflow: 'hidden',
              boxShadow: '0 4px 10px rgba(43, 24, 14, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: '#EAD39C',
              minHeight: 196,
              width: 214,
              flexShrink: 0,
            }}>
              <BoxBg
                src={`/images${theme.palette.mode === 'dark' ? '/dark' : ''}/level-up/brute-bg.webp`}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: 192,
                  width: 210,
                }}
              >
                <Box width={66}>
                  <BruteRender brute={brute} />
                </Box>
              </BoxBg>
            </Box>
          </Box>

          {weaponsAndSkills}
        </Box>

        <Box sx={{ textAlign: 'center' }}>
          {/* 3 Choices */}
          <Box sx={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 2,
            mt: 2.5,
            mb: 2.5,
          }}>
            {offer
              ? offer.options.map((option) => renderChoiceCard(option))
              : <Loader size="32px" />}
          </Box>

          {/* Reroll Panel */}
          {offer && (
            <Box sx={{
              ...PANTHEON_UI.cardEquipped,
              maxWidth: 825,
              mx: 'auto',
              p: 2,
            }}>
              <Stack
                direction={{
                  xs: 'column',
                  sm: 'row',
                }}
                spacing={1.5}
                alignItems="center"
                justifyContent="space-between"
              >
                <Stack direction="row" spacing={2} alignItems="center">
                  <Typography sx={{
                    color: PANTHEON_COLORS.textPrimary,
                    fontWeight: 800,
                    fontSize: 14,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.5,
                  }}>
                    <MonetizationOn fontSize="small" sx={{ color: '#9E6B00' }} />
                    {t('pantheon.levelUp.goldBalance')}: {offer.userGold}
                  </Typography>
                  <Typography sx={{
                    color: PANTHEON_COLORS.textPrimary,
                    fontWeight: 800,
                    fontSize: 14,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.5,
                  }}>
                    <Diamond fontSize="small" sx={{ color: '#1565C0' }} />
                    {t('pantheon.levelUp.diamondsBalance')}: {offer.userDiamonds}
                  </Typography>
                </Stack>

                <Stack
                  direction={{
                    xs: 'column',
                    sm: 'row',
                  }}
                  spacing={1}
                >
                  <Button
                    startIcon={<Autorenew />}
                    disabled={!canRerollGold}
                    onClick={() => {
                      void handleReroll('GOLD')();
                    }}
                    sx={PANTHEON_UI.secondaryBtn}
                  >
                    {t('pantheon.levelUp.rerollGold', {
                      remaining: goldRemaining,
                      max: offer.maxGoldRerolls,
                      cost: offer.goldRerollCost,
                    })}
                  </Button>
                  <Button
                    startIcon={<Diamond />}
                    disabled={!canRerollDiamonds}
                    onClick={() => {
                      void handleReroll('DIAMONDS')();
                    }}
                    sx={PANTHEON_UI.primaryOrangeBtn}
                  >
                    {t('pantheon.levelUp.rerollDiamonds', {
                      remaining: diamondsRemaining,
                      max: offer.maxDiamondRerolls,
                      cost: offer.diamondRerollCost,
                    })}
                  </Button>
                </Stack>
              </Stack>
            </Box>
          )}
        </Box>
      </Paper>
    </Page>
  );
};
