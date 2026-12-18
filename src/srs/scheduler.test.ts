import { describe, expect, it } from '@rstest/core'
import { requireCatalog } from '../content/load'
import { DUE_LIMIT_DAYS, Rating, capDueIso, emptyCard, previewDue, reviewCard, toStored, fromStored, type Grade } from './scheduler'
import { buildSession, dueConcepts } from './session'
import cases from './v5-schedule.fixture.json'

/**
 * Hard on the 1m/10m learning steps. ts-fsrs 5.4.2 rounded (1 + 10) / 2 up to 6 minutes.
 * ts-fsrs 6 keeps 5 minutes 30 seconds. The memory state is unchanged.
 * Easy on a weak card leaving those steps can also be one day later. See the test below.
 */
const HARD_LEARNING_DUE: Record<string, string> = {
  'new-2': '2026-10-10T08:05:30.000Z',
  'learning-sameday-2': '2026-10-10T08:15:30.000Z',
  'learning-nextday-2': '2026-10-11T08:05:30.000Z',
}

describe('fsrs', () => {
  it('moves the due date after a review', () => {
    const now = new Date('2026-10-10T08:00:00.000Z')
    const next = reviewCard(emptyCard(now), Rating.Good, now, 0.9, false)
    expect(next.due.getTime()).toBeGreaterThan(now.getTime())
    expect(next.reps).toBeGreaterThan(0)
    expect(next.difficulty).toBeLessThanOrEqual(10)
  })

  it('caps a future last review to now when the card is rated', () => {
    const now = new Date('2026-10-11T08:00:00.000Z')
    const reviewed = reviewCard(emptyCard(now), Rating.Good, now, 0.9, false)
    const far = new Date(now.getTime() + 400 * 86_400_000)
    const future = fromStored({
      ...toStored('de-vi:future', reviewed),
      last_review: far.toISOString(),
    })
    const dues = previewDue(future, now, 0.9)
    expect(dues[Rating.Good].getTime()).toBeLessThan(now.getTime() + 60 * 86_400_000)
    const next = reviewCard(future, Rating.Good, now, 0.9, false)
    expect(next.last_review?.getTime()).toBe(now.getTime())
    expect(next.due.getTime()).toBeGreaterThan(now.getTime())
    expect(next.due.getTime()).toBeLessThan(far.getTime())
  })

  it('resets a card the planner cannot read, instead of postponing it', () => {
    const now = new Date('2026-10-11T08:00:00.000Z')
    const broken = fromStored({
      ...toStored('de-vi:broken', emptyCard(now)),
      stability: Number.NaN,
      difficulty: 40,
      state: 9,
    })
    const next = reviewCard(broken, Rating.Good, now, 0.9, false)
    expect(next.state).toBe(0)
    expect(next.reps).toBe(0)
    expect(next.stability).toBe(0)
    expect(next.last_review).toBeUndefined()
    const dues = previewDue(broken, now, 0.9)
    expect(dues[Rating.Good].getTime()).toBeGreaterThan(now.getTime())
    expect(dues[Rating.Good].getTime()).toBeLessThan(now.getTime() + 30 * 86_400_000)
  })

  it('caps previewDue from an old last review without moving that review to now', () => {
    const now = new Date('2026-10-11T00:00:00.000Z')
    const reviewed = new Date('2020-01-01T00:00:00.000Z')
    const card = fromStored({
      cardId: 'de-vi:old',
      due: now.toISOString(),
      stability: 100000,
      difficulty: 5,
      elapsed_days: 2000,
      scheduled_days: 36500,
      learning_steps: 0,
      reps: 20,
      lapses: 0,
      state: 2,
      last_review: reviewed.toISOString(),
    })
    const dues = previewDue(card, now, 0.9)
    const limit = reviewed.getTime() + DUE_LIMIT_DAYS * 86_400_000
    expect(dues[Rating.Easy].getTime()).toBe(limit)
    expect(dues[Rating.Easy].getTime()).toBeLessThan(now.getTime() + DUE_LIMIT_DAYS * 86_400_000)
  })

  it('caps a due date 36500 days after the last review, or after now', () => {
    const anchor = '2020-01-01T00:00:00.000Z'
    const now = Date.parse('2026-10-11T00:00:00.000Z')
    const capped = capDueIso('2300-01-01T00:00:00.000Z', anchor, now)
    expect(Date.parse(capped)).toBe(Date.parse(anchor) + DUE_LIMIT_DAYS * 86_400_000)
    expect(capDueIso('2020-06-01T00:00:00.000Z', anchor, now)).toBe('2020-06-01T00:00:00.000Z')
    expect(Date.parse(capDueIso('2300-01-01T00:00:00.000Z', null, now))).toBe(now + DUE_LIMIT_DAYS * 86_400_000)
  })

  it('keeps a short session of reviews and new cards', () => {
    const catalog = requireCatalog()
    const concepts = catalog.concepts.slice(0, 20)
    const now = new Date('2026-10-10T08:00:00.000Z')
    const due = dueConcepts(concepts, [], 'de-vi', now)
    expect(due).toHaveLength(0)
    const session = buildSession(catalog.concepts, [], 'de-vi', now)
    expect(session).toHaveLength(4)
    expect(session.every((item) => item.isNew)).toBe(true)
    const ids = new Set<string>()
    for (const concept of session) ids.add(concept.id)
    expect(ids.size).toBe(session.length)
  })

  it('schedules a migrated v5 card the same way for each rating', () => {
    for (const item of cases) {
      const stored = { cardId: 'de-vi:emergency.help', ...item.from }
      const next = toStored(
        'de-vi:emergency.help',
        reviewCard(fromStored(stored), item.grade as Grade, new Date(item.now), 0.9, false),
      )
      const { cardId: _cardId, ...got } = next
      const expected = { ...item.next, due: HARD_LEARNING_DUE[item.name] ?? item.next.due }
      expect(got, item.name).toEqual(expected)
    }
  })

  it('puts Easy one day after Good when a weak learning card graduates', () => {
    const now = new Date('2026-06-01T08:12:00.000Z')
    const card = fromStored({
      cardId: 'de-vi:emergency.help',
      due: '2026-06-01T08:12:00.000Z',
      stability: 0.10314065,
      difficulty: 8.79272653,
      elapsed_days: 0,
      scheduled_days: 0,
      learning_steps: 1,
      reps: 3,
      lapses: 0,
      state: 1,
      last_review: '2026-06-01T08:02:00.000Z',
    })
    const good = toStored('de-vi:emergency.help', reviewCard(card, Rating.Good, now, 0.9, false))
    const easy = toStored('de-vi:emergency.help', reviewCard(card, Rating.Easy, now, 0.9, false))
    // ts-fsrs 5.4.2 scheduled both ratings on 2026-06-02. Version 6 keeps Good there.
    expect(good.due).toBe('2026-06-02T08:12:00.000Z')
    expect(easy.due).toBe('2026-06-03T08:12:00.000Z')
    expect(good.stability).toBe(0.12584424)
    expect(easy.stability).toBe(0.21649012)
    expect(good.difficulty).toBe(8.77916217)
    expect(easy.difficulty).toBe(8.37454036)
    expect(good.state).toBe(2)
    expect(easy.state).toBe(2)
    expect(good.reps).toBe(4)
    expect(easy.reps).toBe(4)
    expect(good.scheduled_days).toBe(1)
    expect(easy.scheduled_days).toBe(2)
  })
})
