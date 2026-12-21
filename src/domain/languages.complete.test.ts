import { readFileSync } from 'node:fs'
import { describe, expect, it } from '@rstest/core'
import { DE_ADDRESS, PT_ADDRESS, PT_SPEAKER, VI_ADDRESS } from '../../content/address'
import { dictionaries, type Dictionary } from '../i18n/dictionary'
import { tempoFile } from './speed'
import { requireCatalog } from '../content/load'
import { allSpeechLines } from '../content/resolve'
import { APP_LANGS, LANGUAGES, type Lang } from './languages'
import type { LanguageDef } from './languages/type'

const catalog = requireCatalog()
const manifest = new Set(JSON.parse(readFileSync('public/audio/manifest.json', 'utf8')) as string[])

type Bucket = { failures: string[]; warnings: string[] }

function asDef(language: LanguageDef): LanguageDef {
  return language
}

function report(language: LanguageDef, message: string, bucket: Bucket): void {
  const line = `${language.code}: ${message}`
  const status = asDef(language).status
  if (status === 'beta') bucket.warnings.push(line)
  else if (status === 'live') bucket.failures.push(line)
}

function liveLanguages(): LanguageDef[] {
  return LANGUAGES.filter((language) => asDef(language).status === 'live')
}

function textAt(record: Record<string, string>, lang: Lang): string | undefined {
  return record[lang]
}

function requireText(language: LanguageDef, record: Record<string, string>, where: string, bucket: Bucket): void {
  const value = textAt(record, language.code as Lang)
  if (typeof value !== 'string' || value.trim().length === 0) report(language, `empty text ${where}`, bucket)
}

function keyPaths(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value == null || typeof value === 'function') return [prefix]
  if (Array.isArray(value)) return value.flatMap((item, index) => keyPaths(item, `${prefix}[${index}]`))
  return Object.entries(value).flatMap(([key, child]) => keyPaths(child, prefix ? `${prefix}.${key}` : key))
}

function callCopy(fn: (...args: never[]) => unknown): string[] {
  const tries: unknown[][] = [[], [0], [1], [2], ['word'], [0, 0], [1, 0], [0, 1, 0], [1, 2, 3], [70], [85], [100]]
  const texts: string[] = []
  for (const args of tries) {
    try {
      const result = fn(...(args as never[]))
      if (typeof result === 'string') texts.push(result)
    } catch {
      // A different arity. Another sample may fit.
    }
  }
  return texts
}

function walkCopy(value: unknown, path: string, problems: string[]): void {
  if (typeof value === 'string') {
    if (value.trim().length === 0) problems.push(`empty ${path}`)
    return
  }
  if (typeof value === 'function') {
    const texts = callCopy(value as (...args: never[]) => unknown)
    if (texts.length === 0) problems.push(`no string from ${path}`)
    for (const text of texts) {
      if (text.trim().length === 0) problems.push(`empty ${path}`)
    }
    return
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => walkCopy(item, `${path}[${index}]`, problems))
    return
  }
  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) walkCopy(child, `${path}.${key}`, problems)
  }
}

function excludedTargets(concept: object): Set<string> {
  const raw = concept as { excludeTargets?: unknown }
  if (!Array.isArray(raw.excludeTargets)) return new Set()
  return new Set(raw.excludeTargets.filter((item): item is string => typeof item === 'string'))
}

