import { describe, expect, it } from '@rstest/core'
import { requireCatalog } from '../content/load'
import { buildDay } from '../srs/day'
import { orderedConcepts, usableConcepts } from '../srs/session'
import { defaultSettings, type StoredCard } from '../storage/types'
import { builtDay } from './day-plan'
import { planDay } from './plan-day'
import { EXERCISES } from './registry'

const now = new Date('2026-06-01T12:00:00.000Z')
const settings = { ...defaultSettings, appLang: 'de' as const, targetLang: 'vi' as const, onboarded: true }

function cards(): StoredCard[] {
  return []
}

describe('planDay', () => {
  it('keeps the order and the ids from buildDay', () => {
    const catalog = requireCatalog()
    const concepts = usableConcepts(orderedConcepts(catalog), 'de', 'vi', 'south')
    const stored = cards()
    const day = buildDay(concepts, stored, 'de-vi', now, 'mix', false)
    const planned = planDay({
      modules: EXERCISES,
      catalog,
      cards: stored,
      direction: 'de-vi',
      now,
      settings,
      kind: 'mix',
    })
    expect(planned.map((item) => item.id)).toEqual(day.items.map((item) => item.id))
    expect(planned.map((item) => item.isNew)).toEqual(day.items.map((item) => item.isNew))
    expect(planned.map((item) => (item.exerciseType === 'word' ? 'word' : 'sentence'))).toEqual(day.items.map((item) => item.kind))
  })

  it('asks phrase and word through the same day rules', () => {
    const catalog = requireCatalog()
    const input = {
      catalog,
      cards: cards(),
      direction: 'de-vi',
      now,
      budget: 99,
      kind: 'mix' as const,
      app: 'de' as const,
      target: 'vi' as const,
      region: 'south' as const,
      skipWords: false,
    }
    const day = builtDay(input)
    const phrase = EXERCISES.find((module) => module.type === 'phrase')
    const word = EXERCISES.find((module) => module.type === 'word')
    expect(phrase?.plan(input).map((item) => item.id)).toEqual(day.items.filter((item) => item.kind === 'sentence').map((item) => item.id))
    expect(word?.plan(input).map((item) => item.id)).toEqual(day.items.filter((item) => item.kind === 'word').map((item) => item.id))
    expect(phrase?.plan({ ...input, budget: 1 }).length).toBeLessThanOrEqual(1)
    expect(word?.plan({ ...input, budget: 0 })).toEqual([])
  })
})
