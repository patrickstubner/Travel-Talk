import '../zod-setup'
import { z } from 'zod'
import { PAIRS } from '../domain/pairs'
import { directionLangs, legacyDirection } from '../domain/direction'
import { LISTED_LANG_CODES } from '../domain/languages'
import { cleanLangOptions, migrateLangOptions } from '../domain/lang-options'
import { migrateCardList, migrateProgressKey } from '../domain/profile'
import { isSpeedStep } from '../domain/speed'
import { capDueIso } from '../srs/scheduler'
import { LEVEL_PLACEHOLDER, VOICE_ID, cleanPersonName, cleanVoices, defaultSettings, normalizeSpeed, type ImportedPerson, type ProgressSnapshot, type Settings, type StoredCard } from './types'

/** Ten people with several directions. Still capped, so a file cannot fill the database. */
export const IMPORT_LIMIT = 4_000_000

export const IMPORT_CARD_LIMIT = 8_000

/** Current export. The card fields are the same names 1.0.1 stored. Formats 1–4 stay readable. */
export const EXPORT_FORMAT = 4

export const IMPORT_NEWER = 'IMPORT_NEWER'

/** The file claims it was written more than a day ahead of this clock. */
export const IMPORT_FUTURE = 'IMPORT_FUTURE'

const DAY_MS = 86_400_000

const pairIds = PAIRS.map((pair) => pair.id) as [string, ...string[]]
const lang = z.enum(LISTED_LANG_CODES)
const speedChoice = z.union([z.literal('auto'), z.literal(0.7), z.literal(0.85), z.literal(1)])

const legacySharedFields = {
  viRegion: z.enum(['south', 'north']),
  addressVi: z.enum(['anh', 'chi', 'em', 'co', 'chu', 'bac', 'ong', 'ba']),
  addressPt: z.enum(['voce', 'senhor', 'senhora']),
  addressDe: z.enum(['sie', 'du']),
  ptSpeaker: z.enum(['obrigado', 'obrigada']),
  viContact: z.enum(['phone', 'zalo']),
  retention: z.number().finite().min(0.8).max(0.97),
  personalNote: z.string().max(500).refine((value) => !/[^\P{C}\n\t]/u.test(value)),
}

const langOptionsSchema = z
  .record(z.string(), z.record(z.string().regex(/^[a-z][a-z0-9-]{0,31}$/), z.string().regex(/^[a-z0-9-]{1,40}$/)))
  .optional()

const sharedFields = {
  langOptions: langOptionsSchema,
  retention: z.number().finite().min(0.8).max(0.97),
  personalNote: z.string().max(500).refine((value) => !/[^\P{C}\n\t]/u.test(value)),
}

const legacyFields = {
  pairId: z.enum(pairIds).nullable(),
  uiLang: z.enum(['de', 'source']),
  ...legacySharedFields,
}

/** Format 1, unchanged: optional `slow` from 0.1.0, optional `speed`, `pairId` and `uiLang`. */
const settingsSchemaV1 = z.strictObject({
  ...legacyFields,
  slow: z.boolean().optional(),
  speed: speedChoice.optional(),
})

/** Format 2 requires `speed` and forbids `slow`. It still carries `pairId` and `uiLang`. */
const settingsSchemaV2 = z.strictObject({
  ...legacyFields,
  speed: speedChoice,
})

const voicesSchema = z
  .strictObject(Object.fromEntries(LISTED_LANG_CODES.map((code) => [code, z.string().regex(VOICE_ID).optional()])))
  .optional()

/** Format 3 stores the two languages. `pairId` and `uiLang` are not fields. */
const settingsSchemaV3 = z.strictObject({
  appLang: lang,
  targetLang: lang,
  ...legacySharedFields,
  speed: speedChoice,
  voices: voicesSchema,
})

/** Format 4 writes `langOptions`. Older format-4 files with the previous fields stay readable. */
const settingsSchemaV4New = z.strictObject({
  appLang: lang,
  targetLang: lang,
  ...sharedFields,
  speed: speedChoice,
  voices: voicesSchema,
  moreTargets: z.array(lang).max(3).optional(),
  wordSpeed: z.union([z.literal(0.7), z.literal(0.85), z.literal(1)]).optional(),
})

const settingsSchemaV4Old = z.strictObject({
  appLang: lang,
  targetLang: lang,
  ...legacySharedFields,
  speed: speedChoice,
  voices: voicesSchema,
  moreTargets: z.array(lang).max(3).optional(),
  wordSpeed: z.union([z.literal(0.7), z.literal(0.85), z.literal(1)]).optional(),
})

const settingsSchemaV4 = z.union([settingsSchemaV4New, settingsSchemaV4Old])

const personName = z.string().refine((value) => cleanPersonName(value) === value)

