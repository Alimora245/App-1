// Language, direction and color theme, derived from settings + the phone's own preferences.
import { useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { getLocales } from 'expo-localization';
import { useStore } from './store';
import { dark, light, Palette } from './theme';
import { Lang } from './types';
import * as D from './dates';

export function deviceLang(): Lang {
  try {
    return getLocales()[0]?.languageCode === 'ar' ? 'ar' : 'en';
  } catch {
    return 'en';
  }
}

export interface UI {
  lang: Lang;
  rtl: boolean;
  /** Pick the string for the current language: L('مرحبا', 'Hello'). */
  L: (ar: string, en: string) => string;
  c: Palette;
  /** textAlign for the start of a line in the current direction. */
  start: 'left' | 'right';
  fmt: {
    date: (key: string, withDay?: boolean) => string;
    rel: (key: string) => string;
    time: (t: string) => string;
    stamp: (iso: string) => string;
  };
}

export function useUI(): UI {
  const { state } = useStore();
  const system = useColorScheme();
  const lang = state.settings.lang ?? deviceLang();
  const pref = state.settings.theme;
  const scheme = pref === 'system' ? (system === 'dark' ? 'dark' : 'light') : pref;

  return useMemo<UI>(() => {
    const rtl = lang === 'ar';
    return {
      lang,
      rtl,
      L: (ar, en) => (lang === 'ar' ? ar : en),
      c: scheme === 'dark' ? dark : light,
      start: rtl ? 'right' : 'left',
      fmt: {
        date: (k, withDay = true) => D.formatDate(k, lang, withDay),
        rel: (k) => D.relativeDay(k, lang),
        time: (t) => D.formatTime(t, lang),
        stamp: (iso) => D.formatTimestamp(iso, lang),
      },
    };
  }, [lang, scheme]);
}
