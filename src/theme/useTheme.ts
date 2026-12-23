import { useColorScheme } from 'react-native';
import { palette, categoryColor, categorySoft, shadow, type Palette } from './tokens';
import { usePreferences } from '../state/preferences';
import type { EventCategory } from '../domain/types';

export interface Theme {
  colors: Palette;
  scheme: 'light' | 'dark';
  toggleScheme: () => void;
  shadow: { subtle: object; card: object; lifted: object };
}

export function useTheme(): Theme {
  const system = useColorScheme() === 'dark' ? 'dark' : 'light';
  let themeChoice: 'system' | 'light' | 'dark' = 'system';
  let setThemeChoice: ((c: 'system' | 'light' | 'dark') => void) | null = null;
  try {
    const prefs = usePreferences();
    themeChoice = prefs.themeChoice;
    setThemeChoice = prefs.setThemeChoice;
  } catch {
    // RootLayout calls useTheme above PreferencesProvider; fall back to system.
  }

  const scheme: 'light' | 'dark' = themeChoice === 'system' ? system : themeChoice;

  return {
    colors: palette[scheme],
    scheme,
    toggleScheme: () => {
      if (setThemeChoice) setThemeChoice(scheme === 'dark' ? 'light' : 'dark');
    },
    shadow:
      scheme === 'light'
        ? { subtle: shadow.subtle, card: shadow.card, lifted: shadow.lifted }
        : { subtle: shadow.none, card: shadow.none, lifted: shadow.none },
  };
}

export function useCategoryColor(): (category: EventCategory) => string {
  const { scheme } = useTheme();
  return (category) => categoryColor[category][scheme];
}

export function useCategorySoft(): (category: EventCategory) => string {
  const { scheme } = useTheme();
  return (category) => categorySoft[category][scheme];
}
