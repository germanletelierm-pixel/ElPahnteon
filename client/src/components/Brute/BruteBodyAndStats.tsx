import {
  CalculatedBrute,
  canBruteEquipRarity,
  computeBruteHpBreakdown,
  getPantheonWeaponRarityId,
  keys,
  normalizePantheonWeaponBelt,
} from '@labrute/core';
import {
  Box, BoxProps, Divider, Stack, Tooltip,
} from '@mui/material';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { StatColor } from '../../utils/StatColor';
import { CellStats } from '../Cell/CellStats';
import { Text } from '../Text';
import { CellAuraPreview } from '../../pantheon/CellAuraPreview';
import { PantheonHeroSvg } from '../../pantheon/hero/PantheonHeroSvg';
import { BruteHP } from './BruteHP';

interface BruteBodyAndStatsProps extends BoxProps {
  brute: CalculatedBrute;
  isMd?: boolean;
  centered?: boolean;
}

export const BruteBodyAndStats = ({
  brute,
  isMd,
  centered = false,
  ...rest
}: BruteBodyAndStatsProps) => {
  const { t } = useTranslation();

  const hpRows = useMemo(() => {
    const rarityMap = new Map(
      (brute.weaponItems ?? []).map((entry) => [entry.weapon, entry.rarity]),
    );

    const eligibleWeapons = keys(brute.weapons).filter((weaponName) => (
      canBruteEquipRarity(rarityMap.get(weaponName) ?? getPantheonWeaponRarityId(weaponName), brute)
        .allowed
    ));

    const effectiveBelt = normalizePantheonWeaponBelt(
      eligibleWeapons,
      brute.weaponBelt ?? undefined,
    );

    const weaponBeltItems = effectiveBelt.map((weapon) => ({
      weapon,
      rarity: rarityMap.get(weapon) ?? getPantheonWeaponRarityId(weapon),
    }));

    const breakdown = computeBruteHpBreakdown({
      level: brute.level,
      hpStat: brute.hpStat,
      hpModifier: brute.hpModifier,
      hpValue: brute.hpValue,
      skills: brute.skills,
      pantheonBaseStats: brute.pantheonBaseStats,
      godProgress: brute.godProgress,
      activeGod: brute.activeGod,
      equippedAura: brute.equippedAura,
      isGodState: brute.isGodState,
      isFallenGod: brute.isFallenGod,
      supremeSkill: brute.supremeSkill,
      equippedTitle: brute.equippedTitle,
      equipmentItems: brute.equipmentItems,
      weaponBeltItems,
    });

    const candidates = [
      {
        key: 'base',
        label: t('pantheon.hpSummary.baseAndLevel'),
        value: breakdown.baseAndLevel,
        isBase: true,
      },
      {
        key: 'skills',
        label: t('pantheon.hpSummary.skills'),
        value: breakdown.skills,
        isBase: false,
      },
      {
        key: 'gear',
        label: t('pantheon.hpSummary.weaponsAndGear'),
        value: breakdown.weaponsAndGear,
        isBase: false,
      },
      {
        key: 'pantheon',
        label: t('pantheon.hpSummary.pantheonAndAura'),
        value: breakdown.pantheonAndAura,
        isBase: false,
      },
      {
        key: 'god',
        label: t('pantheon.hpSummary.godBlessing'),
        value: breakdown.godBlessing,
        isBase: false,
      },
      {
        key: 'title',
        label: t('pantheon.hpSummary.titleBonus'),
        value: breakdown.title,
        isBase: false,
      },
    ];

    return candidates.filter((row) => row.value > 0);
  }, [brute, t]);

  return (
    <Box
      position="relative"
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: 'minmax(0, 1fr)',
          sm: centered ? 'auto auto' : '176px minmax(0, 1fr)',
        },
        gap: '12px',
        alignItems: 'center',
        justifyContent: isMd || centered ? 'center' : 'stretch',
        width: '100%',
        boxSizing: 'border-box',
        ...rest.sx,
      }}
    >
      {/* BRUTE INSIDE FRAMED ARENA/TEMPLE PEDESTAL (full-body, aura headroom) */}
      <Box
        display="flex"
        justifyContent="center"
        sx={{
          minWidth: 0,
          width: 176,
          mx: 'auto',
        }}
      >
        <Box
          sx={{
            position: 'relative',
            width: 176,
            minHeight: 294,
            px: 1,
            pt: 4,
            pb: '32px',
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            borderRadius: '10px',
            border: '3px solid #5C3A21',
            outline: '1px solid #C49A45',
            overflow: 'hidden',
            background: 'radial-gradient(circle at 50% 58%, #4A3524 0%, #271B12 68%, #150E09 100%)',
            boxShadow: 'inset 0 0 20px rgba(0, 0, 0, 0.72), 0 4px 10px rgba(43, 24, 14, 0.30)',
            boxSizing: 'border-box',
          }}
        >
          {/* Arena stone/sand floor ellipse */}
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
              background: 'radial-gradient(ellipse, #7A5838 0%, #3E2A19 65%, rgba(21,14,9,0) 100%)',
              border: '1px solid rgba(196, 154, 69, 0.32)',
              zIndex: 0,
            }}
          />
          <CellAuraPreview
            aura={brute.equippedAura ?? null}
            shiningArmor={Boolean(brute.isGodState && !brute.isFallenGod)}
          />
          {/* PantheonHeroSvg is mathematically centered at x=100, footAnchorY=236 */}
          <Box
            sx={{
              position: 'relative',
              zIndex: 2,
              width: 148,
              mx: 'auto',
            }}
          >
            <PantheonHeroSvg brute={brute} showGroundShadow={false} />
          </Box>
        </Box>
      </Box>
      <Stack spacing={1} sx={{
        minWidth: 0,
        width: '100%',
      }}>
        {/* HP Summary Tooltip (zero raw formulas) */}
        <Tooltip
          componentsProps={{
            tooltip: {
              sx: {
                bgcolor: '#F6E7C1',
                color: '#2B180E',
                border: '2px solid #5C3A21',
                borderRadius: 1.5,
                boxShadow: '0 8px 20px rgba(30, 15, 5, 0.45)',
                p: 1.25,
                minWidth: 215,
              },
            },
          }}
          title={(
            <Box sx={{ color: '#2B180E' }}>
              <Text bold sx={{
                fontSize: 13.5,
                fontWeight: 900,
                color: '#2B180E',
                mb: 0.4,
              }}>
                {t('pantheon.hpSummary.title')}
              </Text>
              <Box sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 1.5,
                bgcolor: '#EAD39C',
                border: '1px solid #8C6239',
                borderRadius: 1,
                px: 0.9,
                py: 0.4,
                mb: 0.65,
              }}>
                <Text sx={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: '#5A3E28',
                }}>
                  {t('pantheon.hpSummary.total')}
                </Text>
                <Text bold sx={{
                  fontSize: 13.5,
                  fontWeight: 900,
                  color: '#8B1E1E',
                }}>
                  {`${brute.hpValue} ${t('HP')}`}
                </Text>
              </Box>
              <Divider sx={{
                borderColor: 'rgba(92, 58, 33, 0.28)',
                mb: 0.55,
              }} />
              <Stack spacing={0.3}>
                {hpRows.map((row) => (
                  <Box
                    key={row.key}
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 1.5,
                    }}
                  >
                    <Text sx={{
                      fontSize: 11.5,
                      fontWeight: 600,
                      color: '#5A3E28',
                    }}>
                      {row.label}
                    </Text>
                    <Text bold sx={{
                      fontSize: 11.5,
                      fontWeight: 800,
                      color: row.isBase ? '#2B180E' : '#1E6B27',
                    }}>
                      {`${row.isBase ? '' : '+'}${row.value} ${t('HP')}`}
                    </Text>
                  </Box>
                ))}
              </Stack>
            </Box>
          )}
        >
          <Box sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.75,
            minWidth: 0,
            cursor: 'help',
          }}>
            <BruteHP hp={brute.hpValue} />
            <Text
              bold
              sx={{
                color: StatColor.hp,
                whiteSpace: 'nowrap',
                fontSize: 13,
                pr: 0.5,
              }}
            >
              {t('healthPoints')}
            </Text>
          </Box>
        </Tooltip>
        {/* STRENGTH */}
        <CellStats value={brute.strengthValue} stat="strength" />
        {/* AGILITY */}
        <CellStats value={brute.agilityValue} stat="agility" />
        {/* SPEED */}
        <CellStats value={brute.speedValue} stat="speed" />
      </Stack>
    </Box>
  );
};
