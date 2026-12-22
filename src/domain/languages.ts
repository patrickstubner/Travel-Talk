import { arXB } from './languages/ar-XB'
import { de } from './languages/de'
import { en } from './languages/en'
import { ptBR } from './languages/pt-BR'
import { vi } from './languages/vi'
import type { LanguageDef, MelodyLimits } from './languages/type'

function isListed(language: LanguageDef): boolean {
  return language.status !== 'hidden'
}

function asDef(language: LanguageDef): LanguageDef {
  return language
}

export type { LanguageDef, LanguageOptionDef, LanguageRegion, MelodyLimits } from './languages/type'

/** Registration order is the order of the language lists in the UI. */
export const LANGUAGES = [de, en, ptBR, vi, arXB] as const satisfies readonly LanguageDef[]

export type Lang = (typeof LANGUAGES)[number]['code']

export const LANG_CODES = [de.code, en.code, ptBR.code, vi.code, arXB.code] as const satisfies readonly Lang[]

/** Languages a learner can store or import. Hidden pseudo-languages stay out. */
export const LISTED_LANG_CODES = [de.code, en.code, ptBR.code, vi.code] as const satisfies readonly Lang[]

/** Languages that own catalog text. Pseudo-languages copy from `pseudoFrom`. */
export const CONTENT_LANGUAGES = LANGUAGES.filter((language) => !asDef(language).pseudo)

export const CONTENT_LANG_CODES = CONTENT_LANGUAGES.map((language) => language.code) as readonly ContentLangCode[]

type ContentLangCode = Exclude<Lang, typeof arXB.code>

export type ContentLang = (typeof CONTENT_LANG_CODES)[number]

/** Same list `content/phrase.ts` used to own. Re-exported there for one release. */
export const LANGS = CONTENT_LANG_CODES

const CHOOSEABLE = LANGUAGES.filter((language) => isListed(language))

export const APP_LANGS: readonly Lang[] = CHOOSEABLE.filter((language) => language.roles.app).map((language) => language.code)

export const TARGET_LANGS: readonly Lang[] = CHOOSEABLE.filter((language) => language.roles.target).map(
  (language) => language.code,
)

export function languageDef(lang: Lang): LanguageDef {
  const found = LANGUAGES.find((language) => language.code === lang)
  if (!found) throw new Error('LANG')
  return found
}

export function isLang(value: unknown): value is Lang {
  return typeof value === 'string' && LANGUAGES.some((language) => language.code === value)
}

export function isContentLang(value: unknown): value is ContentLang {
  return typeof value === 'string' && CONTENT_LANG_CODES.some((code) => code === value)
}

export function shortLang(lang: Lang): string {
  return languageDef(lang).short
}

export function dirOf(lang: Lang): 'ltr' | 'rtl' {
  return languageDef(lang).dir
}

/** Document language. German and English use a region tag; the others use their code. */
export function htmlLang(lang: Lang): string {
  return languageDef(lang).htmlLang ?? lang
}

export function learningLangs(settings: { appLang: Lang | null; targetLang: Lang | null; moreTargets?: Lang[] }): Lang[] {
  const list: Lang[] = []
  for (const lang of [settings.appLang, settings.targetLang, ...(settings.moreTargets ?? [])]) {
    if (lang && !list.includes(lang)) list.push(lang)
  }
  return list
}

export function isPseudoLang(lang: Lang): boolean {
  return languageDef(lang).pseudo === true
}

/** Language used for catalog text and source lines. A pseudo-language reads `pseudoFrom`. */
export function sourceLang(lang: Lang): Lang {
  return contentLang(lang)
}

/** Catalog text language. A pseudo-language reads the language it was copied from. */
export function contentLang(lang: Lang): ContentLang {
  const def = languageDef(lang)
  if (def.pseudo && def.pseudoFrom && isContentLang(def.pseudoFrom)) return def.pseudoFrom
  if (isContentLang(lang)) return lang
  return 'en'
}

export const MELODY_LIMITS: Record<Lang, MelodyLimits> = Object.fromEntries(
  LANGUAGES.map((language) => [language.code, language.melody]),
) as Record<Lang, MelodyLimits>

export const SPECTRAL_DISTANCE_MAX: Record<Lang, number> = Object.fromEntries(
  LANGUAGES.map((language) => [language.code, language.spectralDistanceMax]),
) as Record<Lang, number>

export const RHYTHM_STAR_WEIGHT: Record<Lang, number> = Object.fromEntries(
  LANGUAGES.map((language) => [language.code, asDef(language).rhythmStarWeight ?? 1]),
) as Record<Lang, number>

/**
 * App language for one browser tag.
 * Exact code first (`pt-BR`), then the primary subtag against `code` or `short`
 * (`pt-PT` and `pt` → `pt-BR`, `de-CH` → `de`). Hidden languages, pseudo-languages,
 * and languages without the app role are skipped. The tag is not returned.
 */
export function matchAppLang(tag: string): Lang | null {
  const folded = tag.toLowerCase()
  const exact = CHOOSEABLE.find(
    (language) => language.roles.app && !asDef(language).pseudo && language.code.toLowerCase() === folded,
  )
  if (exact) return exact.code
  const primary = folded.split('-')[0] ?? ''
  if (primary.length === 0) return null
  const base = CHOOSEABLE.find(
    (language) =>
      language.roles.app &&
      !asDef(language).pseudo &&
      (language.code.toLowerCase() === primary || language.short.toLowerCase() === primary),
  )
  return base ? base.code : null
}
