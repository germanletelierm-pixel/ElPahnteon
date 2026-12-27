import {
  getEquipmentTemplateByKey,
  HERO_BEARD_STYLES,
  HERO_BODY_BUILDS,
  HERO_BODY_TATTOOS,
  HERO_CHEST_STARTERS,
  HERO_EYE_COLORS,
  HERO_EYE_PALETTES,
  HERO_EYE_SHAPES,
  HERO_EYEBROW_STYLES,
  HERO_FACE_SHAPES,
  HERO_FACIAL_SCARS,
  HERO_FOOTWEAR_STYLES,
  HERO_GENDERS,
  HERO_HAIR_ACCESSORIES,
  HERO_HAIR_COLORS,
  HERO_HAIR_PALETTES,
  HERO_HAIR_STYLES,
  HERO_MOUTH_STYLES,
  HERO_NOSE_SHAPES,
  HERO_OUTFIT_COLORS,
  HERO_OUTFIT_PALETTES,
  HERO_SKIRT_STARTERS,
  HERO_SKIN_PALETTES,
  HERO_SKIN_TONES,
  HERO_TATTOO_COLORS,
  HERO_TATTOO_PALETTES,
  HERO_WRIST_WRAP_STYLES,
  PANTHEON_ITEM_RARITIES,
  PANTHEON_ITEM_RARITY_ORDER,
  randomizeHeroAppearance,
  type PantheonHeroAppearance,
  type PantheonHeroEquippedVisuals,
} from '@labrute/core';
import type { EquipmentSlot, ItemRarity } from '@labrute/prisma';
import {
  Casino,
  CheckCircle,
  Checkroom,
  ContentCut,
  Face,
  Person,
  Shield,
} from '@mui/icons-material';
import {
  Box,
  Button,
  Chip,
  FormControlLabel,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BrutePlaqueButton } from '../BrutePlaqueButton';
import { PANTHEON_COLORS } from '../pantheonUiTheme';
import {
  HERO_BEARD_LABELS,
  HERO_BODY_TATTOO_LABELS,
  HERO_BUILD_LABELS,
  HERO_CHEST_LABELS,
  HERO_EYE_COLOR_LABELS,
  HERO_EYE_SHAPE_LABELS,
  HERO_EYEBROW_LABELS,
  HERO_FACE_SHAPE_LABELS,
  HERO_FOOTWEAR_LABELS,
  HERO_GENDER_LABELS,
  HERO_HAIR_ACCESSORY_LABELS,
  HERO_HAIR_COLOR_LABELS,
  HERO_HAIR_STYLE_LABELS,
  HERO_MOUTH_LABELS,
  HERO_NOSE_LABELS,
  HERO_OUTFIT_COLOR_LABELS,
  HERO_SCAR_LABELS,
  HERO_SKIRT_LABELS,
  HERO_SKIN_TONE_LABELS,
  HERO_TATTOO_COLOR_LABELS,
  HERO_WRIST_LABELS,
} from './heroLabels';
import { PantheonHeroSvg } from './PantheonHeroSvg';

type EditorTab = 'body' | 'face' | 'hair' | 'outfit' | 'summary';

const DEMO_EQUIPPED_BY_RARITY = (rarity: ItemRarity): PantheonHeroEquippedVisuals => ({
  helmet: {
    templateKey: rarity === 'legendary' ? 'olympian_helm' : 'spartan_helm',
    rarity,
  },
  armor: {
    templateKey: rarity === 'legendary' ? 'olympian_cuirass' : 'iron_cuirass',
    rarity,
  },
  amulet: {
    templateKey: rarity === 'epic' ? 'zeus_pendant' : 'gaia_amulet',
    rarity,
  },
  ring: {
    templateKey: rarity === 'mythic' ? 'ares_signet' : 'athena_band',
    rarity,
  },
});

const ORDERED_SLOTS: readonly EquipmentSlot[] = ['helmet', 'armor', 'amulet', 'ring'];

type OptionChipGridProps<T extends string> = {
  label: string;
  options: readonly T[];
  value: T;
  getLabel: (option: T) => string;
  onChange: (next: T) => void;
};

