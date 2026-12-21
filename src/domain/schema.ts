import { z } from 'zod'
import { CONTENT_LANG_CODES, LANG_CODES, TARGET_LANGS } from './languages'

z.config({ jitless: true })

export const langSchema = z.enum(LANG_CODES)

const lang = langSchema

const textValue = z.string().min(1).max(5000)

/** One non-empty string per content language. Pseudo-languages copy from `pseudoFrom`. */
export const textAll = z.strictObject(
  Object.fromEntries(CONTENT_LANG_CODES.map((code) => [code, textValue])) as Record<(typeof CONTENT_LANG_CODES)[number], typeof textValue>,
)

const text4 = textAll

const source = z.strictObject({
  title: z.string().min(1).max(240),
  url: z.string().regex(/^https:\/\/\S+$/, 'source url must use https'),
  accessed: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
})

const variant = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/),
  label: z.string().min(1).max(40),
  text: z.string().min(1).max(400),
  speech: z.string().min(1).max(400).optional(),
  note: z.string().max(400).optional(),
})

const realization = z.strictObject({
  lang,
  region: z.enum(['south', 'north']).optional(),
  text: z.string().min(1).max(400),
  speech: z.string().min(1).max(400).optional(),
  geprueft: z.boolean(),
  variants: z.array(variant).min(1).optional(),
})

export const conceptSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9.-]+$/),
  situationIds: z.array(z.string().regex(/^[a-z0-9-]+$/)).min(1),
  priority: z.number().int().min(1).max(5),
  register: z.enum(['formal', 'neutral', 'informal']),
  tags: z.array(z.string().regex(/^[a-z0-9-]+$/)),
  context: text4,
  realizations: z.array(realization).min(TARGET_LANGS.length),
})

export const situationSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/),
  order: z.number().int(),
  depth: z.enum(['core', 'sample', 'starter']),
  title: text4,
  summary: text4,
  canDo: text4,
})

export const cultureSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/),
  situationIds: z.array(z.string()).min(1),
  regions: z.array(z.enum(['VN', 'BR', 'DE-CH', 'EN'])).min(1),
  title: text4,
  body: text4,
  sources: z.array(source).min(1),
  geprueft: z.boolean(),
})

export const infoSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/),
  situationId: z.string(),
  country: z.enum(['VN', 'BR', 'DE-CH', 'EN']),
  checkedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  title: text4,
  body: text4,
  sources: z.array(source).min(1),
  geprueft: z.boolean(),
})

export const pairNoteSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/),
  sourceLang: lang,
  targetLang: lang,
  conceptId: z.string().optional(),
  text: text4,
})

/** One checked word. The id stays `w.` plus stable English, and is never renamed. */
export const wordSchema = z.strictObject({
  id: z.string().regex(/^w\.[a-z0-9-]+$/),
  hand: z.boolean(),
  citation: text4,
  north: z.string().min(1).max(80).optional(),
  sentences: z.array(z.string().regex(/^[a-z0-9.-]+$/)).min(1),
})

const soundForm = z.strictObject({
  ipa: z.string().min(1).max(400),
  read: text4,
})

/**
 * Pronunciation for one word. One form per registered language, plus an optional
 * northern Vietnamese form. A new language adds its key here, the same way `textAll` does.
 */
export const wordSoundSchema = z.strictObject({
  id: z.string().regex(/^w\.[a-z0-9-]+$/),
  ...Object.fromEntries(CONTENT_LANG_CODES.map((code) => [code, soundForm])),
  north: soundForm.optional(),
})

type RefRow = { id: string }

function duplicateIds(rows: readonly RefRow[], add: (index: number, id: string) => void): Set<string> {
  const seen = new Set<string>()
  rows.forEach((row, index) => {
    if (seen.has(row.id)) add(index, row.id)
    seen.add(row.id)
  })
  return seen
}

