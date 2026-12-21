import { DAILY_NEW_CAP } from '../srs/session'
import { builtDay } from './day-plan'
import type { ExerciseItem, ExerciseModule, PlanInput } from './types'
import type { Catalog } from '../domain/schema'
import type { Settings, StoredCard } from '../storage/types'
import { regionFromSettings } from '../storage/types'
import { sourceLang } from '../domain/languages'
import type { SessionKind } from '../srs/session'

export type PlanDayInput = {
  modules: readonly ExerciseModule[]
  catalog: Catalog
  cards: readonly StoredCard[]
  direction: string
  now: Date
  settings: Settings
  kind: SessionKind
}

function baseInput(input: PlanDayInput): Omit<PlanInput, 'budget'> | null {
  const app = input.settings.appLang
  const target = input.settings.targetLang
  if (!app || !target) return null
  return {
    catalog: input.catalog,
    cards: input.cards,
    direction: input.direction,
    now: input.now,
    kind: input.kind,
    app: sourceLang(app),
    target,
    region: regionFromSettings(input.settings, target),
    skipWords: input.settings.skipWords === true,
  }
}

/**
 * Asks each available module for its share, then keeps the order from `buildDay`.
 * A module that is neither phrase nor word is appended after that queue,
 * and only while the daily cap still has room.
 */
export function planDay(input: PlanDayInput): ExerciseItem[] {
  const base = baseInput(input)
  if (!base) return []
  const available = input.modules.filter((module) => module.available({ catalog: base.catalog, app: base.app, target: base.target }))
  const day = builtDay(base)
  const phraseBudget = day.items.filter((item) => item.kind === 'sentence').length
  const wordBudget = day.items.filter((item) => item.kind === 'word').length
  const lists = new Map<string, ExerciseItem[]>()
  for (const module of available) {
    const budget = module.type === 'phrase' ? phraseBudget : module.type === 'word' ? wordBudget : DAILY_NEW_CAP
    lists.set(module.type, module.plan({ ...base, budget }))
  }
  const out: ExerciseItem[] = []
  const cursor = new Map<string, number>()
  for (const item of day.items) {
    const type = item.kind === 'word' ? 'word' : 'phrase'
    const list = lists.get(type) ?? []
    const at = cursor.get(type) ?? 0
    const next = list[at]
    if (!next || next.id !== item.id) continue
    out.push(next)
    cursor.set(type, at + 1)
  }
  for (const module of available) {
    if (module.type === 'phrase' || module.type === 'word') continue
    const room = Math.max(0, DAILY_NEW_CAP - out.length)
    const planned = (lists.get(module.type) ?? []).slice(0, room)
    out.push(...planned)
  }
  return out
}

export function sentenceSlotsFor(input: PlanDayInput): number {
  const base = baseInput(input)
  if (!base) return 0
  return builtDay(base).sentenceSlots
}
