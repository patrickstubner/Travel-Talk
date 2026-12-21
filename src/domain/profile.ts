import { directionLangs } from './direction'
import { regionFor } from './lang-options'
import { LANGUAGES, isLang, languageDef, shortLang, type Lang } from './languages'
import { isSpeedStep, type SpeedChoice } from './speed'
import { completeSettings, type Settings, type TargetPrefs, type UiLangSource } from './settings'
import { defaultVoice, isBundledVoiceId, voicesFor } from './voices'

export function isSpeedChoice(value: unknown): value is SpeedChoice {
  return value === 'auto' || value === 0.7 || value === 0.85 || value === 1
}

/**
 * Short code (`vi`, `pt`) back to the registered language. `pt` is Brazilian Portuguese.
 * Every registered language counts, including one that is only a learning language.
 * A short code that disappears from this list must not make stored cards unreadable.
 */
export function langFromShort(short: string): Lang | null {
  for (const language of LANGUAGES) {
    if (language.short === short) return language.code
  }
  return null
}

/**
 * A direction id (`de-vi`) or a target short code (`vi`) becomes the learning language.
 * The same language twice is not a direction and returns null.
 */
export function migrateProgressKey(directionId: string): { target: Lang } | null {
  const langs = directionLangs(directionId)
  if (langs) return { target: langs.target }
  const target = langFromShort(directionId)
  return target ? { target } : null
}

/** `de-vi:emergency.help` and `vi:emergency.help` both become `vi:emergency.help`. A non-string id is not a key. */
export function canonicalCardId(cardId: unknown): string | null {
  if (typeof cardId !== 'string') return null
  const split = cardId.indexOf(':')
  if (split < 1) return null
  const prefix = cardId.slice(0, split)
  const conceptId = cardId.slice(split + 1)
  if (!/^[a-z0-9.-]+$/.test(conceptId)) return null
  const migrated = migrateProgressKey(prefix)
  if (!migrated) return null
  const next = `${shortLang(migrated.target)}:${conceptId}`
  if (next.length > 80) return null
  return next
}

export function cardTarget(cardId: unknown): Lang | null {
  if (typeof cardId !== 'string') return null
  const split = cardId.indexOf(':')
  if (split < 1) return null
  return migrateProgressKey(cardId.slice(0, split))?.target ?? null
}

/** True when the card is this concept for the direction's learning language, in either key form. */
export function cardBelongs(cardId: string, direction: string, conceptId: string): boolean {
  const split = cardId.indexOf(':')
  if (split < 1 || cardId.slice(split + 1) !== conceptId) return false
  if (cardId.slice(0, split) === direction) return true
  const wanted = migrateProgressKey(direction)
  const have = migrateProgressKey(cardId.slice(0, split))
  return wanted != null && have != null && wanted.target === have.target
}

type CardLike = {
  cardId: unknown
  reps?: number
  lapses?: number
  last_review?: string | null
  due?: string
  stability?: number
}

