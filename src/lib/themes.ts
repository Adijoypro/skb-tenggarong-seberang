export type ThemeId = 'flagship' | 'obsidian' | 'champagne' | 'emerald';

export interface ThemePreset {
  id: ThemeId;
  name: string;
  tagline: string;
  isDark: boolean;
  swatches: [string, string, string]; // [canvas, band/ink, accent]
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'flagship',
    name: 'Cinematic Alabaster',
    tagline: 'Alabaster • Jet Ink • Ocean Sky',
    isDark: false,
    swatches: ['#FAFAF9', '#09090B', '#0284C7'],
  },
  {
    id: 'obsidian',
    name: 'Obsidian Carbon',
    tagline: 'Deep Carbon • Smoked Glass • Cyan',
    isDark: true,
    swatches: ['#09090B', '#14161B', '#38BDF8'],
  },
  {
    id: 'champagne',
    name: 'Velvet Champagne',
    tagline: 'Velvet Dark • Ivory • Satin Gold',
    isDark: true,
    swatches: ['#0B0C10', '#161821', '#E5C992'],
  },
  {
    id: 'emerald',
    name: 'Borneo Matcha',
    tagline: 'Botanical Cream • Deep Pine • Viridian',
    isDark: false,
    swatches: ['#F6F8F4', '#0C2218', '#059669'],
  },
];

export const VALID_THEME_IDS: ThemeId[] = THEME_PRESETS.map((t) => t.id);

export const DARK_THEME_IDS: ThemeId[] = THEME_PRESETS.filter((t) => t.isDark).map((t) => t.id);

export function isDarkTheme(id: ThemeId): boolean {
  return DARK_THEME_IDS.includes(id);
}

/**
 * Normalizes current and legacy theme IDs safely so stored DB/localStorage values never break.
 */
export function normalizeThemeId(value?: string | null): ThemeId {
  if (!value) return 'flagship';
  if (VALID_THEME_IDS.includes(value as ThemeId)) {
    return value as ThemeId;
  }
  if (value === 'midnight') return 'obsidian';
  if (value === 'heritage' || value === 'editorial') return 'flagship';
  return 'flagship';
}
