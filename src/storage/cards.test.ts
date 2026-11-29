import { describe, expect, it } from 'vitest'
import { readStoredCard, upgradedCardRecord, writeStoredCard } from './cards'
import type { StoredCard } from './types'

const v5: StoredCard = {
  cardId: 'de-vi:emergency.help',
  due: '2026-10-18T08:00:00.000Z',
  stability: 8.2956,
  difficulty: 1,
  elapsed_days: 0,
  scheduled_days: 8,
  learning_steps: 0,
  reps: 1,
  lapses: 0,
  state: 2,
  last_review: '2026-10-10T08:00:00.000Z',
}

describe('stored cards', () => {
  it('round-trips a v5 card into the v6 row and back', () => {
    const row = writeStoredCard(v5)
    expect(row).not.toHaveProperty('elapsed_days')
    expect(row).not.toHaveProperty('due')
    expect(readStoredCard(row)).toEqual(v5)
    expect(readStoredCard({ ...v5, personId: 'p' })).toEqual(v5)
    expect(upgradedCardRecord({ ...v5, personId: 'p' })).toEqual(row)
    expect(upgradedCardRecord({ ...row, personId: 'p' })).toBeNull()
  })

  it('keeps a v6 card that omits elapsedDays and rejects a card that is neither shape', () => {
    const { elapsedDays: _elapsedDays, ...loose } = writeStoredCard(v5)
    const read = readStoredCard(loose)
    expect(read?.stability).toBe(v5.stability)
    expect(read?.reps).toBe(1)
    expect(read?.elapsed_days).toBe(0)
    expect(readStoredCard({ ...v5, ...writeStoredCard(v5) })).toBeNull()
    expect(readStoredCard({ ...v5, stability: Number.NaN })).toBeNull()
    expect(readStoredCard({ ...v5, state: 9 })).toBeNull()
    expect(readStoredCard({ ...writeStoredCard(v5), difficulty: 40 })).toBeNull()
    const hostile = JSON.parse('{"__proto__":{"polluted":true},"due":"2026-10-18T08:00:00.000Z"}', (key, value) => {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') return undefined
      return value as unknown
    })
    expect(readStoredCard(hostile)).toBeNull()
    expect(({} as { polluted?: boolean }).polluted).toBeUndefined()
  })
})
