import '../zod-setup'
import { z } from 'zod'
import type { StoredCard } from './types'

const stamp = z.iso.datetime().max(40)

const cardId = z.string().max(80).regex(/^[a-z0-9-]+:[a-z0-9.-]+$/)

const memory = {
  stability: z.number().finite().min(0).max(100000),
  difficulty: z.number().finite().min(0).max(10),
  reps: z.number().int().min(0).max(100000),
  lapses: z.number().int().min(0).max(100000),
  state: z.number().int().min(0).max(3),
}

/** Export formats 1–4 and IndexedDB rows written before the FSRS v6 migration. */
export const storedCardSchemaV5 = z.strictObject({
  cardId,
  due: stamp,
  ...memory,
  elapsed_days: z.number().finite().min(0).max(100000),
  scheduled_days: z.number().finite().min(0).max(100000),
  learning_steps: z.number().int().min(0).max(100),
  last_review: stamp.nullable(),
})

/**
 * Format 5 and IndexedDB rows written after the migration.
 * `elapsedDays` is an application field. ts-fsrs 6 does not store elapsed days;
 * the scheduler recomputes them from the review timestamps. We keep the number
 * so "introduced today" and "reviewed today" stay the same for a card rated today.
 */
export const storedCardSchemaV6 = z.strictObject({
  cardId,
  dueAt: stamp,
  ...memory,
  elapsedDays: z.number().finite().min(0).max(100000),
  scheduledDays: z.number().finite().min(0).max(100000),
  learningStep: z.number().int().min(0).max(100),
  lastReviewAt: stamp.nullable(),
})

/** A v6 card the scheduler can read when the application elapsed-day field was never written. */
const storedCardSchemaV6Loose = z.strictObject({
  cardId,
  dueAt: stamp,
  ...memory,
  elapsedDays: z.number().finite().min(0).max(100000).optional(),
  scheduledDays: z.number().finite().min(0).max(100000),
  learningStep: z.number().int().min(0).max(100),
  lastReviewAt: stamp.nullable(),
})

export type StoredCardV6 = z.infer<typeof storedCardSchemaV6>

const BLOCKED_KEY = new Set(['__proto__', 'constructor', 'prototype', 'personId'])

function ownFields(raw: object): Record<string, unknown> {
  const record: Record<string, unknown> = {}
  for (const key of Object.keys(raw)) {
    if (BLOCKED_KEY.has(key)) continue
    record[key] = (raw as Record<string, unknown>)[key]
  }
  return record
}

/**
 * Missing `elapsedDays` is not a reason to drop the card.
 * A new card has none. A reviewed card we wrote always has the number copied from `elapsed_days`.
 * Zero is only the fallback for a v6 row that never carried the application field.
 */
export function storedFromV6(card: z.infer<typeof storedCardSchemaV6Loose>): StoredCard {
  return {
    cardId: card.cardId,
    due: card.dueAt,
    stability: card.stability,
    difficulty: card.difficulty,
    elapsed_days: card.elapsedDays ?? 0,
    scheduled_days: card.scheduledDays,
    learning_steps: card.learningStep,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    last_review: card.lastReviewAt,
  }
}

export function writeStoredCard(card: StoredCard): StoredCardV6 {
  return {
    cardId: card.cardId,
    dueAt: card.due,
    stability: card.stability,
    difficulty: card.difficulty,
    elapsedDays: card.elapsed_days,
    scheduledDays: card.scheduled_days,
    learningStep: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    lastReviewAt: card.last_review,
  }
}

/** Accepts a v5 row or a v6 row. Returns null when the row is not a valid card. Does not copy unknown keys. */
export function readStoredCard(raw: unknown): StoredCard | null {
  if (raw == null || typeof raw !== 'object' || Array.isArray(raw)) return null
  const record = ownFields(raw)
  const v5 = 'due' in record
  const v6 = 'dueAt' in record
  if (v5 === v6) return null
  if (v6) {
    const parsed = storedCardSchemaV6Loose.safeParse(record)
    if (!parsed.success) return null
    return storedFromV6(parsed.data)
  }
  const parsed = storedCardSchemaV5.safeParse(record)
  if (!parsed.success) return null
  return parsed.data
}

/** The v6 row for a stored v5 card. Already-v6 and invalid rows are left untouched. */
export function upgradedCardRecord(row: object): StoredCardV6 | null {
  const record = ownFields(row)
  if ('dueAt' in record || !('due' in record)) return null
  const stored = readStoredCard(record)
  if (!stored) return null
  return writeStoredCard(stored)
}
