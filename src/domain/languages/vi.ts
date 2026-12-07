import type { LanguageDef } from './type'

export const vi = {
  code: 'vi',
  short: 'vi',
  roles: { app: true, target: true },
  endonym: 'Tiếng Việt',
  label: {
    de: 'Vietnamesisch',
    en: 'Vietnamese',
    'pt-BR': 'vietnamita',
    vi: 'tiếng Việt',
  },
  dir: 'ltr',
  script: 'latin-diacritics',
  tonal: true,
  regions: [
    {
      id: 'south',
      default: true,
      label: {
        de: 'Süd, Standard',
        en: 'South, default',
        'pt-BR': 'Sul, padrão',
        vi: 'Nam, mặc định',
      },
    },
    {
      id: 'north',
      label: {
        de: 'Nord, Variante',
        en: 'North, variant',
        'pt-BR': 'Norte, variante',
        vi: 'Bắc, biến thể',
      },
    },
  ],
  melody: { green: 1.5, yellow: 3 },
  spectralDistanceMax: 0.44,
  fallback: ['en'],
  status: 'live',
} as const satisfies LanguageDef
