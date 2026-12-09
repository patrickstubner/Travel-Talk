import { voicesKeptByOthers } from '../audio/voices'
import { useProfiles } from '../app/providers'
import type { Lang } from '../domain/languages'

/** Voice ids other people on this device still learn with. The active person is left out. */
export function useVoicesKeptByOthers(lang: Lang | null): string[] {
  const { people, activePersonId, ready } = useProfiles()
  if (!ready || !lang) return []
  return voicesKeptByOthers(people, activePersonId, lang)
}
