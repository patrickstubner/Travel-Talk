import { APP_LANGS, LANGUAGES, languageDef, type Lang } from '../domain/languages'
import type { Settings } from '../storage/types'

export { htmlLang } from '../domain/languages'

function labelsOf(lang: Lang): Record<Lang, string> {
  const label = languageDef(lang).label
  if (label === 'from-dictionary') throw new Error('LANG_LABEL')
  const names = {} as Record<Lang, string>
  for (const code of LANGUAGES.map((language) => language.code)) {
    const name = label[code]
    if (typeof name !== 'string' || name.length === 0) throw new Error('LANG_LABEL')
    names[code] = name
  }
  return names
}

/** Name of each language, in every registered language. Built from the registry. */
export const LANG_LABEL: Record<Lang, Record<Lang, string>> = Object.fromEntries(
  LANGUAGES.map((language) => [language.code, labelsOf(language.code)]),
) as Record<Lang, Record<Lang, string>>

/**
 * Name of each supported UI language, written in that language.
 * The first screen lists these. The `lang` attribute is the registry code.
 */
export const UI_LANG_ENDONYM: Record<Lang, { name: string; lang: string }> = Object.fromEntries(
  APP_LANGS.map((code) => [code, { name: languageDef(code).endonym, lang: code }]),
) as Record<Lang, { name: string; lang: string }>

export function interfaceLang(settings: Settings): Lang {
  return settings.appLang ?? 'de'
}
