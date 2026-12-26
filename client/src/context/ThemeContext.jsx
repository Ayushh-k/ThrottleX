import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext(null);

export const CORBEL_PALETTES = [
  { id: 'throttlex', label: 'ThrottleX', swatches: ['#ff5500', '#181412', '#ffd1b8', '#b7ebd6'] },
  { id: 'mono', label: 'Mono', swatches: ['#121212', '#ffffff', '#e2e2de', '#a6a6a1'] },
  { id: 'pastel', label: 'Pastel', swatches: ['#a9d2f1', '#a7e1ca', '#f1e08f', '#f6b4a3'] },
  { id: 'ocean', label: 'Ocean', swatches: ['#173f5f', '#9fcbef', '#9fdce0', '#8fc6d6'] },
  { id: 'sage', label: 'Sage', swatches: ['#234a3a', '#bfe0c4', '#ece2a8', '#e9c9a7'] }
];

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    return localStorage.getItem('throttlex_theme') || 'dark';
  });

  const [palette, setPaletteState] = useState(() => {
    return localStorage.getItem('throttlex_palette') || 'throttlex';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }
    root.dataset.theme = theme;
    localStorage.setItem('throttlex_theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.palette = palette;
    localStorage.setItem('throttlex_palette', palette);
  }, [palette]);

  const setTheme = (next) => setThemeState(next === 'light' ? 'light' : 'dark');
  const setPalette = (next) => setPaletteState(next);
  const toggleTheme = () => setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme,
        isDark: theme === 'dark',
        palette,
        setPalette,
        palettes: CORBEL_PALETTES
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
