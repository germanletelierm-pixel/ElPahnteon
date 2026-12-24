import type { SxProps, Theme } from '@mui/material';

export const PANTHEON_COLORS = {
  parchment: '#F6E7C1',
  parchmentDark: '#EAD39C',
  slotEmpty: '#EFE0B9',
  wood: '#5C3A21',
  woodHover: '#482C18',
  woodBorder: '#8C6239',
  woodBorderSoft: '#A37B4E',
  woodBtnBorder: '#6E4B2A',
  headerText: '#FFF8E7',
  textPrimary: '#2B180E',
  textSecondary: '#5A3E28',
  greenPrimary: '#2E7D32',
  greenHover: '#1B5E20',
  orangePrimary: '#D85A1A',
  orangeHover: '#B5450E',
  secondaryBg: '#D9C28E',
  secondaryHover: '#CBB077',
  errorText: '#8B1E1E',
} as const;

export const PANTHEON_UI = {
  modalPaper: {
    bgcolor: PANTHEON_COLORS.parchment,
    color: PANTHEON_COLORS.textPrimary,
    border: `3px solid ${PANTHEON_COLORS.wood}`,
    borderRadius: 2,
    boxShadow: `0 12px 32px rgba(30, 15, 5, 0.55), inset 0 0 0 1.5px ${PANTHEON_COLORS.woodBorder}`,
    backgroundImage: 'none',
    overflow: 'hidden',
  } satisfies SxProps<Theme>,

  modalHeader: {
    bgcolor: PANTHEON_COLORS.wood,
    color: PANTHEON_COLORS.headerText,
    px: 2.5,
    py: 1.5,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 1,
    borderBottom: `2px solid ${PANTHEON_COLORS.woodHover}`,
  } satisfies SxProps<Theme>,

  modalHeaderTitle: {
    color: PANTHEON_COLORS.headerText,
    fontWeight: 800,
    fontSize: '18px',
    lineHeight: 1.2,
    display: 'flex',
    alignItems: 'center',
    gap: 1,
  } satisfies SxProps<Theme>,

  modalCloseIcon: {
    color: PANTHEON_COLORS.headerText,
    '&:hover': {
      bgcolor: 'rgba(255, 248, 231, 0.14)',
    },
  } satisfies SxProps<Theme>,

  cardEquipped: {
    bgcolor: PANTHEON_COLORS.parchmentDark,
    border: `1.5px solid ${PANTHEON_COLORS.woodBorder}`,
    borderRadius: 1.5,
  } satisfies SxProps<Theme>,

  slotEmpty: {
    bgcolor: PANTHEON_COLORS.slotEmpty,
    border: `1.5px dashed ${PANTHEON_COLORS.woodBorderSoft}`,
    borderRadius: 1.5,
  } satisfies SxProps<Theme>,

  primaryGreenBtn: {
    bgcolor: PANTHEON_COLORS.greenPrimary,
    color: '#FFFFFF',
    fontWeight: 800,
    borderBottom: '3px solid rgba(0, 0, 0, 0.3)',
    px: 2,
    '&:hover': {
      bgcolor: PANTHEON_COLORS.greenHover,
    },
    '&.Mui-disabled': {
      bgcolor: '#8C9B8E',
      color: '#F3F3F3',
      borderBottom: '3px solid rgba(0, 0, 0, 0.15)',
    },
  } satisfies SxProps<Theme>,

  primaryOrangeBtn: {
    bgcolor: PANTHEON_COLORS.orangePrimary,
    color: '#FFFFFF',
    fontWeight: 800,
    borderBottom: '3px solid rgba(0, 0, 0, 0.3)',
    px: 2,
    '&:hover': {
      bgcolor: PANTHEON_COLORS.orangeHover,
    },
    '&.Mui-disabled': {
      bgcolor: '#B98C75',
      color: '#F6E7C1',
      borderBottom: '3px solid rgba(0, 0, 0, 0.15)',
    },
  } satisfies SxProps<Theme>,

  secondaryBtn: {
    bgcolor: PANTHEON_COLORS.secondaryBg,
    border: `1.5px solid ${PANTHEON_COLORS.woodBtnBorder}`,
    color: PANTHEON_COLORS.textPrimary,
    fontWeight: 700,
    px: 2,
    '&:hover': {
      bgcolor: PANTHEON_COLORS.secondaryHover,
    },
    '&.Mui-disabled': {
      bgcolor: '#E5D8BA',
      color: '#7A634D',
      borderColor: '#A37B4E',
    },
  } satisfies SxProps<Theme>,
} as const;
