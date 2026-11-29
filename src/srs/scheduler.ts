import { dateChrono, defineScheduler, Rating, State, type Grade } from 'ts-fsrs'
import {
  schedulerDesiredRetentionMiddleware,
  schedulerFuzzingMiddleware,
  schedulerLearningStepsMiddleware,
  schedulerMaximumIntervalMiddleware,
  schedulerMonotonicIntervalMiddleware,
  schedulerScheduledDaysMiddleware,
  schedulerStatsMiddleware,
} from 'ts-fsrs/middlewares'
import { FSRS6Model, migrateFSRS6Parameters } from 'ts-fsrs/models/fsrs-6'
import type { StoredCard } from '../storage/types'

/**
 * FSRS-6 on the ts-fsrs 6 scheduler. FSRS-7 is a different model: it needs a
 * history replay and must not reuse these weights. This module does not import it.
 *
 * Scheduling uses the same FSRS-6 weights as ts-fsrs 5.4.2, with the retention
 * passed in by the caller, fuzz off, learning steps 1m/10m and relearning 10m.
 * Memory state (stability, difficulty, state, reps, lapses, learning step)
 * matches 5.4.2. Two due dates do not:
 * Hard while the card is still on those two learning steps is due after
 * 5 minutes 30 seconds. Version 5.4.2 rounded that average up to 6 minutes.
 * Easy on a weak card that is just leaving the learning steps is due one day
 * later when 5.4.2 put Good and Easy on the same day. Version 6 always places
 * Easy after Good. The stored row keeps the 1.0.1 field names.
 */
const definition = defineScheduler({
  model: FSRS6Model,
  chrono: dateChrono,
}).use(
  schedulerDesiredRetentionMiddleware,
  schedulerFuzzingMiddleware,
  schedulerStatsMiddleware,
  schedulerScheduledDaysMiddleware,
  schedulerLearningStepsMiddleware,
  schedulerMaximumIntervalMiddleware,
  schedulerMonotonicIntervalMiddleware,
)

const FSRS6_WEIGHTS = migrateFSRS6Parameters()

/** A due date further than this past the last review (or now) is capped. About 100 years. */
export const DUE_LIMIT_DAYS = 36_500

const DAY_MS = 86_400_000

const LEARNING_STEPS = ['1m', '10m'] as const
const RELEARNING_STEPS = ['10m'] as const

type Scheduler = ReturnType<typeof definition.create>
type SchedulerCard = ReturnType<Scheduler['newCard']>

const schedulers = new Map<string, Scheduler>()

function schedulerFor(retention: number, fuzz: boolean): Scheduler {
  const key = `${retention}:${fuzz ? 1 : 0}`
  const cached = schedulers.get(key)
  if (cached) return cached
  const created = definition.create({
    config: {
      weights: FSRS6_WEIGHTS,
      fractionalDays: false,
      enableShortTerm: true,
      numRelearningSteps: RELEARNING_STEPS.length,
      desiredRetention: retention,
      learningSteps: LEARNING_STEPS,
      relearningSteps: RELEARNING_STEPS,
      enableFuzz: fuzz,
      maximumInterval: DUE_LIMIT_DAYS,
      clearStatsOnForget: false,
    },
  })
  schedulers.set(key, created)
  return created
}

/** The card the rest of the app already stores. Dates are `Date`. Elapsed days are ours, not the library's. */
export type Card = {
  due: Date
  stability: number
  difficulty: number
  elapsed_days: number
  scheduled_days: number
  learning_steps: number
  reps: number
  lapses: number
  state: (typeof State)[keyof typeof State]
  last_review?: Date
}

export function emptyCard(now: Date): Card {
  return fromScheduler(schedulerFor(0.9, false).newCard({ now, cardId: 'card' }), 0)
}

/** Keeps `due` when it is already inside the horizon. The anchor is `lastReview`, or `nowMs` when there is none. */
export function capDueIso(due: string, lastReview: string | null, nowMs: number): string {
  const dueMs = Date.parse(due)
  if (!Number.isFinite(dueMs)) return due
  const reviewed = lastReview ? Date.parse(lastReview) : Number.NaN
  const anchor = Number.isFinite(reviewed) ? reviewed : nowMs
  const limit = anchor + DUE_LIMIT_DAYS * DAY_MS
  if (dueMs <= limit) return due
  return new Date(limit).toISOString()
}

function capDueDate(due: Date, lastReview: Date | undefined, now: Date): Date {
  const capped = capDueIso(due.toISOString(), lastReview ? lastReview.toISOString() : null, now.getTime())
  return capped === due.toISOString() ? due : new Date(capped)
}

/** A last review dated after this clock would schedule the card years ahead. Pin it to now. */
export function capReviewedCard(card: Card, now: Date): Card {
  const reviewed = card.last_review
  if (reviewed && reviewed.getTime() > now.getTime()) return { ...card, last_review: new Date(now.getTime()) }
  return card
}

/** UTC calendar days, the same difference ts-fsrs 5.4.2 stored as `elapsed_days`. */
function elapsedDays(card: Card, now: Date): number {
  if (card.state === State.New || !card.last_review) return 0
  const last = card.last_review
  const start = Date.UTC(last.getUTCFullYear(), last.getUTCMonth(), last.getUTCDate())
  const end = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  return Math.max(0, Math.floor((end - start) / DAY_MS))
}

