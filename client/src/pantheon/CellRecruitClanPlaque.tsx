import type { PantheonPanelSkinDefinition } from '@labrute/core';
import type { Brute, Clan } from '@labrute/prisma';
import { ContentCopy, Groups } from '@mui/icons-material';
import {
  Box, Button, Stack, Tooltip,
} from '@mui/material';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from '../components/Link';
import { Text } from '../components/Text';
import { useAlert } from '../hooks/useAlert';

export type CellRecruitClanPlaqueProps = {
  brute: Pick<Brute, 'name' | 'eventId'> & {
    clan: Pick<Clan, 'id' | 'name'> | null;
  };
  showClan: boolean;
  skin: PantheonPanelSkinDefinition;
};

/**
 * Unified top-right header plaque paired with CellSocials.
 * Replaces the empty cream spacer and prevents referral URL overlap.
 */
export const CellRecruitClanPlaque = ({
  brute,
  showClan,
  skin,
}: CellRecruitClanPlaqueProps) => {
  const { t } = useTranslation();
  const Alert = useAlert();

  const refQuery = `ref=${brute.name}`;
  const fullRefUrl = `${window.location.origin}?${refQuery}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(fullRefUrl)
      .then(() => {
        Alert.open('success', t('pantheon.recruit.copied'));
      })
      .catch(() => {
        Alert.open('info', fullRefUrl);
      });
  };

  return (
    <Box
      sx={{
        width: 278,
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 0.9,
        p: 1.2,
        borderRadius: 1.5,
        backgroundImage: `url(${skin.recruitPlaqueImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        bgcolor: skin.palette.headerBannerBg,
        border: `2.5px solid ${skin.palette.headerBannerBorder}`,
        boxShadow: '0 6px 14px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255,255,255,0.2)',
      }}
    >
      {/* Title strip */}
      <Box
        sx={{
          bgcolor: skin.palette.recruitTitleBg,
          color: skin.palette.recruitTitleColor,
          px: 1,
          py: 0.35,
          borderRadius: 0.75,
          border: `1.5px solid ${skin.palette.headerBannerBorder}`,
          textAlign: 'center',
          fontSize: 11,
          fontWeight: 900,
          letterSpacing: '0.04em',
          textTransform: 'uppercase',
          boxShadow: '0 2px 4px rgba(0,0,0,0.28)',
        }}
      >
        {t('pantheon.recruit.title')}
      </Box>

      {/* Referral box + Copy button */}
      <Tooltip title={fullRefUrl}>
        <Stack
          direction="row"
          spacing={0.75}
          alignItems="center"
          sx={{
            px: 0.85,
            py: 0.55,
            borderRadius: 0.75,
            bgcolor: skin.palette.recruitBoxBg,
            border: `1.5px solid ${skin.palette.recruitBoxBorder}`,
            minWidth: 0,
          }}
        >
          <Text
            bold
            sx={{
              flex: 1,
              minWidth: 0,
              fontSize: 11.5,
              color: skin.palette.recruitBoxText,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {refQuery}
          </Text>
          <Button
            size="small"
            startIcon={<ContentCopy sx={{ fontSize: '12px !important' }} />}
            onClick={handleCopy}
            sx={{
              flexShrink: 0,
              minWidth: 'auto',
              px: 0.85,
              py: 0.25,
              fontSize: 10,
              fontWeight: 900,
              bgcolor: '#D85A1A',
              color: '#FFFFFF',
              border: '1.5px solid #5C2408',
              textTransform: 'uppercase',
              '&:hover': { bgcolor: '#B5450E' },
            }}
          >
            {t('pantheon.recruit.copy')}
          </Button>
        </Stack>
      </Tooltip>

      {/* Integrated Clan button */}
      {showClan && (
        <Button
          component={Link}
          to={brute.clan ? `/${brute.name}/clan/${brute.clan.id}` : `/${brute.name}/clan/ranking`}
          startIcon={<Groups sx={{ fontSize: 17 }} />}
          sx={{
            width: '100%',
            py: 0.55,
            px: 1,
            fontSize: 11.5,
            fontWeight: 900,
            textTransform: 'uppercase',
            bgcolor: skin.palette.headerStatBg,
            color: skin.palette.headerStatValue,
            border: `2px solid ${skin.palette.headerStatBorder}`,
            borderBottom: `3.5px solid ${skin.palette.outerBorder}`,
            boxShadow: '0 2px 6px rgba(0,0,0,0.22)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            '&:hover': {
              bgcolor: skin.palette.cardBg,
              color: skin.palette.headerStatValue,
            },
          }}
        >
          {brute.clan ? `${t('clan')} ${brute.clan.name}` : t('joinAClan')}
        </Button>
      )}
    </Box>
  );
};
