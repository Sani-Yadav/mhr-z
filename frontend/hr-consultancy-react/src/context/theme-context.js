import { createContext, useContext } from 'react';

export const THEME_STORAGE_KEY = 'mhc_theme';
export const ThemeContext = createContext(null);

export const useTheme = () => useContext(ThemeContext);
