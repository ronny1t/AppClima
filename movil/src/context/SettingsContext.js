import { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const THEME_KEY = '@theme';
const UNITS_KEY = '@units';

export const darkTheme = {
  mode: 'dark',
  bg: ['#0f2027', '#203a43', '#2c5364'],
  card: 'rgba(255,255,255,0.1)',
  cardSolid: 'rgba(255,255,255,0.08)',
  text: '#fff',
  textSecondary: 'rgba(255,255,255,0.7)',
  textMuted: 'rgba(255,255,255,0.5)',
  border: 'rgba(255,255,255,0.08)',
  inputBg: 'rgba(255,255,255,0.12)',
  accent: '#4FC3F7',
};

export const lightTheme = {
  mode: 'light',
  bg: ['#e0eaf5', '#cfd9e6', '#b8c6db'],
  card: 'rgba(255,255,255,0.7)',
  cardSolid: 'rgba(255,255,255,0.5)',
  text: '#1a202c',
  textSecondary: '#4a5568',
  textMuted: '#718096',
  border: 'rgba(0,0,0,0.1)',
  inputBg: 'rgba(255,255,255,0.6)',
  accent: '#0d47a1',
};

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [theme, setTheme] = useState('dark');
  const [units, setUnits] = useState('metric');

  useEffect(() => {
    AsyncStorage.getItem(THEME_KEY).then(v => { if (v) setTheme(v); });
    AsyncStorage.getItem(UNITS_KEY).then(v => { if (v) setUnits(v); });
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    AsyncStorage.setItem(THEME_KEY, next);
  };

  const changeUnits = (u) => {
    setUnits(u);
    AsyncStorage.setItem(UNITS_KEY, u);
  };

  const colors = theme === 'dark' ? darkTheme : lightTheme;

  return (
    <SettingsContext.Provider value={{ theme, colors, units, toggleTheme, changeUnits }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
}
