import { createContext, useContext, useState, useEffect, useMemo } from 'react';
import type { ReactNode } from 'react';
import { lightColors, darkColors, type ColorPalette } from '../theme/colors';

const THEME_KEY = 'civicpulse_theme';

export type ThemeMode = 'light' | 'dark';

type ThemeContextValue = {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  colors: ColorPalette;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function getStoredTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
  } catch (_) {}
  return 'light';
}

function setStoredTheme(mode: ThemeMode) {
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem(THEME_KEY, mode);
    }
  } catch (_) {}
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(() => getStoredTheme());

  useEffect(() => {
    setStoredTheme(theme);
  }, [theme]);

  const setTheme = (mode: ThemeMode) => setThemeState(mode);

  const toggleTheme = () => setThemeState((t) => (t === 'light' ? 'dark' : 'light'));

  const colors = useMemo(
    () => (theme === 'dark' ? darkColors : lightColors),
    [theme]
  );

  const value = useMemo(
    () => ({ theme, setTheme, colors, toggleTheme }),
    [theme, colors]
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
