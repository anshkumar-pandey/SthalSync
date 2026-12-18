export type ThemeMode = 'light' | 'dark';
export type DesignStyle = 'cartographic' | 'satellite';

export interface ThemeContextValue {
  theme: ThemeMode;
  isDark: boolean;
  designStyle: DesignStyle;
  isSatellite: boolean;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setDesignStyle: (style: DesignStyle) => void;
  toggleDesignStyle: () => void;
}