const OptionChipGrid = <T extends string>({
  label,
  options,
  value,
  getLabel,
  onChange,
}: OptionChipGridProps<T>) => (
  <Box sx={{ mb: 1.5 }}>
    <Typography
      sx={{
        fontSize: 11.5,
        fontWeight: 900,
        textTransform: 'uppercase',
        letterSpacing: 0.45,
        color: PANTHEON_COLORS.textSecondary,
        mb: 0.6,
      }}
    >
      {label}
    </Typography>
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(108px, 1fr))',
        gap: 0.65,
      }}
    >
      {options.map((opt) => {
        const active = opt === value;

        return (
          <Button
            key={opt}
            size="small"
            onClick={() => onChange(opt)}
            sx={{
              px: 0.9,
              py: 0.5,
              minHeight: 30,
              borderRadius: '6px',
              textTransform: 'none',
              fontSize: 11.5,
              fontWeight: active ? 900 : 700,
              lineHeight: 1.1,
              color: active ? '#FFF8E7' : PANTHEON_COLORS.textPrimary,
              bgcolor: active ? '#7A4924' : '#EFE0B9',
              border: `1.5px solid ${active ? '#3D220E' : '#A98353'}`,
              boxShadow: active
                ? 'inset 0 1px 0 rgba(255,220,160,0.28), 0 2px 4px rgba(30,15,5,0.28)'
                : 'none',
              '&:hover': {
                bgcolor: active ? '#5C3417' : '#E5D09D',
              },
            }}
          >
            {getLabel(opt)}
          </Button>
        );
      })}
    </Box>
  </Box>
  );

type SwatchRowProps<T extends string> = {
  label: string;
  options: readonly T[];
  value: T;
  getColor: (option: T) => string;
  getLabel: (option: T) => string;
  onChange: (next: T) => void;
};

const SwatchRow = <T extends string>({
  label,
  options,
  value,
  getColor,
  getLabel,
  onChange,
}: SwatchRowProps<T>) => (
  <Box sx={{ mb: 1.5 }}>
    <Typography
      sx={{
        fontSize: 11.5,
        fontWeight: 900,
        textTransform: 'uppercase',
        letterSpacing: 0.45,
        color: PANTHEON_COLORS.textSecondary,
        mb: 0.6,
      }}
    >
      {label}
    </Typography>
    <Stack direction="row" spacing={0.85} flexWrap="wrap" useFlexGap>
      {options.map((opt) => {
        const active = opt === value;

        return (
          <Tooltip key={opt} title={getLabel(opt)} arrow>
            <Box
              component="button"
              type="button"
              aria-label={getLabel(opt)}
              aria-pressed={active}
              onClick={() => onChange(opt)}
              sx={{
                width: 28,
                height: 28,
                p: 0,
                borderRadius: '50%',
                cursor: 'pointer',
                bgcolor: getColor(opt),
                border: active ? '3px solid #D85A1A' : '2px solid #3E2211',
                boxShadow: active
                  ? '0 0 0 2px #FFF8E7, 0 3px 6px rgba(0,0,0,0.4)'
                  : 'inset 0 2px 4px rgba(255,255,255,0.28), 0 1px 3px rgba(0,0,0,0.25)',
                transform: active ? 'scale(1.12)' : 'none',
                transition: 'transform 0.12s ease',
              }}
            />
          </Tooltip>
        );
      })}
    </Stack>
  </Box>
  );

const WingedMedallion = ({ flip = false }: { flip?: boolean }) => (
  <Box
    component="svg"
    viewBox="0 0 58 40"
    aria-hidden="true"
    sx={{
      width: {
        xs: 34,
        sm: 50,
      },
      height: {
        xs: 24,
        sm: 34,
      },
      flexShrink: 0,
      transform: flip ? 'scaleX(-1)' : undefined,
    }}
  >
    <path
      d="M52 20 L6 10 L18 19 L4 20 L20 24 L10 31 Z"
      fill="#E3B34C"
      stroke="#3E2211"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <circle cx="42" cy="20" r="11" fill="#C99232" stroke="#3E2211" strokeWidth="2.2" />
    <circle cx="42" cy="20" r="6" fill="#F5D376" stroke="#3E2211" strokeWidth="1.4" />
  </Box>
);

export type PantheonHeroEditorProps = {
  mode: 'create' | 'edit';
  appearance: PantheonHeroAppearance;
  onChange: (next: PantheonHeroAppearance) => void;
  localeKey: 'es' | 'en';
  equippedVisuals?: PantheonHeroEquippedVisuals | null;
  name?: string;
  onNameChange?: (name: string) => void;
  eventToggle?: React.ReactNode;
  isLoggedIn?: boolean;
  onLogin?: () => void;
  saving?: boolean;
  onSubmit: () => void;
  onCancel?: () => void;
};

