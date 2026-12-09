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
    targetLang: 'vi' as const,
    ...patch,
  }
  await repository.saveSettings(id, next.appLang && next.targetLang ? completeSettings(next) : next)
  return id
}
