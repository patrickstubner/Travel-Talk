import type { Lang } from '../../content/phrase'
import type { Settings } from '../storage/types'

/**
 * Name of each supported UI language, written in that language.
 * The first screen lists these. A new entry in `Lang` has to add one here.
 */
export const UI_LANG_ENDONYM: Record<Lang, { name: string; lang: string }> = {
  de: { name: 'Deutsch', lang: 'de' },
  en: { name: 'English', lang: 'en' },
  'pt-BR': { name: 'Português (Brasil)', lang: 'pt-BR' },
  vi: { name: 'Tiếng Việt', lang: 'vi' },
}

export const LANG_LABEL: Record<Lang, Record<Lang, string>> = {
  de: {
    de: 'Deutsch',
    en: 'German',
    'pt-BR': 'alemão',
    vi: 'tiếng Đức',
  },
  en: {
    de: 'Englisch',
    en: 'English',
    'pt-BR': 'inglês',
    vi: 'tiếng Anh',
  },
  'pt-BR': {
    de: 'Portugiesisch (Brasilien)',
    en: 'Portuguese (Brazil)',
    'pt-BR': 'português (Brasil)',
    vi: 'tiếng Bồ Đào Nha (Brasil)',
  },
  vi: {
    de: 'Vietnamesisch',
    en: 'Vietnamese',
    'pt-BR': 'vietnamita',
    vi: 'tiếng Việt',
  },
}

export function interfaceLang(settings: Settings): Lang {
  return settings.appLang ?? 'de'
}

export function htmlLang(lang: Lang): string {
  if (lang === 'de') return 'de-CH'
  if (lang === 'en') return 'en-US'
  return lang
}
