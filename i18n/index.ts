import { getLocales } from 'expo-localization';
import { en, Translations } from './en';
import { fr } from './fr';

const dictionaries = { en, fr } satisfies Record<string, Translations>;

export type Lang = keyof typeof dictionaries;

const isSupported = (code: string | null | undefined): code is Lang =>
  !!code && code in dictionaries;

const deviceLang = getLocales()[0]?.languageCode;

export const lang: Lang = isSupported(deviceLang) ? deviceLang : 'en';
export const t: Translations = dictionaries[lang];