describe('language completeness', () => {
  it('checks every registered language', () => {
    const bucket: Bucket = { failures: [], warnings: [] }
    const reference = keyPaths(dictionaries.de)
    const live = liveLanguages()
    const targets = live.filter((language) => language.roles.target)

    for (const language of live) {
      if (!language.roles.app) continue
      const copy = dictionaries[language.code as keyof typeof dictionaries] as Dictionary | undefined
      if (!copy) {
        report(language, 'missing dictionary', bucket)
        continue
      }
      expect(keyPaths(copy)).toEqual(reference)
      const problems: string[] = []
      walkCopy(copy, language.code, problems)
      for (const problem of problems) report(language, problem, bucket)
    }

    for (const language of live) {
      for (const situation of catalog.situations) {
        requireText(language, situation.title, `situation ${situation.id} title`, bucket)
        requireText(language, situation.summary, `situation ${situation.id} summary`, bucket)
        requireText(language, situation.canDo, `situation ${situation.id} canDo`, bucket)
      }
      for (const note of catalog.cultureNotes) {
        requireText(language, note.title, `culture ${note.id} title`, bucket)
        requireText(language, note.body, `culture ${note.id} body`, bucket)
      }
      for (const card of catalog.infoCards) {
        requireText(language, card.title, `info ${card.id} title`, bucket)
        requireText(language, card.body, `info ${card.id} body`, bucket)
      }
      for (const note of catalog.pairNotes) {
        requireText(language, note.text, `pair ${note.id}`, bucket)
      }
      for (const concept of catalog.concepts) {
        requireText(language, concept.context, `concept ${concept.id} context`, bucket)
      }
      for (const word of catalog.words) {
        requireText(language, word.citation, `word ${word.id}`, bucket)
        if (language.code === 'vi' && word.north && word.north.trim().length === 0) {
          report(language, `word ${word.id} north`, bucket)
        }
      }
      for (const form of [...VI_ADDRESS, ...PT_ADDRESS, ...DE_ADDRESS, ...PT_SPEAKER]) {
        requireText(language, form.note, `option ${form.id}`, bucket)
      }
      if (language.label !== 'from-dictionary') {
        for (const app of APP_LANGS) {
          if ((language.label[app] ?? '').trim().length === 0) report(language, `label in ${app}`, bucket)
        }
      }
    }

    for (const concept of catalog.concepts) {
      const skipped = excludedTargets(concept)
      for (const language of targets) {
        if (skipped.has(language.code)) continue
        const rows = concept.realizations.filter((row) => row.lang === language.code && row.text.trim().length > 0)
        if (rows.length === 0) report(language, `concept ${concept.id} has no realization`, bucket)
      }
    }

    const lines = allSpeechLines(catalog.concepts)
    for (const language of targets) {
      const own = lines.filter((line) => line.lang === language.code)
      if (own.length === 0) report(language, 'no speech lines', bucket)
      for (const line of own) {
        for (const file of [line.file, tempoFile(line.file, 0.7), tempoFile(line.file, 0.85)]) {
          if (!manifest.has(file)) report(language, `missing clip ${file}`, bucket)
        }
      }
    }

    if (bucket.warnings.length > 0) console.error(bucket.warnings.join('\n'))
    expect(bucket.failures).toEqual([])
  })

  it('reports gaps for a probe language without touching pages', () => {
    const probe: LanguageDef = {
      code: 'xx',
      short: 'xx',
      roles: { app: true, target: true },
      label: { de: 'Probe', en: 'Probe', 'pt-BR': 'Probe', vi: 'Probe' },
      endonym: 'Probe',
      dir: 'rtl',
      script: 'latin',
      melody: { green: 1.5, yellow: 3 },
      spectralDistanceMax: 0.5,
      fallback: ['en'],
      status: 'live',
    }
    const bucket: Bucket = { failures: [], warnings: [] }
    const copy = dictionaries[probe.code as keyof typeof dictionaries] as Dictionary | undefined
    if (!copy) report(probe, 'missing dictionary', bucket)
    for (const situation of catalog.situations) {
      requireText(probe, situation.title, `situation ${situation.id} title`, bucket)
    }
    const rows = catalog.concepts[0]?.realizations.filter((row) => row.lang === probe.code) ?? []
    if (rows.length === 0) report(probe, `concept ${catalog.concepts[0]?.id} has no realization`, bucket)
    expect(bucket.failures.some((line) => line.startsWith('xx: missing dictionary'))).toBe(true)
    expect(bucket.failures.some((line) => line.includes('empty text'))).toBe(true)
    expect(bucket.failures.some((line) => line.includes('has no realization'))).toBe(true)
  })
})
