import React, { createContext, useContext, useEffect, useState } from 'react';

export type ThemeId =
  | 'light'
  | 'premium-blue'
  | 'neon-blue'
  | 'cyberpunk'
  | 'midnight'
  | 'aurora';

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  description: string;
  badge?: string;
  isLight?: boolean;
  swatches: {
    bg: string;
    surface: string;
    accent: string;
    accent2: string;
  };
}

export const THEMES: ThemeMeta[] = [
  {
    id: 'light',
    name: 'Classic Light',
    description: 'Clean white cards, subtle slate borders, and crisp indigo accents.',
    badge: 'Default',
    isLight: true,
    swatches: {
      bg: '#f8fafc',
      surface: '#ffffff',
      accent: '#4f46e5',
      accent2: '#4338ca',
    },
  },
  {
    id: 'premium-blue',
    name: 'Premium Blue',
    description: 'Deep obsidian navy with electric sky-blue and cyan highlights.',
    swatches: {
      bg: '#06090f',
      surface: '#091225',
      accent: '#38bdf8',
      accent2: '#06b6d4',
    },
  },
  {
    id: 'neon-blue',
    name: 'Neon Blue',
    description: 'High-contrast midnight canvas with vivid cobalt and ice-blue accents.',
    swatches: {
      bg: '#030712',
      surface: '#08112a',
      accent: '#60a5fa',
      accent2: '#2563eb',
    },
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk',
    description: 'Dark carbon-violet backdrop paired with cyan and magenta accents.',
    swatches: {
      bg: '#090612',
      surface: '#140b26',
      accent: '#22d3ee',
      accent2: '#ec4899',
    },
  },
  {
    id: 'midnight',
    name: 'Midnight',
    description: 'Calm slate-obsidian aesthetic with understated indigo accents.',
    swatches: {
      bg: '#0b0f19',
      surface: '#111827',
      accent: '#818cf8',
      accent2: '#6366f1',
    },
  },
  {
    id: 'aurora',
    name: 'Aurora',
    description: 'Deep teal-night surfaces with emerald and aqua highlights.',
    swatches: {
      bg: '#040d10',
      surface: '#081a1f',
      accent: '#2dd4bf',
      accent2: '#10b981',
    },
  },
];

const VALID_THEME_IDS = new Set<ThemeId>(THEMES.map((t) => t.id));
const STORAGE_KEY = 'studyshare_theme';

interface ThemeContextValue {
  theme: ThemeId;
  isLight: boolean;
  setTheme: (theme: ThemeId) => void;
  cycleTheme: () => void;
  activeThemeMeta: ThemeMeta;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>(() => {
    const saved = localStorage.getItem(STORAGE_KEY) as ThemeId | null;
    if (saved && VALID_THEME_IDS.has(saved)) return saved;
    return 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    if (theme === 'light') {
      root.classList.remove('dark');
    } else {
      root.classList.add('dark');
    }
    localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  const setTheme = (next: ThemeId) => {
    if (VALID_THEME_IDS.has(next)) {
      setThemeState(next);
    }
  };

  const cycleTheme = () => {
    setThemeState((current) => {
      const idx = THEMES.findIndex((t) => t.id === current);
      return THEMES[(idx + 1) % THEMES.length].id;
    });
  };

  const activeThemeMeta = THEMES.find((t) => t.id === theme) || THEMES[0];

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isLight: theme === 'light',
        setTheme,
        cycleTheme,
        activeThemeMeta,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