function readable(card: Card): boolean {
  return (
    Number.isFinite(card.stability) &&
    card.stability >= 0 &&
    card.stability <= 100000 &&
    Number.isFinite(card.difficulty) &&
    card.difficulty >= 0 &&
    card.difficulty <= 10 &&
    Number.isFinite(card.elapsed_days) &&
    card.elapsed_days >= 0 &&
    card.elapsed_days <= 100000 &&
    Number.isFinite(card.scheduled_days) &&
    card.scheduled_days >= 0 &&
    card.scheduled_days <= 100000 &&
    Number.isInteger(card.learning_steps) &&
    card.learning_steps >= 0 &&
    card.learning_steps <= 100 &&
    Number.isInteger(card.reps) &&
    card.reps >= 0 &&
    card.reps <= 100000 &&
    Number.isInteger(card.lapses) &&
    card.lapses >= 0 &&
    card.lapses <= 100000 &&
    Number.isInteger(card.state) &&
    card.state >= State.New &&
    card.state <= State.Relearning &&
    !Number.isNaN(card.due.getTime()) &&
    (card.last_review == null || !Number.isNaN(card.last_review.getTime()))
  )
}

function scheduleStatus(state: Card['state']): 'new' | 'learning' | 'review' {
  if (state === State.New) return 'new'
  if (state === State.Review) return 'review'
  return 'learning'
}

function toSchedulerCard(card: Card): SchedulerCard {
  return definition.schema.card.parse({
    cardId: 'card',
    dueAt: card.due,
    lastReviewAt: card.state === State.New || card.last_review == null ? null : card.last_review,
    stability: card.stability,
    difficulty: card.difficulty,
    state: card.state,
    scheduleStatus: scheduleStatus(card.state),
    scheduledDays: card.scheduled_days,
    learningStep: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
  })
}

function fromScheduler(card: SchedulerCard, elapsed: number): Card {
  return {
    due: card.dueAt,
    stability: card.stability,
    difficulty: card.difficulty,
    elapsed_days: elapsed,
    scheduled_days: card.scheduledDays,
    learning_steps: card.learningStep,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    ...(card.lastReviewAt ? { last_review: card.lastReviewAt } : {}),
  }
}

function duesOf(card: Card, now: Date, retention: number): Record<Grade, Date> {
  const scheduler = schedulerFor(retention, false)
  const dues: Record<Grade, Date> = {
    [Rating.Again]: now,
    [Rating.Hard]: now,
    [Rating.Good]: now,
    [Rating.Easy]: now,
  }
  for (const candidate of scheduler.preview({ card: toSchedulerCard(card), now })) {
    dues[candidate.grade] = candidate.card.dueAt
  }
  return dues
}

export function reviewCard(card: Card, grade: Grade, now: Date, retention: number, fuzz: boolean): Card {
  const ready = capReviewedCard(card, now)
  if (!readable(ready)) return emptyCard(now)
  try {
    const scheduler = schedulerFor(retention, fuzz)
    const next = scheduler.review({ card: toSchedulerCard(ready), now, grade }).card
    const stored = fromScheduler(next, elapsedDays(ready, now))
    return { ...stored, due: capDueDate(stored.due, stored.last_review, now) }
  } catch {
    return ready
  }
}

/** Next due date for each button. Fuzz is off so the label matches the stored card. */
export function previewDue(card: Card, now: Date, retention: number): Record<Grade, Date> {
  const ready = capReviewedCard(card, now)
  if (!readable(ready)) {
    try {
      return duesOf(emptyCard(now), now, retention)
    } catch {
      return {
        [Rating.Again]: now,
        [Rating.Hard]: now,
        [Rating.Good]: now,
        [Rating.Easy]: now,
      }
    }
  }
  try {
    const dues = duesOf(ready, now, retention)
    return {
      [Rating.Again]: capDueDate(dues[Rating.Again], ready.last_review, now),
      [Rating.Hard]: capDueDate(dues[Rating.Hard], ready.last_review, now),
      [Rating.Good]: capDueDate(dues[Rating.Good], ready.last_review, now),
      [Rating.Easy]: capDueDate(dues[Rating.Easy], ready.last_review, now),
    }
  } catch {
    return {
      [Rating.Again]: ready.due,
      [Rating.Hard]: ready.due,
      [Rating.Good]: ready.due,
      [Rating.Easy]: ready.due,
    }
  }
}

export function toStored(cardId: string, card: Card): StoredCard {
  return {
    cardId,
    due: card.due.toISOString(),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsed_days: card.elapsed_days,
    scheduled_days: card.scheduled_days,
    learning_steps: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    last_review: card.last_review ? card.last_review.toISOString() : null,
  }
}

export function fromStored(stored: StoredCard): Card {
  return {
    due: new Date(stored.due),
    stability: stored.stability,
    difficulty: stored.difficulty,
    elapsed_days: stored.elapsed_days,
    scheduled_days: stored.scheduled_days,
    learning_steps: stored.learning_steps,
    reps: stored.reps,
    lapses: stored.lapses,
    state: stored.state as Card['state'],
    ...(stored.last_review ? { last_review: new Date(stored.last_review) } : {}),
  }
}

export { Rating }
export type { Grade }
