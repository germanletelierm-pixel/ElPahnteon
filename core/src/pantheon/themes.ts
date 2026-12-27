import type { PantheonLocalizedText } from './gods.js';

export type PantheonCellThemeId =
  | 'classic_colosseum'
  | 'sunset_arena'
  | 'zeus_sanctuary'
  | 'ares_forge'
  | 'hades_underworld';

export type PantheonCellThemeDefinition = {
  id: PantheonCellThemeId;
  name: PantheonLocalizedText;
  description: PantheonLocalizedText;
  free: boolean;
  priceDiamonds: number;
  imagePath: string;
  palette: {
    skyGradient: string;
    horizonGlow: string;
    archSilhouetteColor: string;
    columnHighlight: string;
    vignetteColor: string;
    accentColor: string;
    swatchColor: string;
  };
};

export const PANTHEON_DEFAULT_CELL_THEME: PantheonCellThemeId = 'classic_colosseum';

export const PANTHEON_FREE_CELL_THEMES: readonly PantheonCellThemeId[] = [
  'classic_colosseum',
  'sunset_arena',
];

export const PANTHEON_CELL_THEMES: readonly PantheonCellThemeDefinition[] = [
  {
    id: 'classic_colosseum',
    name: {
      es: 'Arena Clásica Remasterizada',
      en: 'Classic Colosseum Remastered',
    },
    description: {
      es: 'Muros de arenisca cálida y arcos antiguos iluminados por el sol del mediodía.',
      en: 'Warm sandstone walls and ancient arches bathed in midday sunlight.',
    },
    free: true,
    priceDiamonds: 0,
    imagePath: '/images/themes/classic_colosseum.webp',
    palette: {
      skyGradient: 'linear-gradient(180deg, #F6DC9D 0%, #E7A863 42%, #C97A3C 78%, #7F4420 100%)',
      horizonGlow: 'radial-gradient(ellipse at 50% 35%, rgba(255, 240, 180, 0.55) 0%, transparent 65%)',
      archSilhouetteColor: '#8B4F28',
      columnHighlight: 'rgba(255, 224, 155, 0.28)',
      vignetteColor: 'rgba(60, 26, 8, 0.42)',
      accentColor: '#E5A93B',
      swatchColor: '#D98E45',
    },
  },
  {
    id: 'sunset_arena',
    name: {
      es: 'Atardecer del Coliseo',
      en: 'Colosseum Sunset',
    },
    description: {
      es: 'Cielo carmesí y sombras doradas mientras la multitud aguarda el duelo final.',
      en: 'Crimson skies and golden shadows as the crowd awaits the final duel.',
    },
    free: true,
    priceDiamonds: 0,
    imagePath: '/images/themes/sunset_arena.webp',
    palette: {
      skyGradient: 'linear-gradient(180deg, #4B1D3F 0%, #9E3439 36%, #E0723A 70%, #531F18 100%)',
      horizonGlow: 'radial-gradient(ellipse at 50% 42%, rgba(255, 169, 77, 0.5) 0%, transparent 62%)',
      archSilhouetteColor: '#4A1D1B',
      columnHighlight: 'rgba(255, 173, 102, 0.26)',
      vignetteColor: 'rgba(32, 9, 14, 0.55)',
      accentColor: '#F48C37',
      swatchColor: '#B84A39',
    },
  },
  {
    id: 'zeus_sanctuary',
    name: {
      es: 'Santuario de Zeus',
      en: 'Sanctuary of Zeus',
    },
    description: {
      es: 'Columnas de mármol sobre las nubes cruzadas por relámpagos celestes.',
      en: 'Marble columns above the clouds crossed by electric sky bolts.',
    },
    free: false,
    priceDiamonds: 150,
    imagePath: '/images/themes/zeus_sanctuary.webp',
    palette: {
      skyGradient: 'linear-gradient(180deg, #102542 0%, #1C4E80 42%, #3B82B6 74%, #1A2F4B 100%)',
      horizonGlow: 'radial-gradient(ellipse at 50% 25%, rgba(162, 224, 255, 0.5) 0%, transparent 60%)',
      archSilhouetteColor: '#1B3350',
      columnHighlight: 'rgba(186, 232, 255, 0.34)',
      vignetteColor: 'rgba(9, 20, 38, 0.56)',
      accentColor: '#67C6FF',
      swatchColor: '#2B6DA3',
    },
  },
  {
    id: 'ares_forge',
    name: {
      es: 'Forja de Ares',
      en: 'Forge of Ares',
    },
    description: {
      es: 'Basalto negro, brasas encendidas y estandartes de guerra carmesí.',
      en: 'Black basalt, glowing embers, and crimson war banners.',
    },
    free: false,
    priceDiamonds: 150,
    imagePath: '/images/themes/ares_forge.webp',
    palette: {
      skyGradient: 'linear-gradient(180deg, #240D0B 0%, #5B1914 40%, #A93418 74%, #2B0D09 100%)',
      horizonGlow: 'radial-gradient(ellipse at 50% 60%, rgba(255, 112, 34, 0.48) 0%, transparent 65%)',
      archSilhouetteColor: '#28110E',
      columnHighlight: 'rgba(255, 118, 48, 0.28)',
      vignetteColor: 'rgba(22, 6, 4, 0.62)',
      accentColor: '#F0562B',
      swatchColor: '#8B2616',
    },
  },
  {
    id: 'hades_underworld',
    name: {
      es: 'Inframundo de Hades',
      en: 'Hades Underworld',
    },
    description: {
      es: 'Pilares de obsidiana junto al río Estigia bajo una neblina espectral.',
      en: 'Obsidian pillars beside the river Styx beneath spectral mist.',
    },
    free: false,
    priceDiamonds: 200,
    imagePath: '/images/themes/hades_underworld.webp',
    palette: {
      skyGradient: 'linear-gradient(180deg, #120B24 0%, #2B174A 40%, #4E2A73 74%, #131122 100%)',
      horizonGlow: 'radial-gradient(ellipse at 50% 45%, rgba(169, 112, 255, 0.42) 0%, transparent 64%)',
      archSilhouetteColor: '#19102A',
      columnHighlight: 'rgba(184, 146, 255, 0.28)',
      vignetteColor: 'rgba(10, 6, 20, 0.65)',
      accentColor: '#A970FF',
      swatchColor: '#48286B',
    },
  },
];

