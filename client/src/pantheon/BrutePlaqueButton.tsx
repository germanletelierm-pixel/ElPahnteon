import { Box, BoxProps } from '@mui/material';
import React from 'react';
import { useNavigate } from 'react-router';
import {
  BrutePlaquePalette,
  BrutePlaqueVariant,
  getBrutePlaquePalette,
} from './plaqueAndStatHelpers';

export { getBrutePlaquePalette };
export type { BrutePlaquePalette, BrutePlaqueVariant };

export interface BrutePlaqueButtonProps extends Omit<BoxProps, 'onClick' | 'children'> {
  variant?: BrutePlaqueVariant;
  icon?: React.ReactNode;
  badgeDot?: boolean;
  subtitle?: React.ReactNode;
  fullWidth?: boolean;
  size?: 'sm' | 'md';
  disabled?: boolean;
  onClick?: () => void;
  to?: string;
  children: React.ReactNode;
}

/**
 * Hand-drawn cracked plaque button replicating the authentic silhouette of El Bruto's ARENA button
 * (derived from client/public/images/button.svg geometry).
 */
export const BrutePlaqueButton = ({
  variant = 'parchment',
  icon,
  badgeDot = false,
  subtitle,
  fullWidth = false,
  size = 'md',
  disabled = false,
  onClick,
  to,
  children,
  sx,
  ...rest
}: BrutePlaqueButtonProps) => {
  const navigate = useNavigate();
  const palette = getBrutePlaquePalette(variant);
  const minHeight = size === 'sm' ? 40 : 48;

  const handleClick = () => {
    if (disabled) {
      return;
    }

    if (onClick) {
      onClick();
    }

    if (to) {
      navigate(to);
    }
  };

  return (
    <Box
      component="button"
      type="button"
      disabled={disabled}
      onClick={handleClick}
      sx={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: fullWidth ? '100%' : 'auto',
        minWidth: fullWidth ? 0 : 126,
        minHeight,
        px: size === 'sm' ? 1.5 : 2,
        py: size === 'sm' ? 0.6 : 0.8,
        border: 'none',
        outline: 'none',
        background: 'transparent',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.62 : 1,
        color: palette.text,
        fontFamily: 'inherit',
        textAlign: 'center',
        verticalAlign: 'middle',
        userSelect: 'none',
        filter: 'drop-shadow(3px 3px 0px rgba(43, 24, 14, 0.38))',
        transition: 'transform 110ms ease, filter 110ms ease',
        '&:hover:not(:disabled)': {
          filter: 'drop-shadow(2px 2px 0px rgba(43, 24, 14, 0.45)) brightness(1.04)',
          transform: 'translateY(1px)',
        },
        '&:active:not(:disabled)': {
          filter: 'drop-shadow(1px 1px 0px rgba(43, 24, 14, 0.45)) brightness(0.96)',
          transform: 'translateY(2px)',
        },
        '&:focus-visible': {
          outline: '2px solid #FFD54F',
          outlineOffset: '2px',
          borderRadius: '6px',
        },
        ...sx,
      }}
      {...rest}
    >
      {/* Hand-drawn cracked plaque SVG background (exact aspect contour from button.svg) */}
      <Box
        component="svg"
        viewBox="3 -31 212 63"
        preserveAspectRatio="none"
        aria-hidden="true"
        sx={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          overflow: 'visible',
        }}
      >
        {/* Main plaque body with chipped right corner and jagged edge */}
        <path
          d={
            'M9 -19.5 L12 -22.5 L38.5 -23.6 L75.2 -22.9 L113.6 -22.95 L136.6 -23.3 '
            + 'L154.4 -21.9 L175.9 -23.25 L199.3 -21.85 Q207 -21.4 210.8 -19.1 '
            + 'L212.3 -16.1 L212.2 -3.6 L211.2 9.6 L210.7 16.5 L211.8 19.3 L210.9 23.6 '
            + 'Q209.6 28 207.8 28.6 L193.9 28.6 L192.6 25.8 L165.7 25.05 L150.6 25.35 '
            + 'L132.4 26.15 L92.3 26.4 L65.6 25.75 L62 26.35 L59 22.8 L57.9 25.65 '
            + 'Q45.9 23.85 33.5 25 L22.6 26.8 Q17 25.4 11.8 24.05 Q7.7 20.55 5.35 6.45 '
            + 'Q5.6 -4 7 -15.95 Z'
          }
          fill={palette.base}
          stroke={palette.stroke}
          strokeWidth={1.7}
          strokeLinejoin="round"
        />
        {/* Top sunlit bevel strip */}
        <path
          d={
            'M9 -19.5 L15.3 -27.9 L40.9 -28.95 L76.4 -28.25 L113.5 -28.3 L135.6 -28.65 '
            + 'L152.9 -27.25 L173.6 -28.6 L196.2 -27.2 Q204 -26.8 211.85 -17.95 '
            + 'L210.2 -19.5 Q204 -21.8 199.3 -21.85 L175.9 -23.25 L154.4 -21.9 '
            + 'L136.6 -23.3 L113.6 -22.95 L75.2 -22.9 L38.5 -23.6 L12 -22.5 Z'
          }
          fill={palette.bevel}
          stroke={palette.stroke}
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
        {/* Bottom-right chipped corner accent */}
        <path
          d={
            'M193.9 28.6 L195.3 24.6 L199.3 23.5 L199.15 20.6 '
            + 'L209 17.75 L211.75 19.35 L210.9 23.6 Q209.6 28 207.8 28.6 Z'
          }
          fill={palette.chip}
          stroke={palette.stroke}
          strokeWidth={1.2}
          strokeLinejoin="round"
        />
        {/* Subtle left crack */}
        <path
          d="M15.9 -11.6 Q20 -16 23.8 -17.8 L29.2 0.35 L33.7 17.1 M11.9 -1.6 L24.6 0.3 L28.5 1.1"
          fill="none"
          stroke={palette.crack}
          strokeWidth={1.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Subtle right surface fracture */}
        <path
          d="M128.3 14.3 L141.2 16.4 L147.9 -3.9 M141.2 16.4 L149.1 24.6 M141.2 16.4 L132.4 26.1"
          fill="none"
          stroke={palette.crack}
          strokeWidth={1.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Inner edge shadow line */}
        <path
          d="M12 22.8 L57.5 23.8 M63.5 24.3 L129.5 24.4 M153.5 23.5 L191.5 23.8"
          fill="none"
          stroke={palette.shade}
          strokeWidth={2}
          strokeLinecap="round"
          opacity={0.75}
        />
      </Box>

      {/* Foreground content */}
      <Box
        sx={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 0.15,
          pt: 0.45,
          pb: 0.15,
          width: '100%',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 0.6,
            fontWeight: 900,
            fontSize: size === 'sm' ? 11.5 : 13,
            lineHeight: 1.15,
            letterSpacing: 0.25,
            textTransform: 'uppercase',
            textShadow: variant === 'parchment' || variant === 'divine'
              ? '0 1px 0 rgba(255, 255, 255, 0.35)'
              : '0 1px 2px rgba(0, 0, 0, 0.55)',
          }}
        >
          {icon && (
            <Box
              component="span"
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                flexShrink: 0,
              }}
            >
              {icon}
            </Box>
          )}
          <Box component="span">{children}</Box>
        </Box>
        {subtitle && (
          <Box
            component="span"
            sx={{
              fontSize: 10.5,
              fontWeight: 700,
              lineHeight: 1.15,
              color: palette.subText,
              textShadow: variant === 'parchment' || variant === 'divine'
                ? 'none'
                : '0 1px 1px rgba(0, 0, 0, 0.45)',
            }}
          >
            {subtitle}
          </Box>
        )}
      </Box>

      {/* Claimable / action-available notification dot */}
      {badgeDot && (
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            top: -3,
            right: -2,
            zIndex: 2,
            width: 12,
            height: 12,
            borderRadius: '50%',
            bgcolor: '#FF3D00',
            border: '2px solid #FFF8E7',
            boxShadow: '0 0 8px rgba(255, 61, 0, 0.8)',
          }}
        />
      )}
    </Box>
  );
};
