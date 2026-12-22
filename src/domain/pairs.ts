import type { Lang } from './languages'
import { PAIRS as REGISTRY_PAIRS } from './languages/legacy'

export const PAIRS = REGISTRY_PAIRS

export type PairId = (typeof PAIRS)[number]['id']

export function pairById(id: string | null): (typeof PAIRS)[number] | undefined {
  return PAIRS.find((pair) => pair.id === id)
}

export function pairUses(pairId: string | null, lang: Lang): boolean {
  const pair = pairById(pairId)
  if (!pair) return false
  return pair.source === lang || pair.target === lang
}
