import type { LanguageDef } from './type'

/** Hidden RTL pseudo-language for development and tests. Never chosen from the browser. */
export const arXB = {
  code: 'ar-XB',
  short: 'arxb',
  roles: { app: true, target: false },
  endonym: '‏[Deutsch]‏',
  label: {
    de: 'RTL-Pseudo',
    en: 'RTL pseudo',
    'pt-BR': 'pseudo RTL',
    vi: 'giả RTL',
    'ar-XB': '‏[Deutsch]‏',
  },
  dir: 'rtl',
  script: 'arabic',
  htmlLang: 'ar-XB',
  fontStack: '"Noto Sans Arabic", "Geeza Pro", "Segoe UI", sans-serif',
  lineHeight: 1.7,
  melody: { green: 1.5, yellow: 3 },
  spectralDistanceMax: 0.5,
  fallback: ['de', 'en'],
  status: 'hidden',
  pseudo: true,
  pseudoFrom: 'de',
} as const satisfies LanguageDef
