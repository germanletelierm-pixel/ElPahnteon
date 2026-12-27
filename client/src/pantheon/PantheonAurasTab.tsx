import {
  CalculatedBrute,
  getAuraStatLines,
  PANTHEON_DIVINE_AURAS,
  PANTHEON_GOD_MAX_TREE_LEVEL,
  PANTHEON_GOD_ORDER,
  PANTHEON_GODS_CATALOG,
  PantheonGodsStateResponse,
} from '@labrute/core';
import type { GodName } from '@labrute/prisma';
import {
  AutoAwesome, CheckCircle, Lock,
} from '@mui/icons-material';
import {
  Box, Chip, Stack, Typography,
} from '@mui/material';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { BruteRender } from '../components/Brute/Body/BruteRender';
import { BrutePlaqueButton } from './BrutePlaqueButton';
import { CellAuraPreview } from './CellAuraPreview';
import { PANTHEON_COLORS } from './pantheonUiTheme';

const getGodPortraitFilename = (god: GodName): string => {
  if (god === 'athena') {
    return 'atenea.png';
  }

  if (god === 'apollo') {
    return 'apolo.png';
  }

  return `${god}.png`;
};

type PantheonAurasTabProps = {
  state: PantheonGodsStateResponse;
  brute?: CalculatedBrute;
  localeKey: 'es' | 'en';
  isOwner: boolean;
  busy: boolean;
  onSetAura: (aura: GodName | null) => void;
};