const stamp = z.iso.datetime().max(40)

/**
 * The card stored since before 1.0.1. IndexedDB and the export keep these names
 * so an older build can read a row written by 1.1.0. The v6 scheduler card is
 * built in memory and is not what gets saved.
 */
export const storedCardSchema = z.strictObject({
  cardId: z.string().max(80).regex(/^[a-z0-9-]+:[a-z0-9.-]+$/),
  due: stamp,
  stability: z.number().finite().min(0).max(100000),
  difficulty: z.number().finite().min(0).max(10),
  elapsed_days: z.number().finite().min(0).max(100000),
  scheduled_days: z.number().finite().min(0).max(100000),
  learning_steps: z.number().int().min(0).max(100),
  reps: z.number().int().min(0).max(100000),
  lapses: z.number().int().min(0).max(100000),
  state: z.number().int().min(0).max(3),
  last_review: stamp.nullable(),
})

const personSchema = z.strictObject({
  name: personName,
  level: z.literal(LEVEL_PLACEHOLDER),
  settings: settingsSchemaV4,
  cards: z.array(storedCardSchema).max(IMPORT_CARD_LIMIT),
})

const bundleEnvelope = {
  app: z.literal('travel-talk'),
  exportedAt: z.iso.datetime().max(40),
  cards: z.array(storedCardSchema).max(2000),
}

const bundleSchema = z.discriminatedUnion('format', [
  z.strictObject({
    ...bundleEnvelope,
    format: z.literal(1),
    settings: settingsSchemaV1,
  }),
  z.strictObject({
    ...bundleEnvelope,
    format: z.literal(2),
    settings: settingsSchemaV2,
  }),
  z.strictObject({
    ...bundleEnvelope,
    format: z.literal(3),
    settings: settingsSchemaV3,
  }),
  z.strictObject({
    app: z.literal('travel-talk'),
    format: z.literal(4),
    exportedAt: z.iso.datetime().max(40),
    scope: z.enum(['person', 'all']),
    people: z.array(personSchema).min(1).max(10),
  }),
])

export type ImportOutcome = {
  snapshot: ProgressSnapshot
  skipped: number
  /** Format 1 or 2 kept the old source language when the interface was German. */
  uiNotRelabeled: boolean
  /** `person` never deletes the others. `all` replaces every person, after a separate confirmation. */
  scope: 'person' | 'all'
  people: ImportedPerson[]
}

export type ImportPreview = {
  cards: number
  earliest: string | null
  latest: string | null
  hasNote: boolean
}

function parseJson(text: string): unknown {
  return JSON.parse(text, (key, value) => {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') return undefined
    return value as unknown
  }) as unknown
}

/**
 * Reads only `app` and `format`, before the strict schema looks at the rest.
 * The update message is only for a safe integer above the current format.
 * 2.5, 1e308, Infinity (JSON `1e400`) and a string such as `"3"` fall through
 * to the generic rejection.
 */
function isNewerExport(raw: unknown): boolean {
  if (raw == null || typeof raw !== 'object' || Array.isArray(raw)) return false
  const header = raw as { app?: unknown; format?: unknown }
  const format = header.format
  return header.app === 'travel-talk' && typeof format === 'number' && Number.isSafeInteger(format) && format > EXPORT_FORMAT
}

/** A review a few seconds after the export, or ahead of this clock, stays in the file. */
function capLastReview(value: string | null, exportedAt: number, now: number): string | null {
  if (!value) return null
  const reviewed = Date.parse(value)
  const cap = Math.min(reviewed, exportedAt, now)
  if (cap === reviewed) return value
  return new Date(cap).toISOString()
}

/**
 * Two direction keys for the same target and concept become one card.
 * A file with no collision keeps the ids it already has.
 * Exact duplicate ids are rejected earlier.
 */
function collapseKnownCards(cards: readonly StoredCard[]): StoredCard[] {
  const migrated = migrateCardList(cards)
  if (migrated.cards.length === cards.length) return [...cards]
  return migrated.cards.filter((card): card is StoredCard => typeof card.cardId === 'string')
}

function knownCard(cardId: string, conceptIds: ReadonlySet<string>): boolean {
  const split = cardId.indexOf(':')
  if (split < 1) return false
  const prefix = cardId.slice(0, split)
  const conceptId = cardId.slice(split + 1)
  if (!conceptIds.has(conceptId)) return false
  if (directionLangs(prefix)) return true
  const migrated = migrateProgressKey(prefix)
  return migrated != null && !prefix.includes('-')
}

