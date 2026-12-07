import type { LanguageDef } from './type'

export const de = {
  code: 'de',
  short: 'de',
  roles: { app: true, target: true },
  endonym: 'Deutsch',
  label: {
    de: 'Deutsch',
    en: 'German',
    'pt-BR': 'alemão',
    vi: 'tiếng Đức',
  },
  dir: 'ltr',
  script: 'latin',
  htmlLang: 'de-CH',
  melody: { green: 1.5, yellow: 3 },
  spectralDistanceMax: 0.5,
  fallback: ['en'],
  status: 'live',
} as const satisfies LanguageDef
