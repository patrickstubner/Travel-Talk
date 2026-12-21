import type { LanguageDef } from './type'

export const en = {
  code: 'en',
  short: 'en',
  roles: { app: true, target: true },
  endonym: 'English',
  label: {
    de: 'Englisch',
    en: 'English',
    'pt-BR': 'inglês',
    vi: 'tiếng Anh',
    'ar-XB': 'English',
  },
  dir: 'ltr',
  script: 'latin',
  htmlLang: 'en-US',
  melody: { green: 1.5, yellow: 3 },
  spectralDistanceMax: 0.5,
  rhythmStarWeight: 1,
  fallback: ['en'],
  status: 'live',
} as const satisfies LanguageDef