export function parseImport(text: string, conceptIds: ReadonlySet<string>): ImportOutcome {
  if (text.length > IMPORT_LIMIT) throw new Error('IMPORT_REJECTED')
  let raw: unknown
  try {
    raw = parseJson(text)
  } catch {
    throw new Error('IMPORT_REJECTED')
  }
  if (isNewerExport(raw)) throw new Error(IMPORT_NEWER)
  const parsed = bundleSchema.safeParse(raw)
  if (!parsed.success) throw new Error('IMPORT_REJECTED')
  const exportedAt = Date.parse(parsed.data.exportedAt)
  if (!Number.isFinite(exportedAt)) throw new Error('IMPORT_REJECTED')
  const now = Date.now()
  if (exportedAt > now + DAY_MS) throw new Error(IMPORT_FUTURE)
  if (parsed.data.format === 4) return parsePeople(parsed.data, conceptIds, exportedAt, now)
  if (parsed.data.format === 3 && parsed.data.settings.appLang === parsed.data.settings.targetLang) throw new Error('IMPORT_REJECTED')
  const capped = parsed.data.cards.map((card) => {
    const lastReview = capLastReview(card.last_review, exportedAt, now)
    return {
      ...card,
      last_review: lastReview,
      due: capDueIso(card.due, lastReview, now),
    }
  })
  const ids = capped.map((card) => card.cardId)
  if (new Set(ids).size !== ids.length) throw new Error('IMPORT_REJECTED')
  const accepted: StoredCard[] = []
  let skipped = 0
  for (const card of capped) {
    if (!knownCard(card.cardId, conceptIds)) {
      skipped += 1
      continue
    }
    accepted.push(card)
  }
  const cards = collapseKnownCards(accepted)
  const migrated = settingsFromBundle(parsed.data)
  const person: ImportedPerson = { name: '', settings: migrated.settings, cards }
  return {
    snapshot: {
      settings: migrated.settings,
      cards,
    },
    skipped,
    uiNotRelabeled: migrated.uiNotRelabeled,
    scope: 'person',
    people: [person],
  }
}

function parsePeople(
  data: Extract<z.infer<typeof bundleSchema>, { format: 4 }>,
  conceptIds: ReadonlySet<string>,
  exportedAt: number,
  now: number,
): ImportOutcome {
  if (data.scope === 'person' && data.people.length !== 1) throw new Error('IMPORT_REJECTED')
  const people: ImportedPerson[] = []
  let skipped = 0
  let total = 0
  for (const person of data.people) {
    const settings = settingsFromV4(person.settings)
    const capped = person.cards.map((card) => {
      const lastReview = capLastReview(card.last_review, exportedAt, now)
      return { ...card, last_review: lastReview, due: capDueIso(card.due, lastReview, now) }
    })
    const ids = capped.map((card) => card.cardId)
    if (new Set(ids).size !== ids.length) throw new Error('IMPORT_REJECTED')
    const accepted: StoredCard[] = []
    for (const card of capped) {
      total += 1
      if (total > IMPORT_CARD_LIMIT) throw new Error('IMPORT_REJECTED')
      if (!knownCard(card.cardId, conceptIds)) {
        skipped += 1
        continue
      }
      accepted.push(card)
    }
    people.push({ name: person.name, settings, cards: collapseKnownCards(accepted) })
  }
  const first = people[0]
  if (!first) throw new Error('IMPORT_REJECTED')
  return {
    snapshot: {
      settings: first.settings,
      cards: people.flatMap((person) => person.cards),
    },
    skipped,
    uiNotRelabeled: false,
    scope: data.scope,
    people,
  }
}

function settingsFromV4(settings: z.infer<typeof settingsSchemaV4>): Settings {
  if (settings.appLang === settings.targetLang) throw new Error('IMPORT_REJECTED')
  const more = settings.moreTargets ?? []
  if (new Set(more).size !== more.length) throw new Error('IMPORT_REJECTED')
  if (more.some((entry) => entry === settings.appLang || entry === settings.targetLang)) throw new Error('IMPORT_REJECTED')
  const voices = cleanVoices(settings.voices)
  const langOptions = 'langOptions' in settings ? cleanLangOptions(settings.langOptions) : migrateLangOptions(settings)
  if ('langOptions' in settings && settings.langOptions) {
    const cleaned = cleanLangOptions(settings.langOptions)
    const raw = settings.langOptions
    for (const [code, row] of Object.entries(raw)) {
      if (!LISTED_LANG_CODES.includes(code as (typeof LISTED_LANG_CODES)[number])) throw new Error('IMPORT_REJECTED')
      for (const [optionId, choiceId] of Object.entries(row)) {
        if (cleaned[code as keyof typeof cleaned]?.[optionId] !== choiceId) throw new Error('IMPORT_REJECTED')
      }
    }
  }
  return {
    appLang: settings.appLang,
    targetLang: settings.targetLang,
    langOptions,
    retention: settings.retention,
    personalNote: settings.personalNote,
    speed: settings.speed,
    ...(voices ? { voices } : {}),
    ...(more.length > 0 ? { moreTargets: more } : {}),
    ...(isSpeedStep(settings.wordSpeed) ? { wordSpeed: settings.wordSpeed } : {}),
  }
}