export const catalogSchema = z
  .strictObject({
    situations: z.array(situationSchema).min(1),
    concepts: z.array(conceptSchema).min(1),
    cultureNotes: z.array(cultureSchema),
    infoCards: z.array(infoSchema),
    pairNotes: z.array(pairNoteSchema),
    words: z.array(wordSchema).min(1),
    wordSounds: z.array(wordSoundSchema).min(1),
  })
  .superRefine((catalog, ctx) => {
    const reportDupe = (field: string) => (index: number, id: string) => {
      ctx.addIssue({ code: 'custom', message: `duplicate ${field} id "${id}"`, path: [field, index, 'id'] })
    }
    const situationIds = duplicateIds(catalog.situations, reportDupe('situations'))
    const conceptIds = duplicateIds(catalog.concepts, reportDupe('concepts'))
    const wordIds = duplicateIds(catalog.words, reportDupe('words'))
    const soundIds = duplicateIds(catalog.wordSounds, reportDupe('wordSounds'))
    duplicateIds(catalog.cultureNotes, reportDupe('cultureNotes'))
    duplicateIds(catalog.infoCards, reportDupe('infoCards'))
    duplicateIds(catalog.pairNotes, reportDupe('pairNotes'))

    catalog.concepts.forEach((concept, index) => {
      concept.situationIds.forEach((id, at) => {
        if (!situationIds.has(id)) {
          ctx.addIssue({
            code: 'custom',
            message: `concept "${concept.id}" points at missing situation "${id}"`,
            path: ['concepts', index, 'situationIds', at],
          })
        }
      })
    })
    catalog.cultureNotes.forEach((note, index) => {
      note.situationIds.forEach((id, at) => {
        if (!situationIds.has(id)) {
          ctx.addIssue({
            code: 'custom',
            message: `culture note "${note.id}" points at missing situation "${id}"`,
            path: ['cultureNotes', index, 'situationIds', at],
          })
        }
      })
    })
    catalog.infoCards.forEach((card, index) => {
      if (!situationIds.has(card.situationId)) {
        ctx.addIssue({
          code: 'custom',
          message: `info card "${card.id}" points at missing situation "${card.situationId}"`,
          path: ['infoCards', index, 'situationId'],
        })
      }
    })
    catalog.pairNotes.forEach((note, index) => {
      if (note.conceptId && !conceptIds.has(note.conceptId)) {
        ctx.addIssue({
          code: 'custom',
          message: `pair note "${note.id}" points at missing concept "${note.conceptId}"`,
          path: ['pairNotes', index, 'conceptId'],
        })
      }
    })
    catalog.words.forEach((word, index) => {
      word.sentences.forEach((id, at) => {
        if (!conceptIds.has(id)) {
          ctx.addIssue({
            code: 'custom',
            message: `word "${word.id}" points at missing concept "${id}"`,
            path: ['words', index, 'sentences', at],
          })
        }
      })
      if (!soundIds.has(word.id)) {
        ctx.addIssue({
          code: 'custom',
          message: `word "${word.id}" has no pronunciation`,
          path: ['words', index, 'id'],
        })
      }
    })
    catalog.wordSounds.forEach((sound, index) => {
      if (!wordIds.has(sound.id)) {
        ctx.addIssue({
          code: 'custom',
          message: `pronunciation "${sound.id}" has no word`,
          path: ['wordSounds', index, 'id'],
        })
      }
    })
  })

export type Catalog = z.infer<typeof catalogSchema>
export type Concept = z.infer<typeof conceptSchema>
export type Word = z.infer<typeof wordSchema>
export type WordSound = z.infer<typeof wordSoundSchema>

export function formatCatalogIssues(issues: readonly { path: PropertyKey[]; message: string }[]): string {
  return issues
    .map((issue) => {
      const path = issue.path.map(String).join('.')
      return path ? `${path}: ${issue.message}` : issue.message
    })
    .join('\n')
}