const THEME_ID_SET = new Set<string>(PANTHEON_CELL_THEMES.map((theme) => theme.id));

export const isPantheonCellThemeId = (value: unknown): value is PantheonCellThemeId => (
  typeof value === 'string' && THEME_ID_SET.has(value)
);

export const getPantheonCellTheme = (
  themeId: string | null | undefined,
): PantheonCellThemeDefinition => {
  const matched = PANTHEON_CELL_THEMES.find((theme) => theme.id === themeId);

  return matched ?? PANTHEON_CELL_THEMES[0] as PantheonCellThemeDefinition;
};

export type PantheonUpdateThemeResponse = {
  activeCellTheme: PantheonCellThemeId;
  unlockedCellThemes: string[];
  diamonds: number;
};

export type PantheonPanelSkinId = 'classic_wood' | 'olympus_marble';

export type PantheonPanelSkinDefinition = {
  id: PantheonPanelSkinId;
  name: PantheonLocalizedText;
  description: PantheonLocalizedText;
  swatchColor: string;
  backdropImage: string;
  headerBannerImage: string;
  recruitPlaqueImage: string;
  frameTextureImage: string;
  headerFriezeImage: string;
  palette: {
    outerBorder: string;
    outerFrameBg: string;
    panelBg: string;
    panelText: string;
    panelTextSecondary: string;
    cardBg: string;
    cardBorder: string;
    cardHoverBorder: string;
    headerBannerBg: string;
    headerBannerBorder: string;
    headerTitleColor: string;
    headerTitleShadow: string;
    headerAccentBg: string;
    headerAccentColor: string;
    headerStatBg: string;
    headerStatBorder: string;
    headerStatLabel: string;
    headerStatValue: string;
    recruitTitleBg: string;
    recruitTitleColor: string;
    recruitBoxBg: string;
    recruitBoxBorder: string;
    recruitBoxText: string;
    arenaBadgeBg: string;
    arenaBadgeColor: string;
    arenaBadgeBorder: string;
  };
};

export const PANTHEON_DEFAULT_PANEL_SKIN: PantheonPanelSkinId = 'classic_wood';

