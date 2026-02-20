import createContextHook from '@nkzw/create-context-hook';
import { useCallback, useEffect, useState, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Colors, { ThemeColors } from '../constants/colors';

const THEME_KEY = 'flashcards:theme';
const FONT_SIZE_KEY = 'flashcards:fontSize';

export const [ThemeProvider, useTheme] = createContextHook(() => {
  const [isDark, setIsDark] = useState(false);
  const [fontSize, setFontSize] = useState(16);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [themeVal, fontVal] = await Promise.all([
          AsyncStorage.getItem(THEME_KEY),
          AsyncStorage.getItem(FONT_SIZE_KEY),
        ]);
        if (themeVal !== null) setIsDark(JSON.parse(themeVal));
        if (fontVal !== null) setFontSize(JSON.parse(fontVal));
      } catch (e) {
        console.log('theme-load-error', e);
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  const toggleDarkMode = useCallback(async (value: boolean) => {
    setIsDark(value);
    await AsyncStorage.setItem(THEME_KEY, JSON.stringify(value));
  }, []);

  const updateFontSize = useCallback(async (size: number) => {
    const clamped = Math.max(12, Math.min(24, size));
    setFontSize(clamped);
    await AsyncStorage.setItem(FONT_SIZE_KEY, JSON.stringify(clamped));
  }, []);

  const colors: ThemeColors = useMemo(() => isDark ? Colors.dark : Colors.light, [isDark]);

  return {
    isDark,
    fontSize,
    colors,
    loaded,
    toggleDarkMode,
    updateFontSize,
  };
});