export const PantheonAurasTab = ({
  state,
  brute,
  localeKey,
  isOwner,
  busy,
  onSetAura,
}: PantheonAurasTabProps) => {
  const { t } = useTranslation();

  return (
    <Box
      sx={{
        flex: 1,
        minHeight: 0,
        overflowY: 'auto',
        p: 2,
        bgcolor: PANTHEON_COLORS.parchment,
        color: PANTHEON_COLORS.textPrimary,
      }}
    >
      <Box
        sx={{
          p: 1.5,
          mb: 2,
          borderRadius: 2,
          bgcolor: '#EFE0B9',
          border: `2px solid ${PANTHEON_COLORS.slotBorder}`,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
        }}
      >
        <Stack direction="row" spacing={1} alignItems="center">
          <AutoAwesome sx={{ color: '#B8860B' }} />
          <Typography
            sx={{
              fontWeight: 800,
              fontSize: 13.5,
              color: PANTHEON_COLORS.textPrimary,
            }}
          >
            {t('pantheon.auras.subtitle')}
          </Typography>
        </Stack>
        <Chip
          size="small"
          label={state.equippedAura
            ? t('pantheon.auras.activeLabel', {
              aura: PANTHEON_DIVINE_AURAS[state.equippedAura].name[localeKey],
            })
            : t('pantheon.auras.noneEquipped')}
          sx={{
            bgcolor: state.equippedAura ? '#2E7D32' : PANTHEON_COLORS.wood,
            color: '#FFFFFF',
            fontWeight: 800,
          }}
        />
      </Box>

      <Box
        sx={{
          p: 1.25,
          mb: 2,
          borderRadius: 2,
          bgcolor: '#FBF1D6',
          border: `1.5px solid ${PANTHEON_COLORS.slotBorder}`,
          display: 'flex',
          flexWrap: 'wrap',
          gap: 1.5,
          fontSize: 12.5,
          color: PANTHEON_COLORS.textSecondary,
        }}
      >
        <Typography
          sx={{
            fontSize: 12.5,
            fontWeight: 700,
            color: PANTHEON_COLORS.textPrimary,
          }}
        >
          {t('pantheon.auras.armorVsResistTitle')}
        </Typography>
        <Typography
          sx={{
            fontSize: 12,
            fontWeight: 600,
            color: PANTHEON_COLORS.textSecondary,
          }}
        >
          {t('pantheon.auras.armorRule')}
        </Typography>
        <Typography
          sx={{
            fontSize: 12,
            fontWeight: 600,
            color: PANTHEON_COLORS.textSecondary,
          }}
        >
          {t('pantheon.auras.resistRule')}
        </Typography>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, 1fr)',
            lg: 'repeat(3, 1fr)',
            xl: 'repeat(4, 1fr)',
          },
          gap: 1.75,
        }}
      >
        {PANTHEON_GOD_ORDER.map((god) => {
          const auraDef = PANTHEON_DIVINE_AURAS[god];
          const godDef = PANTHEON_GODS_CATALOG[god];
          const progress = state.progress.find((row) => row.god === god);
          const level = progress?.level ?? 0;
          const unlocked = level >= PANTHEON_GOD_MAX_TREE_LEVEL;
          const isEquipped = state.equippedAura === god;
          const statLines = getAuraStatLines(god, localeKey);

          let statusColor: string = PANTHEON_COLORS.wood;

          let statusLabel = t('pantheon.auras.lockedStatus', {
            god: godDef.name[localeKey],
            level,
            max: PANTHEON_GOD_MAX_TREE_LEVEL,
          });

          let borderColor: string = PANTHEON_COLORS.slotBorder;
          let statusIcon: React.ReactElement | undefined;

          if (isEquipped) {
            statusColor = '#2E7D32';
            statusLabel = t('pantheon.auras.equippedStatus');
            borderColor = '#2E7D32';
            statusIcon = (
              <CheckCircle
                sx={{
                  color: '#FFFFFF !important',
                  fontSize: 15,
                }}
              />
            );
          } else if (unlocked) {
            statusColor = '#1565C0';
            statusLabel = t('pantheon.auras.availableStatus');
            borderColor = '#B8860B';
          } else {
            statusIcon = (
              <Lock
                sx={{
                  color: '#FFF8E7 !important',
                  fontSize: 14,
                }}
              />
            );
          }

          return (
            <Box
              key={god}
              sx={{
                p: 1.5,
                borderRadius: 2,
                bgcolor: PANTHEON_COLORS.slotBg,
                border: `2.5px solid ${borderColor}`,
                boxShadow: isEquipped
                  ? `0 0 14px ${auraDef.accentColor}66, 0 4px 12px rgba(43, 24, 14, 0.22)`
                  : '0 3px 10px rgba(43, 24, 14, 0.14)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 1.25,
                opacity: unlocked ? 1 : 0.86,
              }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                <Typography
                  sx={{
                    fontWeight: 900,
                    fontSize: 15.5,
                    color: PANTHEON_COLORS.textPrimary,
                  }}
                >
                  {auraDef.name[localeKey]}
                </Typography>
                <Chip
                  size="small"
                  icon={statusIcon}
                  label={statusLabel}
                  sx={{
                    bgcolor: statusColor,
                    color: '#FFFFFF',
                    fontWeight: 800,
                    fontSize: 11,
                  }}
                />
              </Stack>

              {/* Dark Temple/Arena live Aura preview (full-body, +25% aura headroom) */}
              <Box
                sx={{
                  position: 'relative',
                  height: 296,
                  minHeight: 296,
                  pt: 4,
                  pb: '28px',
                  borderRadius: '10px',
                  border: `2.5px solid ${isEquipped ? auraDef.accentColor : PANTHEON_COLORS.wood}`,
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'center',
                  background: 'radial-gradient(circle at 50% 58%, #4A3524 0%, #241810 68%, #130C07 100%)',
                  boxShadow: 'inset 0 0 22px rgba(0, 0, 0, 0.74)',
                }}
              >
                <Box
                  aria-hidden="true"
                  sx={{
                    position: 'absolute',
                    bottom: 36,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: 128,
                    height: 28,
                    borderRadius: '50%',
                    background: 'radial-gradient(ellipse, #7A5838 0%, #3E2A19 65%, rgba(19,12,7,0) 100%)',
                    border: '1px solid rgba(196, 154, 69, 0.35)',
                    zIndex: 0,
                  }}
                />
                <CellAuraPreview aura={god} />
                {brute ? (
                  <Box
                    sx={{
                      position: 'relative',
                      zIndex: 2,
                      width: 74,
                      transform: 'translateX(-10.5%)',
                    }}
                  >
                    <BruteRender brute={brute} />
                  </Box>
                ) : (
                  <Box
                    component="img"
                    src={`/images/pantheon/${getGodPortraitFilename(god)}`}
                    alt={godDef.name[localeKey]}
                    sx={{
                      position: 'relative',
                      zIndex: 2,
                      width: 104,
                      height: 104,
                      objectFit: 'contain',
                    }}
                  />
                )}
              </Box>

              {/* Exact Aura stats */}
              <Box
                sx={{
                  p: 1,
                  borderRadius: 1.5,
                  bgcolor: '#FBF1D6',
                  border: `1.5px solid ${PANTHEON_COLORS.slotBorder}`,
                }}
              >
                <Stack spacing={0.4}>
                  {statLines.map((line) => (
                    <Typography
                      key={line}
                      sx={{
                        fontSize: 12.5,
                        fontWeight: 800,
                        color: PANTHEON_COLORS.textPrimary,
                      }}
                    >
                      {`• ${line}`}
                    </Typography>
                  ))}
                </Stack>
              </Box>

              {isOwner && (
                isEquipped ? (
                  <BrutePlaqueButton
                    variant="leather"
                    size="sm"
                    fullWidth
                    disabled={busy}
                    onClick={() => onSetAura(null)}
                  >
                    {t('pantheon.auras.unequipBtn')}
                  </BrutePlaqueButton>
                ) : (
                  <BrutePlaqueButton
                    variant="divine"
                    size="sm"
                    fullWidth
                    disabled={!unlocked || busy}
                    onClick={() => onSetAura(god)}
                  >
                    {t('pantheon.auras.equipBtn')}
                  </BrutePlaqueButton>
                )
              )}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
};
