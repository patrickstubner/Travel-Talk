import type { LanguageDef } from './type'

export const ptBR = {
  code: 'pt-BR',
  short: 'pt',
  roles: { app: true, target: true },
  endonym: 'Português (Brasil)',
  label: {
    de: 'Portugiesisch (Brasilien)',
    en: 'Portuguese (Brazil)',
    'pt-BR': 'português (Brasil)',
    vi: 'tiếng Bồ Đào Nha (Brasil)',
  },
  dir: 'ltr',
  script: 'latin',
  melody: { green: 2.5, yellow: 5 },
  spectralDistanceMax: 0.5,
  fallback: ['en'],
  status: 'live',
} as const satisfies LanguageDef
