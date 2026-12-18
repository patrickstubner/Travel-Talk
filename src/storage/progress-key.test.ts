import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { describe, expect, it } from '@rstest/core'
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

  it('merges a tie by the later due date and keeps the larger lapse count', async () => {
    const name = `travel-talk-test-${crypto.randomUUID()}`
    const raw = new Dexie(name)
    raw.version(3).stores(V3_STORES)
    const personId = '00000000-0000-4000-8000-0000000000a1'
    await raw.table('people').add({ id: personId, name: 'A', level: 0, settings: { ...defaultSettings, appLang: 'de', targetLang: 'vi' } })
    await raw.table('device').add({ id: 'device', activePersonId: personId })
    await raw.table('personCards').bulkAdd([
      { personId, ...card('de-vi:emergency.help', 3), due: '2026-01-02T00:00:00.000Z', stability: 10, lapses: 0 },
      { personId, ...card('en-vi:emergency.help', 3), due: '2026-03-01T00:00:00.000Z', stability: 99, lapses: 5 },
    ])
    raw.close()

    const loaded = await new DexieProgressRepository(name).load()
    const help = loaded.cards.find((item) => item.cardId === 'vi:emergency.help')
    expect(loaded.cards).toHaveLength(1)
    expect(help?.due).toBe('2026-03-01T00:00:00.000Z')
    expect(help?.stability).toBe(99)
    expect(help?.lapses).toBe(5)
    expect(help?.reps).toBe(3)
  })

  it('keeps both people when each has a different target', async () => {
    const name = `travel-talk-test-${crypto.randomUUID()}`
    const raw = new Dexie(name)
    raw.version(3).stores(V3_STORES)
    const first = '00000000-0000-4000-8000-0000000000a1'
    const second = '00000000-0000-4000-8000-0000000000b2'
    await raw.table('people').bulkAdd([
      { id: first, name: 'A', level: 0, settings: { ...defaultSettings, appLang: 'de', targetLang: 'vi' } },
      { id: second, name: 'B', level: 0, settings: { ...defaultSettings, appLang: 'en', targetLang: 'pt-BR' } },
    ])
    await raw.table('device').add({ id: 'device', activePersonId: first })
    await raw.table('personCards').bulkAdd([
      { personId: first, ...card('de-vi:emergency.help', 2) },
      { personId: second, ...card('en-pt:w.water', 4) },
    ])
    raw.close()

    const repo = new DexieProgressRepository(name)
    const active = await repo.load()
    expect(active.cards.map((item) => item.cardId)).toEqual(['vi:emergency.help'])
    await repo.switchPerson(second)
    const other = await repo.load()
    expect(other.cards.map((item) => item.cardId)).toEqual(['pt:w.water'])
    expect(other.cards[0]?.reps).toBe(4)
    await repo.switchPerson(first)
    expect((await repo.load()).cards.map((item) => item.cardId)).toEqual(['vi:emergency.help'])
  })

  it('keeps a malformed or unrecognised row and still opens', async () => {
    const name = `travel-talk-test-${crypto.randomUUID()}`
    const raw = new Dexie(name)
    raw.version(3).stores(V3_STORES)
    const personId = '00000000-0000-4000-8000-0000000000a1'
    await raw.table('people').add({ id: personId, name: 'A', level: 0, settings: { ...defaultSettings, appLang: 'de', targetLang: 'vi' } })
    await raw.table('device').add({ id: 'device', activePersonId: personId })
    await raw.table('personCards').bulkAdd([
      { personId, ...card('de-vi:emergency.help', 2) },
      { personId, ...card('xx:foo', 1) },
      { personId, ...card('de-de:foo', 1) },
      { personId, ...card('de-vi:Upper_Case', 1) },
      { personId, cardId: 42, reps: 1 },
    ])
    raw.close()

    const repo = new DexieProgressRepository(name)
    const loaded = await repo.load()
    expect(loaded.cards.map((item) => item.cardId)).toEqual(['vi:emergency.help'])
    const again = await repo.load()
    expect(again.cards.map((item) => item.cardId)).toEqual(['vi:emergency.help'])

    const check = new Dexie(name)
    check.version(4).stores(V4_STORES)
    const live = await check.table('personCards').toArray()
    const rollback = await check.table('personCardsV3').toArray()
    check.close()
    expect(live.map((row: { cardId: unknown }) => String(row.cardId)).sort()).toEqual(['42', 'de-de:foo', 'de-vi:Upper_Case', 'vi:emergency.help', 'xx:foo'])
    expect(rollback.map((row: { cardId: unknown }) => String(row.cardId)).sort()).toEqual([
      '42',
      'de-de:foo',
      'de-vi:Upper_Case',
      'de-vi:emergency.help',
      'xx:foo',
    ])
  })

  it('starts from a version 1 database and keeps the direction cards', async () => {
    const name = `travel-talk-test-${crypto.randomUUID()}`
    const raw = new Dexie(name)
    raw.version(1).stores({ settings: 'id', cards: 'cardId' })
    await raw.table('settings').put({
      id: 'app',
      ...defaultSettings,
      appLang: 'de',
      targetLang: 'vi',
      speed: 0.7,
      voices: { vi: 'vivos-22' },
    })
    await raw.table('cards').bulkAdd([card('de-vi:emergency.help', 2), card('en-vi:emergency.help', 5)])
    raw.close()

    const loaded = await new DexieProgressRepository(name).load()
    expect(loaded.settings.appLang).toBe('de')
    expect(loaded.settings.targetLang).toBe('vi')
    expect(loaded.settings.speed).toBe(0.7)
    expect(loaded.settings.voices?.vi).toBe('vivos-22')
    expect(loaded.cards.map((item) => item.cardId)).toEqual(['vi:emergency.help'])
    expect(loaded.cards[0]?.reps).toBe(5)
  })

  it('starts from a version 2 database and keeps the held cards', async () => {
    const name = `travel-talk-test-${crypto.randomUUID()}`
    const raw = new Dexie(name)
    raw.version(2).stores({ settings: 'id', cards: 'cardId', people: 'id', device: 'id', cardHold: 'cardId' })
    const personId = '00000000-0000-4000-8000-0000000000a1'
    await raw.table('people').add({
      id: personId,
      name: 'A',
      level: 0,
      settings: { ...defaultSettings, appLang: 'en', targetLang: 'pt-BR', speed: 1 },
    })
    await raw.table('device').add({ id: 'device', activePersonId: personId })
    await raw.table('cardHold').bulkAdd([card('de-pt:w.water', 3)])
    raw.close()

    const loaded = await new DexieProgressRepository(name).load()
    expect(loaded.settings.appLang).toBe('en')
    expect(loaded.settings.targetLang).toBe('pt-BR')
    expect(loaded.settings.speed).toBe(1)
    expect(loaded.cards.map((item) => item.cardId)).toEqual(['pt:w.water'])
    expect(loaded.cards[0]?.reps).toBe(3)
  })

  it('merges two directions when a person file is imported', async () => {
    const repo = new DexieProgressRepository(`travel-talk-test-${crypto.randomUUID()}`)
    const first = await repo.load()
    const personId = first.activePersonId ?? ''
    await repo.importPerson(
      'replace',
      {
        name: 'A',
        settings: { ...defaultSettings, appLang: 'de', targetLang: 'vi' },
        cards: [
          card('de-vi:emergency.help', 2),
          { ...card('en-vi:emergency.help', 2), lapses: 5, last_review: '2026-11-01T00:00:00.000Z', stability: 8 },
        ],
      },
      first.settings,
      personId,
    )
    const loaded = await repo.load()
    expect(loaded.cards).toHaveLength(1)
    expect(loaded.cards[0]?.cardId).toBe('vi:emergency.help')
    expect(loaded.cards[0]?.lapses).toBe(5)
    expect(loaded.cards[0]?.stability).toBe(8)
    expect(loaded.cards[0]?.reps).toBe(2)
  })
})

const V3_STORES = { people: 'id', device: 'id', personCards: '[personId+cardId], personId' }
const V4_STORES = { ...V3_STORES, personCardsV3: '++id, personId' }

