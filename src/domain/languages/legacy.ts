import { de } from './de'
import { en } from './en'
import { ptBR } from './pt-BR'
import { vi } from './vi'
import type { Lang } from '../languages'

/** Pairs shipped before 0.3.0. Used only to read old settings and old files. */
export const LEGACY_DIRECTIONS: Record<string, { app: Lang; target: Lang }> = {
  'de-vi': { app: de.code, target: vi.code },
  'de-pt': { app: de.code, target: ptBR.code },
  'pt-de': { app: ptBR.code, target: de.code },
  'en-pt': { app: en.code, target: ptBR.code },
  'pt-en': { app: ptBR.code, target: en.code },
  'pt-vi': { app: ptBR.code, target: vi.code },
  'vi-pt': { app: vi.code, target: ptBR.code },
}

export const PAIRS = [
  { id: 'de-vi', source: de.code, target: vi.code },
  { id: 'de-pt', source: de.code, target: ptBR.code },
  { id: 'pt-de', source: ptBR.code, target: de.code },
  { id: 'en-pt', source: en.code, target: ptBR.code },
  { id: 'pt-en', source: ptBR.code, target: en.code },
  { id: 'pt-vi', source: ptBR.code, target: vi.code },
  { id: 'vi-pt', source: vi.code, target: ptBR.code },
] as const
