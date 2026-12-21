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

const FILES: readonly Dictionary[] = [de, en, ptBR, vi, arXB]

/** Dictionaries keyed by registry code, in registration order. */
export const dictionaries: Record<Lang, Dictionary> = Object.fromEntries(
  LANGUAGES.map((language, index) => [language.code, FILES[index] ?? en]),
) as Record<Lang, Dictionary>
