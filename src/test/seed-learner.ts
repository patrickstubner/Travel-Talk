import { vi } from '../domain/languages/vi'
import { completeSettings } from '../domain/settings'
import { DexieProgressRepository } from '../storage/dexie-repository'
import { defaultSettings, type Settings } from '../storage/types'

/** Writes the active person's settings before a test renders `AppProviders`. */
export async function seedActiveSettings(patch: Partial<Settings> = {}): Promise<string> {
  const repository = new DexieProgressRepository('travel-talk')
  const loaded = await repository.load()
  const id = loaded.activePersonId ?? ''
  const next = {
    ...defaultSettings,
    appLang: 'de' as const,
    targetLang: vi.code,
    ...patch,
  }
  await repository.saveSettings(id, next.appLang && next.targetLang ? completeSettings(next) : next)
  return id
}

/** Same settings as {@link seedActiveSettings}, with a name so the shell shows the page. */
export async function seedNamedLearner(patch: Partial<Settings> = {}): Promise<string> {
  const id = await seedActiveSettings(patch)
  await new DexieProgressRepository('travel-talk').renamePerson(id, 'A')
  return id
}
