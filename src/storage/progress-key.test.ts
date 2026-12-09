import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { describe, expect, it } from 'vitest'
import { defaultSettings, type StoredCard } from './types'
import { DexieProgressRepository } from './dexie-repository'

function card(cardId: string, reps: number): StoredCard {
  return {
    cardId,
    due: '2026-10-11T00:00:00.000Z',
    stability: 2,
    difficulty: 5,
    elapsed_days: 1,
    scheduled_days: 1,
    learning_steps: 0,
    reps,
    lapses: 0,
    state: 2,
    last_review: '2026-10-10T00:00:00.000Z',
  }
}

describe('progress key migration', () => {
  it('shows an old direction key under the target language after the update', async () => {
    const name = `travel-talk-test-${crypto.randomUUID()}`
    const raw = new Dexie(name)
    raw.version(3).stores({ people: 'id', device: 'id', personCards: '[personId+cardId], personId' })
    const personId = '00000000-0000-4000-8000-0000000000a1'
    await raw.table('people').add({
      id: personId,
      name: 'A',
      level: 0,
      settings: { ...defaultSettings, appLang: 'de', targetLang: 'vi', voices: { vi: 'vivos-22' }, speed: 0.7 },
    })
    await raw.table('device').add({ id: 'device', activePersonId: personId })
    await raw.table('personCards').bulkAdd([
      { personId, ...card('de-vi:emergency.help', 2) },
      { personId, ...card('de-vi:w.water', 1) },
      { personId, ...card('en-vi:emergency.help', 5) },
    ])
    raw.close()

    const repo = new DexieProgressRepository(name)
    const loaded = await repo.load()
    expect(loaded.settings.appLang).toBe('de')
    expect(loaded.settings.targetLang).toBe('vi')
    expect(loaded.settings.speed).toBe(0.7)
    expect(loaded.settings.voices?.vi).toBe('vivos-22')
    const help = loaded.cards.find((item) => item.cardId === 'vi:emergency.help')
    expect(help?.reps).toBe(5)
    expect(loaded.cards.find((item) => item.cardId === 'vi:w.water')?.reps).toBe(1)
    expect(loaded.cards.some((item) => item.cardId.startsWith('de-'))).toBe(false)

    await repo.saveSettings(personId, { ...loaded.settings, appLang: 'en' })
    const after = await repo.load()
    expect(after.settings.appLang).toBe('en')
    expect(after.settings.targetLang).toBe('vi')
    expect(after.cards.find((item) => item.cardId === 'vi:emergency.help')?.reps).toBe(5)
    expect(after.settings.speed).toBe(0.7)
  })
})
