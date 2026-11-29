'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { ACTIVE_THEME, THEME_REGISTRY } from './theme_switch';
import type { ThemePreset } from './theme_contract';

type ColorMode = 'dark' | 'light';
interface ThemeContextValue {
  mode: ColorMode;
  toggleMode: () => void;
  theme: ThemePreset;
  setTheme: (name: string) => void;
  themes: readonly ThemePreset[];
  customThemes: readonly ThemePreset[];
  saveCustomTheme: (theme: ThemePreset, replaceName?: string) => void;
  deleteCustomTheme: (name: string) => void;
}
const ThemeContext = createContext<ThemeContextValue>({
  mode: 'dark', toggleMode: () => {}, theme: ACTIVE_THEME,
  setTheme: () => {}, themes: THEME_REGISTRY, customThemes: [], saveCustomTheme: () => {}, deleteCustomTheme: () => {},
});
export const useThemeMode = () => useContext(ThemeContext);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<ColorMode>('dark');
  const [themeName, setThemeName] = useState<string>(ACTIVE_THEME.name);
  const [customThemes, setCustomThemes] = useState<ThemePreset[]>([]);
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const themes = useMemo(() => [...THEME_REGISTRY, ...customThemes], [customThemes]);
  const theme = useMemo(() => themes.find(item => item.name === themeName) ?? ACTIVE_THEME, [themeName, themes]);

  useEffect(() => {
    const savedMode = window.localStorage.getItem('usa_color_mode');
    const savedTheme = window.localStorage.getItem('usa_theme_name');
    try { const stored = JSON.parse(window.localStorage.getItem('usa_custom_themes') || '[]') as ThemePreset[]; if (Array.isArray(stored)) setCustomThemes(stored.filter(item => item && typeof item.name === 'string' && item.dark && item.light)); } catch { /* Ignore invalid custom themes. */ }
    if (savedMode === 'light' || savedMode === 'dark') setMode(savedMode);
    if (savedTheme) setThemeName(savedTheme);
    setPreferencesLoaded(true);
  }, []);

  useEffect(() => {
    if (!preferencesLoaded) return;
    const palette = theme[mode];
    const root = document.documentElement;
    Object.entries(palette).forEach(([key, value]) => {
      root.style.setProperty(key.replace('--color_', '--color-color_'), value);
    });
    root.classList.toggle('dark', mode === 'dark');
    root.classList.toggle('theme-pure-black-glass', theme.name === 'Pure Black Glass');
    root.style.colorScheme = mode;
    window.localStorage.setItem('usa_color_mode', mode);
    window.localStorage.setItem('usa_theme_name', theme.name);
  }, [mode, theme, preferencesLoaded]);

  const value = useMemo(() => ({
    mode,
    toggleMode: () => setMode(prev => prev === 'dark' ? 'light' : 'dark'),
    theme,
    setTheme: (name: string) => {
      if (themes.some(item => item.name === name)) setThemeName(name);
    },
    themes,
    customThemes,
    saveCustomTheme: (nextTheme: ThemePreset, replaceName?: string) => {
      if (THEME_REGISTRY.some(item => item.name.toLowerCase() === nextTheme.name.toLowerCase())) throw new Error('Choose a different name. Built-in themes cannot be replaced.');
      if (customThemes.some(item => item.name.toLowerCase() === nextTheme.name.toLowerCase() && item.name !== (replaceName || nextTheme.name))) throw new Error('A custom theme with that name already exists.');
      setCustomThemes(current => { const next = [...current.filter(item => item.name !== (replaceName || nextTheme.name)), nextTheme]; window.localStorage.setItem('usa_custom_themes', JSON.stringify(next)); return next; });
      setThemeName(nextTheme.name);
    },
    deleteCustomTheme: (name: string) => {
      setCustomThemes(current => { const next = current.filter(item => item.name !== name); window.localStorage.setItem('usa_custom_themes', JSON.stringify(next)); return next; });
      setThemeName(current => current === name ? ACTIVE_THEME.name : current);
    },
  }), [mode, theme, themes, customThemes]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
