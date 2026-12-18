import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { DesignStyle, ThemeContextValue, ThemeMode } from '@/types/theme';

const THEME_STORAGE_KEY = 'sthalsync-theme';
const STYLE_STORAGE_KEY = 'sthalsync-design-style';

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage read errors
  }
  return 'light';
}

function getInitialStyle(): DesignStyle {
  if (typeof window === 'undefined') return 'cartographic';
  try {
    const saved = window.localStorage.getItem(STYLE_STORAGE_KEY);
    if (saved === 'cartographic' || saved === 'satellite') return saved;
  } catch {
    // Ignore storage read errors
  }
  return 'cartographic';
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme);
  const [designStyle, setDesignStyleState] = useState<DesignStyle>(getInitialStyle);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.style.colorScheme = theme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage write errors
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-design-style', designStyle);
    try {
      window.localStorage.setItem(STYLE_STORAGE_KEY, designStyle);
    } catch {
      // Ignore storage write errors
    }
  }, [designStyle]);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const setDesignStyle = useCallback((next: DesignStyle) => {
    setDesignStyleState(next);
  }, []);

  const toggleDesignStyle = useCallback(() => {
    setDesignStyleState((prev) =>
      prev === 'cartographic' ? 'satellite' : 'cartographic'
    );
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      isDark: theme === 'dark',
      designStyle,
      isSatellite: designStyle === 'satellite',
      setTheme,
      toggleTheme,
      setDesignStyle,
      toggleDesignStyle,
    }),
    [theme, designStyle, setTheme, toggleTheme, setDesignStyle, toggleDesignStyle]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
