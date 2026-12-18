import type { Catalog } from '../domain/schema'
import type { Lang } from '../domain/languages'
import { createQueries } from '../content/queries'
import { buildDay, type DayPlan } from '../srs/day'
import { orderedConcepts, usableConcepts } from '../srs/session'
import type { PlanInput } from './types'

export function conceptsFor(catalog: Catalog, app: Lang, target: Lang, region: 'south' | 'north') {
  return usableConcepts(orderedConcepts(catalog), app, target, region)
}

/** The day's queue from `srs/day.ts`. Callers filter it. They do not restate the rules. */
export function builtDay(input: Omit<PlanInput, 'budget'>): DayPlan {
  return buildDay(
    conceptsFor(input.catalog, input.app, input.target, input.region),
    input.cards,
    input.direction,
    input.now,
    input.kind,
    input.skipWords,
    createQueries(input.catalog),
  )
}