function settingsFromBundle(data: Exclude<z.infer<typeof bundleSchema>, { format: 4 }>): { settings: Settings; uiNotRelabeled: boolean } {
  if (data.format === 3) {
    const voices = cleanVoices(data.settings.voices)
    return {
      uiNotRelabeled: false,
      settings: {
        appLang: data.settings.appLang,
        targetLang: data.settings.targetLang,
        langOptions: migrateLangOptions(data.settings),
        retention: data.settings.retention,
        personalNote: data.settings.personalNote,
        speed: data.settings.speed,
        ...(voices ? { voices } : {}),
      },
    }
  }
  const legacy = legacyDirection(data.settings.pairId)
  const uiNotRelabeled = data.settings.uiLang === 'de' && legacy != null && legacy.app !== 'de'
  const speed = data.format === 1 ? normalizeSpeed(data.settings.speed, data.settings.slow) : data.settings.speed
  const shared =
    data.format === 1
      ? (({ pairId: _pairId, uiLang: _uiLang, slow: _slow, speed: _speed, ...rest }) => rest)(data.settings)
      : (({ pairId: _pairId, uiLang: _uiLang, speed: _speed, ...rest }) => rest)(data.settings)
  return {
    uiNotRelabeled,
    settings: {
      appLang: legacy?.app ?? null,
      targetLang: legacy?.target ?? null,
      langOptions: migrateLangOptions(shared),
      retention: shared.retention,
      personalNote: shared.personalNote,
      speed,
    },
  }
}

export function previewImport(snapshot: ProgressSnapshot): ImportPreview {
  const times: number[] = []
  for (const card of snapshot.cards) {
    times.push(Date.parse(card.due))
    if (card.last_review) times.push(Date.parse(card.last_review))
  }
  const finite = times.filter((value) => !Number.isNaN(value)).sort((a, b) => a - b)
  const earliest = finite[0]
  const latest = finite[finite.length - 1]
  return {
    cards: snapshot.cards.length,
    earliest: earliest == null ? null : new Date(earliest).toISOString().slice(0, 10),
    latest: latest == null ? null : new Date(latest).toISOString().slice(0, 10),
    hasNote: snapshot.settings.personalNote.trim().length > 0,
  }
}

export function retainLocalNote(current: string, incoming: string): string {
  return importKeepsLocalNote(incoming) ? current : incoming
}

/** An empty or whitespace note keeps the local note. A missing `personalNote` field never reaches this function: the strict schema rejects the whole file. */
export function importKeepsLocalNote(incoming: string): boolean {
  return incoming.trim().length === 0
}

function exportSettings(settings: Settings, includeNote: boolean): Record<string, unknown> {
  const voices = cleanVoices(settings.voices)
  const more = settings.moreTargets ?? []
  return {
    appLang: settings.appLang,
    targetLang: settings.targetLang,
    langOptions: cleanLangOptions(settings.langOptions),
    retention: settings.retention,
    personalNote: includeNote ? settings.personalNote : '',
    speed: settings.speed,
    ...(voices ? { voices } : {}),
    ...(more.length > 0 ? { moreTargets: more } : {}),
    ...(isSpeedStep(settings.wordSpeed) ? { wordSpeed: settings.wordSpeed } : {}),
  }
}

function exportName(snapshot: ProgressSnapshot): string {
  const people = snapshot.people ?? []
  const active = people.find((person) => person.id === snapshot.activePersonId) ?? people[0]
  return cleanPersonName(active?.name) ?? 'A'
}

export function toExport(
  snapshot: ProgressSnapshot,
  now: Date,
  includeNote = false,
  pack?: { scope: 'person' | 'all'; people: readonly ImportedPerson[] },
): string {
  const people = pack?.people ?? [{ name: exportName(snapshot), settings: snapshot.settings, cards: snapshot.cards }]
  return JSON.stringify(
    {
      app: 'travel-talk',
      format: EXPORT_FORMAT,
      exportedAt: now.toISOString(),
      scope: pack?.scope ?? 'person',
      people: people.map((person) => ({
        name: cleanPersonName(person.name) ?? exportName(snapshot),
        level: LEVEL_PLACEHOLDER,
        settings: exportSettings(person.settings, includeNote),
        cards: person.cards,
      })),
    },
    null,
    2,
  )
}

export function emptySnapshot(): ProgressSnapshot {
  return { settings: { ...defaultSettings }, cards: [] }
}