function finiteTime(value: string | null | undefined): number {
  if (!value) return 0
  const parsed = Date.parse(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function sourceId(cardId: unknown): string {
  return typeof cardId === 'string' ? cardId : ''
}

/**
 * Positive when `left` is the card to keep.
 * More reviews, then the later review, then the later due date, then higher stability.
 * The last step is the lexicographically smaller source id, so the result does not
 * depend on which row was read first.
 */
function compareProgress(left: CardLike, right: CardLike, leftSource: string, rightSource: string): number {
  const reps = (left.reps ?? 0) - (right.reps ?? 0)
  if (reps !== 0) return reps
  const reviewed = finiteTime(left.last_review) - finiteTime(right.last_review)
  if (reviewed !== 0) return reviewed
  const due = finiteTime(left.due) - finiteTime(right.due)
  if (due !== 0) return due
  const stability = (left.stability ?? 0) - (right.stability ?? 0)
  if (stability !== 0) return stability
  if (leftSource < rightSource) return 1
  if (leftSource > rightSource) return -1
  return 0
}

/**
 * One card for one target and concept.
 * The winner's schedule is kept (state, difficulty, elapsed and scheduled days,
 * learning step, due, stability). Reps and lapses are the larger of the two,
 * so neither history is thrown away. `last_review` is the later timestamp.
 * Lapses are not added together: the two rows are two views of one phrase, not
 * two separate mistakes.
 */
export function mergeProgressCards<T extends CardLike>(left: T, right: T, leftSource = sourceId(left.cardId), rightSource = sourceId(right.cardId)): T {
  const winner = compareProgress(left, right, leftSource, rightSource) >= 0 ? left : right
  const merged: T = { ...winner, reps: Math.max(left.reps ?? 0, right.reps ?? 0) }
  const later = finiteTime(left.last_review) >= finiteTime(right.last_review) ? left.last_review : right.last_review
  if (later !== undefined) merged.last_review = later
  if (left.lapses != null || right.lapses != null) merged.lapses = Math.max(left.lapses ?? 0, right.lapses ?? 0)
  return merged
}

export type MigratedCards<T> = {
  /** Canonical ids. Collisions are merged. */
  cards: T[]
  /** Rows this migration does not understand. Callers must leave them stored. */
  kept: T[]
  /** True when an id was rewritten or two rows were merged. */
  changed: boolean
}

/**
 * Rewrites direction keys onto the target language.
 * Two directions that share a target become one card via `mergeProgressCards`.
 * A row whose id is missing, not a string, or not a known language stays in `kept`.
 */
export function migrateCardList<T extends CardLike>(cards: readonly T[]): MigratedCards<T> {
  const byId = new Map<string, { card: T; sourceId: string }>()
  const kept: T[] = []
  let changed = false
  for (const card of cards) {
    if (typeof card.cardId !== 'string') {
      kept.push(card)
      continue
    }
    const nextId = canonicalCardId(card.cardId)
    if (!nextId) {
      kept.push(card)
      continue
    }
    const sourceId = card.cardId
    const next = (nextId === card.cardId ? card : { ...card, cardId: nextId }) as T
    if (nextId !== card.cardId) changed = true
    const previous = byId.get(nextId)
    if (!previous) {
      byId.set(nextId, { card: next, sourceId })
      continue
    }
    changed = true
    const merged = mergeProgressCards(previous.card, next, previous.sourceId, sourceId)
    const winnerSource = compareProgress(previous.card, next, previous.sourceId, sourceId) >= 0 ? previous.sourceId : sourceId
    byId.set(nextId, { card: merged, sourceId: winnerSource })
  }
  return { cards: [...byId.values()].map((entry) => entry.card), kept, changed }
}

export function captureTargetPrefs(settings: Settings): TargetPrefs {
  const target = settings.targetLang
  const voice = target ? settings.voices?.[target] : undefined
  return {
    speed: settings.speed,
    ...(settings.learnTempo ? { learnTempo: settings.learnTempo } : {}),
    ...(settings.wordSpeed ? { wordSpeed: settings.wordSpeed } : {}),
    ...(voice ? { voice } : {}),
    ...(target && languageDef(target).regions ? { region: regionFor(settings.langOptions, target) } : {}),
  }
}

function withoutOptional<T extends Settings>(settings: T, key: 'learnTempo' | 'wordSpeed' | 'moreTargets'): T {
  const next = { ...settings }
  delete next[key]
  return next
}

function applyPrefs(settings: Settings, target: Lang, prefs: TargetPrefs | undefined): Settings {
  if (!prefs) {
    let next: Settings = withoutOptional(withoutOptional({ ...settings, speed: 'auto' }, 'learnTempo'), 'wordSpeed')
    next = ensureTargetVoice(next, target)
    return next
  }
  let next: Settings = { ...settings, speed: prefs.speed }
  next = prefs.learnTempo ? { ...next, learnTempo: prefs.learnTempo } : withoutOptional(next, 'learnTempo')
  next = prefs.wordSpeed ? { ...next, wordSpeed: prefs.wordSpeed } : withoutOptional(next, 'wordSpeed')
  if (prefs.voice) next = { ...next, voices: { ...next.voices, [target]: prefs.voice } }
  if (languageDef(target).regions && prefs.region) {
    next = {
      ...next,
      langOptions: {
        ...next.langOptions,
        [target]: { ...next.langOptions[target], region: prefs.region },
      },
    }
  }
  return ensureTargetVoice(next, target)
}

function ensureTargetVoice(settings: Settings, target: Lang): Settings {
  const current = settings.voices?.[target]
  if (current && voicesFor(target).some((voice) => voice.id === current) && isBundledVoiceId(target, current)) return settings
  return { ...settings, voices: { ...settings.voices, [target]: defaultVoice(target).id } }
}

function targetList(settings: Settings, active: Lang): Lang[] {
  const more = new Set<Lang>()
  if (settings.targetLang && settings.targetLang !== active) more.add(settings.targetLang)
  for (const entry of settings.moreTargets ?? []) {
    if (isLang(entry) && entry !== active && entry !== settings.appLang) more.add(entry)
  }
  if (settings.appLang) more.delete(settings.appLang)
  more.delete(active)
  return [...more]
}

/**
 * Keeps the current learning language's prefs, then loads the next language.
 * A language without stored prefs starts on automatic speed and does not copy the previous tempo.
 */
export function settingsForTarget(current: Settings, target: Lang): Settings {
  const perTarget = { ...current.perTarget }
  if (current.targetLang) perTarget[current.targetLang] = captureTargetPrefs(current)
  const more = targetList({ ...current, perTarget }, target)
  let next: Settings = { ...current, targetLang: target, perTarget }
  next = more.length > 0 ? { ...next, moreTargets: more } : withoutOptional(next, 'moreTargets')
  next = applyPrefs(next, target, perTarget[target])
  next.perTarget = { ...next.perTarget, [target]: captureTargetPrefs(next) }
  return next
}

function sourceOf(previous: Settings, incoming: Settings): UiLangSource {
  if (incoming.appLangSource === 'manual' || incoming.appLangSource === 'detected') return incoming.appLangSource
  if (incoming.appLang !== previous.appLang) return 'manual'
  if (previous.appLangSource === 'manual' || previous.appLangSource === 'detected') return previous.appLangSource
  return incoming.appLang ? 'manual' : 'detected'
}

/**
 * Writes one settings object.
 * A learning-language change restores that language's tempo and voice.
 * The first time both languages are set, missing voices are filled in.
 */
export function commitSettings(previous: Settings, incoming: Settings): Settings {
  let next = incoming
  if (previous.targetLang && incoming.targetLang && previous.targetLang !== incoming.targetLang && isLang(incoming.targetLang)) {
    const moved = settingsForTarget(previous, incoming.targetLang)
    next = {
      ...moved,
      appLang: incoming.appLang,
      langOptions: incoming.langOptions,
      retention: incoming.retention,
      personalNote: incoming.personalNote,
      highlightWords: incoming.highlightWords,
      skipWords: incoming.skipWords,
      onboarded: incoming.onboarded,
      ...(incoming.voiceHintSeen ? { voiceHintSeen: true } : {}),
    }
    if (incoming.appLang && next.moreTargets) {
      const more = next.moreTargets.filter((lang) => lang !== incoming.appLang && lang !== next.targetLang)
      next = more.length > 0 ? { ...next, moreTargets: more } : withoutOptional(next, 'moreTargets')
    }
  } else if (incoming.targetLang && isLang(incoming.targetLang)) {
    next = {
      ...incoming,
      perTarget: { ...incoming.perTarget, [incoming.targetLang]: captureTargetPrefs(incoming) },
    }
  }
  next = { ...next, appLangSource: sourceOf(previous, incoming) }
  const finishing = Boolean(next.appLang && next.targetLang) && !(previous.appLang && previous.targetLang)
  if (finishing) next = completeSettings(next)
  return next
}

/** The view the pages read. Stored per-target prefs win over a stale top-level copy. */
export function presentSettings(settings: Settings): Settings {
  const target = settings.targetLang
  const prefs = target ? settings.perTarget?.[target] : undefined
  if (!target || !prefs || !isSpeedChoice(prefs.speed)) return settings
  let next: Settings = { ...settings, speed: prefs.speed }
  if (prefs.learnTempo && isSpeedStep(prefs.learnTempo)) next = { ...next, learnTempo: prefs.learnTempo }
  if (prefs.wordSpeed && isSpeedStep(prefs.wordSpeed)) next = { ...next, wordSpeed: prefs.wordSpeed }
  if (prefs.voice) next = { ...next, voices: { ...next.voices, [target]: prefs.voice } }
  if (languageDef(target).regions && prefs.region && languageDef(target).regions?.some((region) => region.id === prefs.region)) {
    next = {
      ...next,
      langOptions: {
        ...next.langOptions,
        [target]: { ...next.langOptions[target], region: prefs.region },
      },
    }
  }
  return next
}

export function learningTargets(settings: Settings): Lang[] {
  const list: Lang[] = []
  if (settings.targetLang && isLang(settings.targetLang)) list.push(settings.targetLang)
  for (const entry of settings.moreTargets ?? []) {
    if (isLang(entry) && !list.includes(entry)) list.push(entry)
  }
  return list
}
