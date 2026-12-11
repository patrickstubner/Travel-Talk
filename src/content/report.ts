import { readFileSync } from 'node:fs'
import { rawCatalog } from '../../content/index'
import { TARGET_LANGS } from '../domain/languages'
import { catalogSchema, formatCatalogIssues, type Catalog } from '../domain/schema'
import { ALIGN_FILE, AUDIO_FILE, allSpeechLines } from './resolve'
import { wordAudioFile } from './queries'

const MARKUP = /<\/?[A-Za-z!]|javascript\s*:|data\s*:/i

export type ContentReport = {
  ok: boolean
  counts: {
    situations: number
    concepts: number
    words: number
    wordSounds: number
    cultureNotes: number
    infoCards: number
    pairNotes: number
  }
  problems: string[]
}

export function contentReport(catalog: unknown = rawCatalog): ContentReport {
  const parsed = catalogSchema.safeParse(catalog)
  const problems = parsed.success ? [] : formatCatalogIssues(parsed.error.issues).split('\n').filter((line) => line.length > 0)
  const data = parsed.success ? parsed.data : null
  if (data) problems.push(...textProblems(data), ...audioProblems(data), ...manifestAudioProblems())
  return {
    ok: problems.length === 0,
    counts: {
      situations: data?.situations.length ?? 0,
      concepts: data?.concepts.length ?? 0,
      words: data?.words.length ?? 0,
      wordSounds: data?.wordSounds.length ?? 0,
      cultureNotes: data?.cultureNotes.length ?? 0,
      infoCards: data?.infoCards.length ?? 0,
      pairNotes: data?.pairNotes.length ?? 0,
    },
    problems,
  }
}

export function formatContentReport(report: ContentReport): string {
  const lines = [
    'Content check',
    `  situations: ${report.counts.situations}`,
    `  concepts: ${report.counts.concepts}`,
    `  words: ${report.counts.words}`,
    `  word sounds: ${report.counts.wordSounds}`,
    `  culture notes: ${report.counts.cultureNotes}`,
    `  info cards: ${report.counts.infoCards}`,
    `  pair notes: ${report.counts.pairNotes}`,
  ]
  if (report.ok) {
    lines.push('OK')
    return lines.join('\n')
  }
  lines.push('Failed')
  for (const problem of report.problems) lines.push(`  ${problem}`)
  return lines.join('\n')
}

function textProblems(catalog: Catalog): string[] {
  const problems: string[] = []
  walk(catalog, (path, text) => {
    if (MARKUP.test(text)) problems.push(`${path}: text is outside the RichText whitelist`)
  })
  return problems
}

function audioProblems(catalog: Catalog): string[] {
  const problems: string[] = []
  const seen = new Set<string>()
  const check = (file: string, where: string) => {
    if (seen.has(`${where}:${file}`)) return
    seen.add(`${where}:${file}`)
    if (!AUDIO_FILE.test(file)) problems.push(`${where}: audio file "${file}" does not match AUDIO_FILE`)
  }
  for (const line of allSpeechLines(catalog.concepts)) check(line.file, line.file)
  for (const word of catalog.words) {
    for (const lang of TARGET_LANGS) {
      check(wordAudioFile(word, lang, 'south'), word.id)
      check(wordAudioFile(word, lang, 'north'), word.id)
    }
  }
  return problems
}

function walk(value: unknown, visit: (path: string, text: string) => void, path = 'catalog'): void {
  if (typeof value === 'string') {
    visit(path, value)
    return
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => walk(item, visit, `${path}[${index}]`))
    return
  }
  if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue
      walk(item, visit, `${path}.${key}`)
    }
  }
}

export function manifestAudioProblems(): string[] {
  let listed: unknown
  try {
    listed = JSON.parse(readFileSync('public/audio/manifest.json', 'utf8'))
  } catch {
    return ['public/audio/manifest.json could not be read']
  }
  if (!Array.isArray(listed)) return ['public/audio/manifest.json is not a list']
  const problems: string[] = []
  for (const file of listed) {
    if (typeof file !== 'string' || !(AUDIO_FILE.test(file) || ALIGN_FILE.test(file))) {
      problems.push(`manifest: "${String(file)}" is not an audio or alignment file name`)
    }
  }
  return problems
}
