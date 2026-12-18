import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { describe, expect, it } from '@rstest/core'
import { z } from 'zod'
import '../zod-setup'
import { DUE_LIMIT_DAYS } from '../srs/scheduler'
import cases from '../srs/v5-schedule.fixture.json'
import { canonicalCardId } from '../domain/profile'
import { DexieProgressRepository } from './dexie-repository'
import { defaultSettings, type StoredCard } from './types'

/**
 * The strict card schema from 1.0.1. A row written by 1.1.0 has to satisfy it,
 * or the old load path replaces the card with an empty one.
 */
const storedCardSchema101 = z.strictObject({
  cardId: z.string().max(80).regex(/^[a-z0-9-]+:[a-z0-9.-]+$/),
  due: z.iso.datetime().max(40),
  stability: z.number().finite().min(0).max(100000),
  difficulty: z.number().finite().min(0).max(10),
  elapsed_days: z.number().finite().min(0).max(100000),
  scheduled_days: z.number().finite().min(0).max(100000),
  learning_steps: z.number().int().min(0).max(100),
  reps: z.number().int().min(0).max(100000),
  lapses: z.number().int().min(0).max(100000),
  state: z.number().int().min(0).max(3),
  last_review: z.iso.datetime().max(40).nullable(),
})

const CARD_STORES = { people: 'id', device: 'id', personCards: '[personId+cardId], personId' }
const V4_STORES = { ...CARD_STORES, personCardsV3: '++id, personId' }

