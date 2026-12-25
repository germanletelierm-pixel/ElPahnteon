export type BrutePlaqueVariant =
  | 'parchment'
  | 'leather'
  | 'forge'
  | 'divine'
  | 'ranked'
  | 'work';

export type BrutePlaquePalette = {
  base: string;
  bevel: string;
  shade: string;
  chip: string;
  stroke: string;
  crack: string;
  text: string;
  subText: string;
};

const PLAQUE_PALETTES: Record<BrutePlaqueVariant, BrutePlaquePalette> = {
  parchment: {
    base: '#FAF8C3',
    bevel: '#F8ED8F',
    shade: '#D9CD9E',
    chip: '#E4D5B4',
    stroke: '#4B2C16',
    crack: 'rgba(51, 1, 1, 0.28)',
    text: '#5C2D16',
    subText: '#7A4924',
  },
  leather: {
    base: '#8A5229',
    bevel: '#A96B3B',
    shade: '#683B1B',
    chip: '#583015',
    stroke: '#3A1E0C',
    crack: 'rgba(35, 14, 4, 0.35)',
    text: '#FFF6DC',
    subText: '#F5DFB0',
  },
  forge: {
    base: '#CE5922',
    bevel: '#E8773B',
    shade: '#9E3E12',
    chip: '#83310D',
    stroke: '#4B1D08',
    crack: 'rgba(55, 15, 2, 0.35)',
    text: '#FFF8EA',
    subText: '#FFE1BD',
  },
  divine: {
    base: '#D9A738',
    bevel: '#F4CE6A',
    shade: '#A8791A',
    chip: '#C49228',
    stroke: '#4B2C16',
    crack: 'rgba(75, 44, 22, 0.32)',
    text: '#2B1606',
    subText: '#4B2C16',
  },
  ranked: {
    base: '#9E2A22',
    bevel: '#C44237',
    shade: '#731B15',
    chip: '#5C130F',
    stroke: '#3B0F0B',
    crack: 'rgba(40, 6, 4, 0.36)',
    text: '#FFF5E4',
    subText: '#FFD9CF',
  },
  work: {
    base: '#5E6B38',
    bevel: '#7B8A4D',
    shade: '#434D26',
    chip: '#363F1E',
    stroke: '#2B3016',
    crack: 'rgba(26, 30, 12, 0.34)',
    text: '#F7F3DC',
    subText: '#E2E4BE',
  },
};

export const getBrutePlaquePalette = (
  variant: BrutePlaqueVariant = 'parchment',
): BrutePlaquePalette => PLAQUE_PALETTES[variant];

/**
 * Resolves the heat-bar color for a single 1..10 stat pip.
 * Clamps high-level values (e.g. Level 1000 stats above 310) to the highest defined
 * heat tier so all 10 blocks remain solidly filled instead of turning blank/white.
 */
export const resolveStatBarBlockColor = (
  heat: readonly (string | null | undefined)[],
  value: number,
  blockIndex: number,
): string | null => {
  let maxTierIndex = -1;

  for (let i = heat.length - 1; i >= 0; i--) {
    if (heat[i]) {
      maxTierIndex = i;
      break;
    }
  }

  if (maxTierIndex < 0) {
    return null;
  }

  const safeValue = Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
  const statDividedByTen = Math.floor(safeValue / 10);

  if (statDividedByTen >= maxTierIndex) {
    return heat[maxTierIndex] ?? null;
  }

  const baseColor = heat[statDividedByTen] ?? null;

  const excessColor = heat[Math.min(maxTierIndex, statDividedByTen + 1)]
    ?? heat[maxTierIndex]
    ?? null;

  return safeValue % 10 >= blockIndex
    ? excessColor
    : baseColor;
};