export const PANTHEON_PANEL_SKINS: readonly PantheonPanelSkinDefinition[] = [
  {
    id: 'classic_wood',
    name: {
      es: 'Coliseo Clásico (Madera)',
      en: 'Classic Colosseum (Wood)',
    },
    description: {
      es: 'Arcos de coliseo cálido, tablones de madera claveteada y pergamino tradicional.',
      en: 'Warm colosseum arches, riveted wooden planks, and classic parchment.',
    },
    swatchColor: '#8B5A2B',
    backdropImage: '/images/panels/classic_wood_backdrop.webp',
    headerBannerImage: '/images/panels/rank_banner_wood.png',
    recruitPlaqueImage: '/images/panels/recruit_clan_plaque.png',
    frameTextureImage: '/images/panels/classic_wood_frame.png',
    headerFriezeImage: '/images/panels/classic_wood_header.png',
    palette: {
      outerBorder: '#4A2C14',
      outerFrameBg: '#8E6239',
      panelBg: '#EEDAB1',
      panelText: '#2B180E',
      panelTextSecondary: '#5A3E28',
      cardBg: '#F6E6C2',
      cardBorder: '#8C6239',
      cardHoverBorder: '#D85A1A',
      headerBannerBg: '#6B4323',
      headerBannerBorder: '#3B2311',
      headerTitleColor: '#FFF8E7',
      headerTitleShadow: '0 2px 4px rgba(0, 0, 0, 0.72)',
      headerAccentBg: '#4A2E17',
      headerAccentColor: '#FFE082',
      headerStatBg: 'rgba(246, 231, 193, 0.94)',
      headerStatBorder: '#5C3A21',
      headerStatLabel: '#5A3E28',
      headerStatValue: '#2B180E',
      recruitTitleBg: '#5C3A21',
      recruitTitleColor: '#FFF8E7',
      recruitBoxBg: '#F6E7C1',
      recruitBoxBorder: '#6E4B2A',
      recruitBoxText: '#2B180E',
      arenaBadgeBg: '#2E7D32',
      arenaBadgeColor: '#FFFFFF',
      arenaBadgeBorder: '#1B4B1E',
    },
  },
  {
    id: 'olympus_marble',
    name: {
      es: 'Templo del Olimpo (Mármol)',
      en: 'Olympus Temple (Marble)',
    },
    description: {
      es: 'Columnas griegas de mármol blanco, filigrana dorada y acentos azul real.',
      en: 'White marble Greek columns, gold filigree, and royal blue accents.',
    },
    swatchColor: '#1E62A8',
    backdropImage: '/images/panels/olympus_marble_backdrop.webp',
    headerBannerImage: '/images/panels/olympus_marble_header.png',
    recruitPlaqueImage: '/images/panels/olympus_marble_frame.png',
    frameTextureImage: '/images/panels/olympus_marble_frame.png',
    headerFriezeImage: '/images/panels/olympus_marble_header.png',
    palette: {
      outerBorder: '#B08A2E',
      outerFrameBg: '#E6DEC9',
      panelBg: '#F7F3E9',
      panelText: '#1F2A38',
      panelTextSecondary: '#4A5668',
      cardBg: '#FFFFFF',
      cardBorder: '#C9A23F',
      cardHoverBorder: '#1E62A8',
      headerBannerBg: '#1C3F6E',
      headerBannerBorder: '#C9A23F',
      headerTitleColor: '#FFFDF5',
      headerTitleShadow: '0 2px 4px rgba(10, 22, 42, 0.72)',
      headerAccentBg: '#102B50',
      headerAccentColor: '#FFE082',
      headerStatBg: 'rgba(255, 252, 244, 0.96)',
      headerStatBorder: '#C9A23F',
      headerStatLabel: '#4A5668',
      headerStatValue: '#132B4C',
      recruitTitleBg: '#1E62A8',
      recruitTitleColor: '#FFFFFF',
      recruitBoxBg: '#FFFDF7',
      recruitBoxBorder: '#C9A23F',
      recruitBoxText: '#1F2A38',
      arenaBadgeBg: '#1E62A8',
      arenaBadgeColor: '#FFFFFF',
      arenaBadgeBorder: '#C9A23F',
    },
  },
];

const PANEL_SKIN_ID_SET = new Set<string>(PANTHEON_PANEL_SKINS.map((skin) => skin.id));

export const isPantheonPanelSkinId = (value: unknown): value is PantheonPanelSkinId => (
  typeof value === 'string' && PANEL_SKIN_ID_SET.has(value)
);

export const getPantheonPanelSkin = (
  skinId: string | null | undefined,
): PantheonPanelSkinDefinition => {
  const matched = PANTHEON_PANEL_SKINS.find((skin) => skin.id === skinId);

  return matched ?? PANTHEON_PANEL_SKINS[0] as PantheonPanelSkinDefinition;
};

export type PantheonUpdatePanelSkinResponse = {
  activePanelSkin: PantheonPanelSkinId;
};