describe('dexie repository', () => {
  it('stores settings and cards in the port', async () => {
    const repo = new DexieProgressRepository(`travel-talk-test-${crypto.randomUUID()}`)
    const empty = await repo.load()
    expect(empty.settings).toEqual(defaultSettings)
    expect(empty.cards).toEqual([])
    const settings = { ...defaultSettings, appLang: 'pt-BR' as const, targetLang: 'vi' as const, personalNote: 'Nur lokal' }
    const personId = empty.activePersonId ?? ''
    await repo.saveSettings(personId, settings)
    await repo.saveCard(personId, {
      cardId: 'pt-vi:meet.hello',
      due: '2026-10-12T00:00:00.000Z',
      stability: 2,
      difficulty: 4,
      elapsed_days: 0,
      scheduled_days: 1,
      learning_steps: 1,
      reps: 1,
      lapses: 0,
      state: 1,
      last_review: null,
    })
    const loaded = await repo.load()
    expect(loaded.settings.appLang).toBe('pt-BR')
    expect(loaded.settings.targetLang).toBe('vi')
    expect(loaded.settings).not.toHaveProperty('pairId')
    expect(loaded.cards).toHaveLength(1)
    await repo.replaceAll(personId, { settings: defaultSettings, cards: [] })
    const cleared = await repo.load()
    expect(cleared.cards).toEqual([])
  })

  it('reads a stored 0.1.0 slow flag as automatic unless it was on', async () => {
    const { speed: _speed, ...rest } = defaultSettings
    async function openLegacy(row: Record<string, unknown>) {
      const name = `travel-talk-test-${crypto.randomUUID()}`
      const raw = new Dexie(name)
      raw.version(1).stores({ settings: 'id', cards: 'cardId' })
      await raw.table('settings').put(row)
      raw.close()
      return new DexieProgressRepository(name).load()
    }
    expect((await openLegacy({ id: 'app', ...rest, slow: false })).settings.speed).toBe('auto')
    expect((await openLegacy({ id: 'app', ...rest, slow: true })).settings.speed).toBe(0.85)
    expect((await openLegacy({ id: 'app', ...rest })).settings.speed).toBe('auto')
    const migrated = (await openLegacy({ id: 'app', ...rest, pairId: 'pt-en', uiLang: 'de' })).settings
    expect(migrated.appLang).toBe('pt-BR')
    expect(migrated.targetLang).toBe('en')
    expect(migrated).not.toHaveProperty('pairId')
  })

  it('resets a stored card that fails the import schema and saves the new card', async () => {
    const name = `travel-talk-test-${crypto.randomUUID()}`
    const raw = new Dexie(name)
    raw.version(1).stores({ settings: 'id', cards: 'cardId' })
    const base = {
      due: '2026-10-11T00:00:00.000Z',
      stability: 2,
      difficulty: 5,
      elapsed_days: 0,
      scheduled_days: 1,
      learning_steps: 0,
      reps: 3,
      lapses: 0,
      state: 2,
      last_review: '2026-10-10T00:00:00.000Z',
    }
    await raw.table('cards').put({ ...base, cardId: 'de-vi:emergency.help', stability: Number.NaN })
    await raw.table('cards').put({ ...base, cardId: 'de-vi:meet.hello', difficulty: 40 })
    await raw.table('cards').put({ ...base, cardId: 'de-vi:food.water', state: 9 })
    raw.close()
    const repo = new DexieProgressRepository(name)
    const loaded = await repo.load()
    expect(loaded.repaired).toBe(3)
    expect(loaded.cards).toHaveLength(3)
    for (const card of loaded.cards) {
      expect(card.state).toBe(0)
      expect(card.reps).toBe(0)
      expect(card.stability).toBe(0)
    }
    const again = await repo.load()
    expect(again.cards).toHaveLength(3)
    expect(again.cards.every((card) => card.state === 0 && card.reps === 0 && card.stability === 0)).toBe(true)
    expect(again.repaired).toBe(0)
  })

  it('caps a due date past the horizon and saves that card', async () => {
    const name = `travel-talk-test-${crypto.randomUUID()}`
    const raw = new Dexie(name)
    raw.version(1).stores({ settings: 'id', cards: 'cardId' })
    const anchor = '2020-01-01T00:00:00.000Z'
    await raw.table('cards').put({
      cardId: 'de-vi:emergency.help',
      due: '2300-01-01T00:00:00.000Z',
      stability: 2,
      difficulty: 5,
      elapsed_days: 1,
      scheduled_days: 1,
      learning_steps: 0,
      reps: 3,
      lapses: 0,
      state: 2,
      last_review: anchor,
    })
    raw.close()
    const repo = new DexieProgressRepository(name)
    const loaded = await repo.load()
    expect(loaded.repaired).toBe(0)
    const due = Date.parse(loaded.cards[0]?.due ?? '')
    expect(due).toBe(Date.parse(anchor) + DUE_LIMIT_DAYS * 86_400_000)
    expect(loaded.cards[0]?.reps).toBe(3)
    const again = await repo.load()
    expect(again.cards[0]?.due).toBe(loaded.cards[0]?.due)
    expect(again.cards[0]?.reps).toBe(3)
  })

  it('keeps a v5 card through the database upgrade and does not rewrite it on the next load', async () => {
    const name = `travel-talk-test-${crypto.randomUUID()}`
    const raw = new Dexie(name)
    raw.version(3).stores(CARD_STORES)
    const personId = '00000000-0000-4000-8000-000000000001'
    await raw.table('people').add({
      id: personId,
      name: 'A',
      level: 0,
      settings: { ...defaultSettings, appLang: 'de', targetLang: 'vi' },
    })
    await raw.table('device').add({ id: 'device', activePersonId: personId })
    const names = ['new-3', 'learning-sameday-3', 'review-3', 'relearn-1']
    const seeded = names.map((entryName, index) => {
      const item = cases.find((entry) => entry.name === entryName)
      if (!item) throw new Error('FIXTURE')
      return { personId, cardId: `de-vi:c${index}`, ...item.from }
    })
    await raw.table('personCards').bulkAdd(seeded)
    raw.close()
    const repo = new DexieProgressRepository(name)
    const loaded = await repo.load()
    expect(loaded.repaired).toBe(0)
    expect(loaded.cards).toHaveLength(seeded.length)
    for (const card of loaded.cards) {
      const source = seeded.find((row) => canonicalCardId(row.cardId) === card.cardId)
      expect(source).toBeDefined()
      expect(card.due).toBe(source?.due)
      expect(card.state).toBe(source?.state)
      expect(card.stability).toBe(source?.stability)
      expect(card.difficulty).toBe(source?.difficulty)
      expect(card.reps).toBe(source?.reps)
      expect(card.lapses).toBe(source?.lapses)
      expect(card.last_review).toBe(source?.last_review)
      expect(card.elapsed_days).toBe(source?.elapsed_days)
      expect(card.scheduled_days).toBe(source?.scheduled_days)
      expect(card.learning_steps).toBe(source?.learning_steps)
    }
    async function rows() {
      const opened = new Dexie(name)
      opened.version(4).stores(V4_STORES)
      const stored = await opened.table('personCards').toArray()
      opened.close()
      return stored.sort((left: { cardId: string }, right: { cardId: string }) => left.cardId.localeCompare(right.cardId))
    }
    const once = await rows()
    expect(once.every((row: { due?: string; dueAt?: string; elapsed_days?: number }) => row.due && row.dueAt == null && row.elapsed_days != null)).toBe(true)
    const second = await repo.load()
    expect(second.repaired).toBe(0)
    expect(second.cards.map((card) => card.stability)).toEqual(loaded.cards.map((card) => card.stability))
    expect(await rows()).toEqual(once)
  })

  it('writes a row the 1.0.1 schema accepts, so a rollback does not reset it', async () => {
    const name = `travel-talk-test-${crypto.randomUUID()}`
    const repo = new DexieProgressRepository(name)
    const first = await repo.load()
    const personId = first.activePersonId ?? ''
    const card: StoredCard = {
      cardId: 'de-vi:emergency.help',
      due: '2026-11-20T08:00:00.000Z',
      stability: 38.2,
      difficulty: 4.5,
      elapsed_days: 3,
      scheduled_days: 12,
      learning_steps: 0,
      reps: 9,
      lapses: 1,
      state: 2,
      last_review: '2026-11-08T08:00:00.000Z',
    }
    await repo.saveCard(personId, card)
    const storedId = 'vi:emergency.help'
    const raw = new Dexie(name)
    raw.version(4).stores(V4_STORES)
    const row = await raw.table('personCards').get([personId, storedId])
    expect(raw.verno).toBe(4)
    raw.close()
    const { personId: _personId, ...stored } = row as StoredCard & { personId: string }
    const parsed = storedCardSchema101.parse(stored)
    expect(parsed).toEqual({ ...card, cardId: storedId })
    let reset = false
    try {
      storedCardSchema101.parse(stored)
    } catch {
      reset = true
    }
    expect(reset).toBe(false)
    expect(parsed.reps).toBe(9)
    expect(parsed.stability).toBe(38.2)
  })
})