export const PantheonHeroEditor = ({
  mode,
  appearance,
  onChange,
  localeKey,
  equippedVisuals,
  name = '',
  onNameChange,
  eventToggle,
  isLoggedIn = true,
  onLogin,
  saving = false,
  onSubmit,
  onCancel,
}: PantheonHeroEditorProps) => {
  const { t } = useTranslation();
  const [tab, setTab] = useState<EditorTab>('body');
  const [previewRarity, setPreviewRarity] = useState<ItemRarity | 'none'>('none');

  const update = <K extends keyof PantheonHeroAppearance>(
    key: K,
    value: PantheonHeroAppearance[K],
  ) => {
    onChange({
      ...appearance,
      [key]: value,
    });
  };

  const handleGenderChange = (nextGender: 'male' | 'female') => {
    if (nextGender === appearance.gender) {
      return;
    }

    onChange({
      ...appearance,
      gender: nextGender,
      beardStyle: nextGender === 'female' ? 'none' : appearance.beardStyle,
    });
  };

  const handleRandomize = () => {
    onChange(randomizeHeroAppearance(appearance.gender));
  };

  const stageEquipped = useMemo<PantheonHeroEquippedVisuals | undefined>(() => {
    if (mode === 'edit') {
      return equippedVisuals ?? undefined;
    }

    if (previewRarity === 'none') {
      return undefined;
    }

    return DEMO_EQUIPPED_BY_RARITY(previewRarity);
  }, [equippedVisuals, mode, previewRarity]);

  const tabItems: { key: EditorTab; label: string; icon: React.ReactElement }[] = [
    {
      key: 'body',
      label: t('pantheon.hero.tabBody'),
      icon: <Person sx={{ fontSize: 16 }} />,
    },
    {
      key: 'face',
      label: t('pantheon.hero.tabFace'),
      icon: <Face sx={{ fontSize: 16 }} />,
    },
    {
      key: 'hair',
      label: t('pantheon.hero.tabHair'),
      icon: <ContentCut sx={{ fontSize: 16 }} />,
    },
    {
      key: 'outfit',
      label: t('pantheon.hero.tabOutfit'),
      icon: <Checkroom sx={{ fontSize: 16 }} />,
    },
    {
      key: 'summary',
      label: t('pantheon.hero.tabSummary'),
      icon: <Shield sx={{ fontSize: 16 }} />,
    },
  ];

  const getSlotTitle = (slot: EquipmentSlot): string => {
    if (slot === 'armor') {
      return t('pantheon.equipment.slotArmor');
    }

    if (slot === 'helmet') {
      return t('pantheon.equipment.slotHelmet');
    }

    if (slot === 'amulet') {
      return t('pantheon.equipment.slotAmulet');
    }

    return t('pantheon.equipment.slotRing');
  };

  return (
    <Box
      sx={{
        width: '100%',
        boxSizing: 'border-box',
        borderRadius: '14px',
        border: '3px solid #5C3A21',
        bgcolor: '#F6E7C1',
        boxShadow: 'inset 0 0 0 2px #D6B77A, 0 12px 30px rgba(30, 15, 5, 0.45)',
        overflow: 'hidden',
      }}
    >
      {/* Top Carved Wood Banner Header */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: {
            xs: 0.75,
            sm: 1.5,
          },
          px: 1.5,
          py: 1,
          background: 'linear-gradient(180deg, #7C502A 0%, #5C3A21 55%, #462A15 100%)',
          borderBottom: '3px solid #351E0D',
          boxShadow: 'inset 0 2px 0 rgba(255,220,160,0.22)',
        }}
      >
        <WingedMedallion />
        <Typography
          sx={{
            color: '#FFF8E7',
            fontWeight: 900,
            fontSize: {
              xs: 14,
              sm: 18,
              md: 20,
            },
            letterSpacing: 0.8,
            textTransform: 'uppercase',
            textAlign: 'center',
            textShadow: '0 2px 4px rgba(0,0,0,0.65)',
          }}
        >
          {mode === 'create'
            ? t('pantheon.hero.titleCreate')
            : t('pantheon.hero.titleEdit')}
        </Typography>
        <WingedMedallion flip />
      </Box>

      {/* Main 2-Column Strict CSS Grid */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            md: 'minmax(275px, 40%) minmax(0, 60%)',
          },
          gap: 2,
          p: {
            xs: 1.5,
            sm: 2,
          },
          alignItems: 'stretch',
        }}
      >
        {/* LEFT COLUMN (~40%): Pedestal Preview + Identity Controls */}
        <Box
          sx={{
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1.25,
            p: 1.5,
            borderRadius: '10px',
            background: 'radial-gradient(circle at 50% 42%, #FAF0D5 0%, #E7CE98 72%, #D4B578 100%)',
            border: '2px solid #8C6239',
            boxShadow: 'inset 0 0 18px rgba(92,58,33,0.16)',
          }}
        >
          {/* Stone Disc Pedestal + Live Hero */}
          <Box
            sx={{
              position: 'relative',
              width: '100%',
              maxWidth: 250,
              minHeight: 292,
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'center',
              pb: '22px',
            }}
          >
            {/* Beveled Circular Stone Pedestal SVG */}
            <Box
              component="svg"
              viewBox="0 0 220 76"
              aria-hidden="true"
              sx={{
                position: 'absolute',
                bottom: 0,
                left: '50%',
                transform: 'translateX(-50%)',
                width: '96%',
                height: 'auto',
                zIndex: 0,
                pointerEvents: 'none',
              }}
            >
              <ellipse cx="110" cy="46" rx="102" ry="26" fill="#5D5146" stroke="#3E2211" strokeWidth="3" />
              <ellipse cx="110" cy="36" rx="100" ry="24" fill="#9E9386" stroke="#3E2211" strokeWidth="2.8" />
              <ellipse cx="110" cy="35" rx="78" ry="17" fill="#B5AA9C" stroke="#5A4F45" strokeWidth="1.5" />
              <path
                d="M110 12 L110 58 M34 22 L186 50 M186 22 L34 50 M10 36 L210 36"
                stroke="#5A4F45"
                strokeWidth="1.4"
                opacity="0.72"
              />
            </Box>

            <Box
              sx={{
                position: 'relative',
                zIndex: 2,
                width: 196,
                maxWidth: '100%',
              }}
            >
              <PantheonHeroSvg
                appearance={appearance}
                equippedVisuals={stageEquipped}
                label={name || t('pantheon.hero.previewAlt')}
              />
            </Box>
          </Box>

          {/* Gender Toggle */}
          <Stack direction="row" spacing={1} sx={{ width: '100%' }}>
            {HERO_GENDERS.map((g) => {
              const active = appearance.gender === g;

              return (
                <Button
                  key={g}
                  fullWidth
                  onClick={() => handleGenderChange(g)}
                  sx={{
                    py: 0.7,
                    fontWeight: 900,
                    fontSize: 13,
                    borderRadius: '8px',
                    textTransform: 'none',
                    color: active ? '#FFF8E7' : PANTHEON_COLORS.textPrimary,
                    bgcolor: active ? '#5C3A21' : '#EFE0B9',
                    border: `2px solid ${active ? '#D4AF37' : '#8C6239'}`,
                    '&:hover': {
                      bgcolor: active ? '#462A15' : '#E5D09D',
                    },
                  }}
                >
                  {HERO_GENDER_LABELS[g][localeKey]}
                </Button>
              );
            })}
          </Stack>

          {/* Build Toggle */}
          <Stack direction="row" spacing={0.75} sx={{ width: '100%' }}>
            {HERO_BODY_BUILDS.map((b) => {
              const active = appearance.bodyBuild === b;

              return (
                <Button
                  key={b}
                  fullWidth
                  size="small"
                  onClick={() => update('bodyBuild', b)}
                  sx={{
                    py: 0.5,
                    fontWeight: 800,
                    fontSize: 12,
                    borderRadius: '7px',
                    textTransform: 'none',
                    color: active ? '#FFF8E7' : PANTHEON_COLORS.textPrimary,
                    bgcolor: active ? '#A65423' : '#EFE0B9',
                    border: `1.5px solid ${active ? '#5A2A0E' : '#8C6239'}`,
                    '&:hover': {
                      bgcolor: active ? '#874118' : '#E5D09D',
                    },
                  }}
                >
                  {HERO_BUILD_LABELS[b][localeKey]}
                </Button>
              );
            })}
          </Stack>

          {/* Randomize */}
          <Button
            fullWidth
            startIcon={<Casino />}
            onClick={handleRandomize}
            sx={{
              py: 0.65,
              fontWeight: 900,
              fontSize: 13,
              borderRadius: '8px',
              textTransform: 'none',
              color: '#2B180E',
              bgcolor: '#E2C37E',
              border: '2px solid #7A4924',
              borderBottom: '3px solid #5C3417',
              '&:hover': {
                bgcolor: '#D8B364',
              },
            }}
          >
            {t('pantheon.hero.randomize')}
          </Button>

          {/* Name Input (Create Mode) */}
          {mode === 'create' && onNameChange && (
            <Stack spacing={0.75} sx={{ width: '100%' }}>
              <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                <Typography
                  sx={{
                    fontSize: 12,
                    fontWeight: 900,
                    textTransform: 'uppercase',
                    color: PANTHEON_COLORS.textPrimary,
                  }}
                >
                  {t('pantheon.hero.nameLabel')}
                </Typography>
                {eventToggle}
              </Stack>
              <TextField
                fullWidth
                size="small"
                value={name}
                placeholder={t('pantheon.hero.namePlaceholder')}
                onChange={(event) => onNameChange(event.target.value)}
                inputProps={{ maxLength: 16 }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    bgcolor: '#FFF9E8',
                    color: '#2B180E',
                    fontWeight: 800,
                    borderRadius: '8px',
                    '& fieldset': {
                      borderColor: '#7A4924',
                      borderWidth: 2,
                    },
                    '&:hover fieldset': {
                      borderColor: '#5C3A21',
                    },
                    '&.Mui-focused fieldset': {
                      borderColor: '#D85A1A',
                    },
                  },
                }}
              />
            </Stack>
          )}

          {/* Primary Action */}
          <Stack spacing={1} sx={{ width: '100%' }}>
            <BrutePlaqueButton
              variant="divine"
              fullWidth
              disabled={saving}
              onClick={onSubmit}
            >
              {mode === 'create'
                ? t('pantheon.hero.enterPantheon')
                : t('pantheon.hero.saveAppearance')}
            </BrutePlaqueButton>
            {mode === 'create' && !isLoggedIn && onLogin && (
              <BrutePlaqueButton
                variant="leather"
                size="sm"
                fullWidth
                onClick={onLogin}
              >
                {t('connect')}
              </BrutePlaqueButton>
            )}
            {mode === 'edit' && onCancel && (
              <BrutePlaqueButton
                variant="leather"
                size="sm"
                fullWidth
                disabled={saving}
                onClick={onCancel}
              >
                {t('cancel')}
              </BrutePlaqueButton>
            )}
          </Stack>
        </Box>

        {/* RIGHT COLUMN (~60%): 5 Organized Customization Tabs */}
        <Box
          sx={{
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            borderRadius: '10px',
            bgcolor: '#FBF1D6',
            border: '2px solid #8C6239',
            overflow: 'hidden',
          }}
        >
          {/* Tab Bar */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
              gap: 0.5,
              p: 0.75,
              bgcolor: '#6E4726',
              borderBottom: '2px solid #3D220E',
            }}
          >
            {tabItems.map((item) => {
              const active = tab === item.key;

              return (
                <Button
                  key={item.key}
                  size="small"
                  startIcon={item.icon}
                  onClick={() => setTab(item.key)}
                  sx={{
                    minWidth: 0,
                    px: 0.5,
                    py: 0.55,
                    fontSize: {
                      xs: 10.5,
                      sm: 11.5,
                    },
                    fontWeight: 900,
                    textTransform: 'none',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    borderRadius: '6px',
                    color: active ? '#2B180E' : '#FFF8E7',
                    bgcolor: active ? '#F6E7C1' : '#563519',
                    border: `1.5px solid ${active ? '#FFD54F' : '#3D220E'}`,
                    '&:hover': {
                      bgcolor: active ? '#FBF1D6' : '#7A4924',
                    },
                    '& .MuiButton-startIcon': {
                      mr: {
                        xs: 0.25,
                        sm: 0.5,
                      },
                    },
                  }}
                >
                  {item.label}
                </Button>
              );
            })}
          </Box>

          {/* Scrollable Tab Body */}
          <Box
            sx={{
              flex: 1,
              minHeight: 360,
              maxHeight: {
                xs: 'none',
                md: 500,
              },
              overflowY: 'auto',
              p: 1.75,
            }}
          >
            {tab === 'body' && (
              <>
                <OptionChipGrid
                  label={t('pantheon.hero.attrGender')}
                  options={HERO_GENDERS}
                  value={appearance.gender}
                  getLabel={(opt) => HERO_GENDER_LABELS[opt][localeKey]}
                  onChange={handleGenderChange}
                />
                <OptionChipGrid
                  label={t('pantheon.hero.attrBuild')}
                  options={HERO_BODY_BUILDS}
                  value={appearance.bodyBuild}
                  getLabel={(opt) => HERO_BUILD_LABELS[opt][localeKey]}
                  onChange={(val) => update('bodyBuild', val)}
                />
                <SwatchRow
                  label={t('pantheon.hero.attrSkinTone')}
                  options={HERO_SKIN_TONES}
                  value={appearance.skinTone}
                  getColor={(opt) => HERO_SKIN_PALETTES[opt].base}
                  getLabel={(opt) => HERO_SKIN_TONE_LABELS[opt][localeKey]}
                  onChange={(val) => update('skinTone', val)}
                />
                <OptionChipGrid
                  label={t('pantheon.hero.attrBodyTattoo')}
                  options={HERO_BODY_TATTOOS}
                  value={appearance.bodyTattoo}
                  getLabel={(opt) => HERO_BODY_TATTOO_LABELS[opt][localeKey]}
                  onChange={(val) => update('bodyTattoo', val)}
                />
                <SwatchRow
                  label={t('pantheon.hero.attrTattooColor')}
                  options={HERO_TATTOO_COLORS}
                  value={appearance.tattooColor}
                  getColor={(opt) => HERO_TATTOO_PALETTES[opt]}
                  getLabel={(opt) => HERO_TATTOO_COLOR_LABELS[opt][localeKey]}
                  onChange={(val) => update('tattooColor', val)}
                />
              </>
            )}

            {tab === 'face' && (
              <>
                <OptionChipGrid
                  label={t('pantheon.hero.attrFaceShape')}
                  options={HERO_FACE_SHAPES}
                  value={appearance.faceShape}
                  getLabel={(opt) => HERO_FACE_SHAPE_LABELS[opt][localeKey]}
                  onChange={(val) => update('faceShape', val)}
                />
                <OptionChipGrid
                  label={t('pantheon.hero.attrEyeShape')}
                  options={HERO_EYE_SHAPES}
                  value={appearance.eyeShape}
                  getLabel={(opt) => HERO_EYE_SHAPE_LABELS[opt][localeKey]}
                  onChange={(val) => update('eyeShape', val)}
                />
                <SwatchRow
                  label={t('pantheon.hero.attrEyeColor')}
                  options={HERO_EYE_COLORS}
                  value={appearance.eyeColor}
                  getColor={(opt) => HERO_EYE_PALETTES[opt].base}
                  getLabel={(opt) => HERO_EYE_COLOR_LABELS[opt][localeKey]}
                  onChange={(val) => update('eyeColor', val)}
                />
                <OptionChipGrid
                  label={t('pantheon.hero.attrEyebrows')}
                  options={HERO_EYEBROW_STYLES}
                  value={appearance.eyebrowStyle}
                  getLabel={(opt) => HERO_EYEBROW_LABELS[opt][localeKey]}
                  onChange={(val) => update('eyebrowStyle', val)}
                />
                <OptionChipGrid
                  label={t('pantheon.hero.attrNose')}
                  options={HERO_NOSE_SHAPES}
                  value={appearance.noseShape}
                  getLabel={(opt) => HERO_NOSE_LABELS[opt][localeKey]}
                  onChange={(val) => update('noseShape', val)}
                />
                <OptionChipGrid
                  label={t('pantheon.hero.attrMouth')}
                  options={HERO_MOUTH_STYLES}
                  value={appearance.mouthStyle}
                  getLabel={(opt) => HERO_MOUTH_LABELS[opt][localeKey]}
                  onChange={(val) => update('mouthStyle', val)}
                />
                <OptionChipGrid
                  label={t('pantheon.hero.attrScar')}
                  options={HERO_FACIAL_SCARS}
                  value={appearance.facialScar}
                  getLabel={(opt) => HERO_SCAR_LABELS[opt][localeKey]}
                  onChange={(val) => update('facialScar', val)}
                />
                <OptionChipGrid
                  label={t('pantheon.hero.attrBeard')}
                  options={HERO_BEARD_STYLES}
                  value={appearance.beardStyle}
                  getLabel={(opt) => HERO_BEARD_LABELS[opt][localeKey]}
                  onChange={(val) => update('beardStyle', val)}
                />
              </>
            )}

            {tab === 'hair' && (
              <>
                <Typography
                  sx={{
                    fontSize: 11.5,
                    fontWeight: 900,
                    textTransform: 'uppercase',
                    letterSpacing: 0.45,
                    color: PANTHEON_COLORS.textSecondary,
                    mb: 0.75,
                  }}
                >
                  {t('pantheon.hero.attrHairStyle')}
                </Typography>
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(90px, 1fr))',
                    gap: 0.85,
                    mb: 1.75,
                  }}
                >
                  {HERO_HAIR_STYLES.map((styleKey) => {
                    const active = appearance.hairStyle === styleKey;

                    const thumbAppearance: PantheonHeroAppearance = {
                      ...appearance,
                      hairStyle: styleKey,
                      showHelmet: false,
                    };

                    return (
                      <Box
                        key={styleKey}
                        component="button"
                        type="button"
                        aria-pressed={active}
                        onClick={() => update('hairStyle', styleKey)}
                        sx={{
                          p: 0.65,
                          borderRadius: '8px',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: 0.35,
                          bgcolor: active ? '#E4C37A' : '#EFE0B9',
                          border: active ? '2.5px solid #D85A1A' : '1.5px solid #A98353',
                          boxShadow: active ? '0 3px 8px rgba(43,24,14,0.25)' : 'none',
                          '&:hover': {
                            bgcolor: active ? '#E4C37A' : '#E6D2A1',
                          },
                        }}
                      >
                        <Box sx={{ width: 62 }}>
                          <PantheonHeroSvg
                            appearance={thumbAppearance}
                            crop="head"
                            showGroundShadow={false}
                            label={HERO_HAIR_STYLE_LABELS[styleKey][localeKey]}
                          />
                        </Box>
                        <Typography
                          sx={{
                            fontSize: 10.5,
                            fontWeight: 800,
                            color: PANTHEON_COLORS.textPrimary,
                            lineHeight: 1.1,
                            textAlign: 'center',
                          }}
                        >
                          {HERO_HAIR_STYLE_LABELS[styleKey][localeKey]}
                        </Typography>
                      </Box>
                    );
                  })}
                </Box>
                <SwatchRow
                  label={t('pantheon.hero.attrHairColor')}
                  options={HERO_HAIR_COLORS}
                  value={appearance.hairColor}
                  getColor={(opt) => HERO_HAIR_PALETTES[opt].base}
                  getLabel={(opt) => HERO_HAIR_COLOR_LABELS[opt][localeKey]}
                  onChange={(val) => update('hairColor', val)}
                />
                <OptionChipGrid
                  label={t('pantheon.hero.attrHairAccessory')}
                  options={HERO_HAIR_ACCESSORIES}
                  value={appearance.hairAccessory}
                  getLabel={(opt) => HERO_HAIR_ACCESSORY_LABELS[opt][localeKey]}
                  onChange={(val) => update('hairAccessory', val)}
                />
              </>
            )}

            {tab === 'outfit' && (
              <>
                <OptionChipGrid
                  label={t('pantheon.hero.attrChest')}
                  options={HERO_CHEST_STARTERS}
                  value={appearance.chestStarter}
                  getLabel={(opt) => HERO_CHEST_LABELS[opt][localeKey]}
                  onChange={(val) => update('chestStarter', val)}
                />
                <SwatchRow
                  label={t('pantheon.hero.attrChestColor')}
                  options={HERO_OUTFIT_COLORS}
                  value={appearance.chestColor}
                  getColor={(opt) => HERO_OUTFIT_PALETTES[opt].base}
                  getLabel={(opt) => HERO_OUTFIT_COLOR_LABELS[opt][localeKey]}
                  onChange={(val) => update('chestColor', val)}
                />
                <OptionChipGrid
                  label={t('pantheon.hero.attrSkirt')}
                  options={HERO_SKIRT_STARTERS}
                  value={appearance.skirtStarter}
                  getLabel={(opt) => HERO_SKIRT_LABELS[opt][localeKey]}
                  onChange={(val) => update('skirtStarter', val)}
                />
                <SwatchRow
                  label={t('pantheon.hero.attrSkirtColor')}
                  options={HERO_OUTFIT_COLORS}
                  value={appearance.skirtColor}
                  getColor={(opt) => HERO_OUTFIT_PALETTES[opt].base}
                  getLabel={(opt) => HERO_OUTFIT_COLOR_LABELS[opt][localeKey]}
                  onChange={(val) => update('skirtColor', val)}
                />
                <OptionChipGrid
                  label={t('pantheon.hero.attrFootwear')}
                  options={HERO_FOOTWEAR_STYLES}
                  value={appearance.footwearStyle}
                  getLabel={(opt) => HERO_FOOTWEAR_LABELS[opt][localeKey]}
                  onChange={(val) => update('footwearStyle', val)}
                />
                <OptionChipGrid
                  label={t('pantheon.hero.attrWristWraps')}
                  options={HERO_WRIST_WRAP_STYLES}
                  value={appearance.wristWrapStyle}
                  getLabel={(opt) => HERO_WRIST_LABELS[opt][localeKey]}
                  onChange={(val) => update('wristWrapStyle', val)}
                />
              </>
            )}

            {tab === 'summary' && (
              <Stack spacing={1.5}>
                {/* Helmet Visibility Toggle */}
                <Box
                  sx={{
                    p: 1.25,
                    borderRadius: 1.5,
                    bgcolor: '#EFE0B9',
                    border: '1.5px solid #8C6239',
                  }}
                >
                  <FormControlLabel
                    control={(
                      <Switch
                        checked={appearance.showHelmet}
                        onChange={(_event, checked) => update('showHelmet', checked)}
                        color="warning"
                      />
                    )}
                    label={(
                      <Box>
                        <Typography sx={{
                          fontSize: 13,
                          fontWeight: 900,
                          color: PANTHEON_COLORS.textPrimary,
                        }}>
                          {t('pantheon.equipment.showHelmet')}
                        </Typography>
                        <Typography sx={{
                          fontSize: 11,
                          fontWeight: 600,
                          color: PANTHEON_COLORS.textSecondary,
                        }}>
                          {t('pantheon.equipment.showHelmetHint')}
                        </Typography>
                      </Box>
                    )}
                    sx={{ m: 0 }}
                  />
                </Box>

                {/* Creation Mode Rarity Demo Preview */}
                {mode === 'create' && (
                  <Box
                    sx={{
                      p: 1.25,
                      borderRadius: 1.5,
                      bgcolor: '#EFE0B9',
                      border: '1.5px solid #8C6239',
                    }}
                  >
                    <Typography sx={{
                      fontSize: 12,
                      fontWeight: 900,
                      color: PANTHEON_COLORS.textPrimary,
                      mb: 0.4,
                    }}>
                      {t('pantheon.hero.previewGearTitle')}
                    </Typography>
                    <Typography sx={{
                      fontSize: 11,
                      fontWeight: 600,
                      color: PANTHEON_COLORS.textSecondary,
                      mb: 0.85,
                    }}>
                      {t('pantheon.hero.previewGearHint')}
                    </Typography>
                    <Stack direction="row" spacing={0.65} flexWrap="wrap" useFlexGap>
                      <Button
                        size="small"
                        onClick={() => setPreviewRarity('none')}
                        sx={{
                          textTransform: 'none',
                          fontWeight: 800,
                          fontSize: 11,
                          color: previewRarity === 'none' ? '#FFF8E7' : PANTHEON_COLORS.textPrimary,
                          bgcolor: previewRarity === 'none' ? '#5C3A21' : '#FBF1D6',
                          border: '1.5px solid #8C6239',
                        }}
                      >
                        {t('pantheon.hero.previewNone')}
                      </Button>
                      {PANTHEON_ITEM_RARITY_ORDER.map((r) => {
                        const meta = PANTHEON_ITEM_RARITIES[r];
                        const active = previewRarity === r;

                        return (
                          <Button
                            key={r}
                            size="small"
                            onClick={() => setPreviewRarity(r)}
                            sx={{
                              textTransform: 'none',
                              fontWeight: 800,
                              fontSize: 11,
                              color: active ? '#FFFFFF' : meta.text,
                              bgcolor: active ? meta.border : meta.bg,
                              border: `1.5px solid ${meta.border}`,
                            }}
                          >
                            {meta.label[localeKey]}
                          </Button>
                        );
                      })}
                    </Stack>
                  </Box>
                )}

                {/* 4 Visible Equipment Slots Summary */}
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                    gap: 1,
                  }}
                >
                  {ORDERED_SLOTS.map((slot) => {
                    const eq = stageEquipped?.[slot];
                    const tpl = eq ? getEquipmentTemplateByKey(eq.templateKey) : null;
                    const rarity = eq ? PANTHEON_ITEM_RARITIES[eq.rarity] : null;

                    return (
                      <Box
                        key={slot}
                        sx={{
                          p: 1,
                          borderRadius: 1.5,
                          bgcolor: '#EFE0B9',
                          border: `2px solid ${rarity ? rarity.border : '#A98353'}`,
                        }}
                      >
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Typography sx={{
                            fontSize: 11.5,
                            fontWeight: 900,
                            color: PANTHEON_COLORS.textPrimary,
                          }}>
                            {getSlotTitle(slot)}
                          </Typography>
                          {eq && <CheckCircle sx={{
                            fontSize: 14,
                            color: '#2E7D32',
                          }} />}
                        </Stack>
                        <Typography sx={{
                          fontSize: 11,
                          fontWeight: 700,
                          color: PANTHEON_COLORS.textSecondary,
                        }}>
                          {tpl ? tpl.name[localeKey] : t('pantheon.equipment.emptySlot')}
                        </Typography>
                      </Box>
                    );
                  })}
                </Box>

                {/* Active Trait Chips Summary */}
                <Box>
                  <Typography sx={{
                    fontSize: 11.5,
                    fontWeight: 900,
                    textTransform: 'uppercase',
                    color: PANTHEON_COLORS.textSecondary,
                    mb: 0.6,
                  }}>
                    {t('pantheon.hero.summaryTraits')}
                  </Typography>
                  <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                    {[
                      HERO_GENDER_LABELS[appearance.gender][localeKey],
                      HERO_BUILD_LABELS[appearance.bodyBuild][localeKey],
                      HERO_SKIN_TONE_LABELS[appearance.skinTone][localeKey],
                      HERO_HAIR_STYLE_LABELS[appearance.hairStyle][localeKey],
                      HERO_HAIR_COLOR_LABELS[appearance.hairColor][localeKey],
                      HERO_EYE_COLOR_LABELS[appearance.eyeColor][localeKey],
                      HERO_SCAR_LABELS[appearance.facialScar][localeKey],
                      HERO_BEARD_LABELS[appearance.beardStyle][localeKey],
                      HERO_CHEST_LABELS[appearance.chestStarter][localeKey],
                      HERO_SKIRT_LABELS[appearance.skirtStarter][localeKey],
                      HERO_FOOTWEAR_LABELS[appearance.footwearStyle][localeKey],
                    ].map((chipText) => (
                      <Chip
                        key={chipText}
                        size="small"
                        label={chipText}
                        sx={{
                          bgcolor: '#EAD39C',
                          color: PANTHEON_COLORS.textPrimary,
                          fontWeight: 800,
                          fontSize: 10.5,
                          border: '1px solid #8C6239',
                        }}
                      />
                    ))}
                  </Stack>
                </Box>
              </Stack>
            )}
          </Box>
        </Box>
      </Box>
    </Box>
  );
};
