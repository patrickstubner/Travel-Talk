import { LANGUAGES, type Lang } from '../domain/languages'
import { arXB } from './ar-XB'
import { de } from './de'
import { en } from './en'
import { ptBR } from './pt-BR'
import { vi } from './vi'
import type { Dictionary } from './type'

export type { Dictionary }
export { de, en, vi, arXB }
export { ptBR as pt }

const FILES: Record<Lang, Dictionary> = {
  de,
  en,
  'pt-BR': ptBR,
  vi,
  'ar-XB': arXB,
}

/** Dictionaries keyed by registry code. A missing file fails at load. */
export const dictionaries: Record<Lang, Dictionary> = Object.fromEntries(
  LANGUAGES.map((language) => {
    const dictionary = FILES[language.code]
    if (!dictionary) throw new Error('I18N')
    return [language.code, dictionary]
  }),
) as Record<Lang, Dictionary>
