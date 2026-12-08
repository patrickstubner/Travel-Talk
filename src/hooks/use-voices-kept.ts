import { voicesKeptByOthers } from '../audio/voices'
import { useApp } from '../app/state'
import type { Lang } from '../domain/languages'

/** Voice ids other people on this device still learn with. The active person is left out. */
export function useVoicesKeptByOthers(lang: Lang | null): string[] {
  const { snapshot } = useApp()
  if (!snapshot || !lang) return []
  return voicesKeptByOthers(snapshot.people ?? [], snapshot.activePersonId, lang)
}
