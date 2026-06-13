/**
 * i18n runtime. react-i18next + i18next, with localStorage persistence of the
 * chosen language and an explicit fallback chain to English.
 *
 * - Library: react-i18next (the React-idiomatic choice; built-in CLDR plurals
 *   via Intl.PluralRules, namespaces, live switching with no reload).
 * - Locales: en (source / default), id (Bahasa Indonesia), zh (Simplified).
 * - Namespaces: ui (chrome, table, scoring labels), tutorial (text learn mode),
 *   coach (interactive coachmark tutorial), scoring (engine fan/faan pattern
 *   names keyed by engine pattern id).
 * - Persistence: i18next-browser-languagedetector reads/writes localStorage
 *   under `mahjong.lang`, falling back to the browser language, then `en`.
 *
 * Translations here were authored by the project (not machine-passed-through);
 * the Chinese pattern names reuse the authoritative terms from
 * docs/rules-and-strategy.md and the engine scoring JSON.
 */
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import enUi from './locales/en/ui.json';
import enTutorial from './locales/en/tutorial.json';
import enScoring from './locales/en/scoring.json';
import enCoach from './locales/en/coach.json';
import idUi from './locales/id/ui.json';
import idTutorial from './locales/id/tutorial.json';
import idScoring from './locales/id/scoring.json';
import idCoach from './locales/id/coach.json';
import zhUi from './locales/zh/ui.json';
import zhTutorial from './locales/zh/tutorial.json';
import zhScoring from './locales/zh/scoring.json';
import zhCoach from './locales/zh/coach.json';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'EN', name: 'English' },
  { code: 'zh', label: '中文', name: '简体中文' },
  { code: 'id', label: 'Bahasa', name: 'Bahasa Indonesia' },
] as const;

export type LanguageCode = (typeof SUPPORTED_LANGUAGES)[number]['code'];

export const STORAGE_KEY = 'mahjong.lang';

export const resources = {
  en: { ui: enUi, tutorial: enTutorial, scoring: enScoring, coach: enCoach },
  id: { ui: idUi, tutorial: idTutorial, scoring: idScoring, coach: idCoach },
  zh: { ui: zhUi, tutorial: zhTutorial, scoring: zhScoring, coach: zhCoach },
} as const;

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    supportedLngs: ['en', 'zh', 'id'],
    // zh-CN, zh-Hans, en-US etc. collapse to the base language we ship.
    load: 'languageOnly',
    ns: ['ui', 'tutorial', 'scoring', 'coach'],
    defaultNS: 'ui',
    detection: {
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: STORAGE_KEY,
      caches: ['localStorage'],
    },
    interpolation: {
      // React already escapes; double-escaping mangles CJK + punctuation.
      escapeValue: false,
    },
    returnNull: false,
  });

export default i18n;
