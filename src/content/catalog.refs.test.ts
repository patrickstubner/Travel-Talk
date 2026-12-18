import { readFileSync } from 'node:fs'
import { describe, expect, it } from '@rstest/core'
import { rawCatalog } from '../../content/index'
import { wordAudioFile } from './queries'
import { collectHelpLines } from '../audio/notes'
import { VOICES } from '../audio/voices'
import { tempoFile } from '../domain/speed'
import { requireCatalog } from './load'
import { allSpeechLines, voiceFile } from './resolve'
import { LANGUAGES, type Lang } from '../domain/languages'
import type { LanguageDef } from '../domain/languages/type'

function isListed(language: LanguageDef): boolean {
  return language.status !== 'hidden'
}

type DialogLine = { phraseId?: unknown; choices?: readonly { phraseId?: unknown }[] }
type Dialog = { phraseId?: unknown; lines?: readonly DialogLine[]; choices?: readonly { phraseId?: unknown }[] }

function idsOf(rows: readonly { id: string }[], name: string): void {
  const seen = new Set<string>()
  const dupes: string[] = []
  for (const row of rows) {
    if (seen.has(row.id)) dupes.push(row.id)
    seen.add(row.id)
  }
  expect(dupes, name).toEqual([])
}

function knownAudio(catalog: ReturnType<typeof requireCatalog>): Set<string> {
  const known = new Set<string>()
  const addClip = (file: string) => {
    known.add(file)
    known.add(tempoFile(file, 0.7))
    known.add(tempoFile(file, 0.85))
    if (file.endsWith('.m4a') && !file.includes('.r70.') && !file.includes('.r85.')) {
      known.add(file.replace(/\.m4a$/, '.align.json'))
    }
  }
  const addVoices = (file: string, lang: Lang) => {
    addClip(file)
    for (const voice of VOICES) {
      if (!voice.bundled || voice.lang !== lang) continue
      addClip(voiceFile(file, voice.id, voice.legacy))
    }
  }

  for (const line of allSpeechLines(catalog.concepts)) addVoices(line.file, line.lang)
  for (const word of catalog.words) {
    for (const language of LANGUAGES) {
      if (!isListed(language) || !language.roles.target) continue
      addVoices(wordAudioFile(word, language.code, 'south'), language.code)
      addVoices(wordAudioFile(word, language.code, 'north'), language.code)
    }
  }
  for (const line of collectHelpLines()) addClip(line.file)
  for (const voice of VOICES) {
    if (!voice.bundled) continue
    addClip(`${voice.lang}/${voice.legacy ? '' : `${voice.id}/`}voice.sample__any__base.m4a`.replace('//', '/'))
  }
  return known
}

describe('catalog references', () => {
  const catalog = requireCatalog()
  const situationIds = new Set(catalog.situations.map((situation) => situation.id))
  const conceptIds = new Set(catalog.concepts.map((concept) => concept.id))

  it('keeps ids unique inside each list', () => {
    idsOf(catalog.situations, 'situations')
    idsOf(catalog.concepts, 'concepts')
    idsOf(catalog.cultureNotes, 'culture')
    idsOf(catalog.infoCards, 'info')
    idsOf(catalog.pairNotes, 'pairs')
    idsOf(catalog.words, 'words')
    idsOf(catalog.wordSounds, 'word sounds')
  })

  it('points situation, concept, and word links at rows that exist', () => {
    for (const concept of catalog.concepts) {
      for (const id of concept.situationIds) expect(situationIds.has(id), concept.id).toBe(true)
    }
    for (const note of catalog.cultureNotes) {
      for (const id of note.situationIds) expect(situationIds.has(id), note.id).toBe(true)
    }
    for (const card of catalog.infoCards) expect(situationIds.has(card.situationId), card.id).toBe(true)
    for (const note of catalog.pairNotes) {
      if (note.conceptId) expect(conceptIds.has(note.conceptId), note.id).toBe(true)
    }
    for (const word of catalog.words) {
      for (const id of word.sentences) expect(conceptIds.has(id), word.id).toBe(true)
    }
  })

  it('points dialog lines at concepts when the catalog has dialogs', () => {
    const dialogs = (rawCatalog as { dialogs?: readonly Dialog[] }).dialogs
    if (dialogs == null) return
    expect(Array.isArray(dialogs)).toBe(true)
    for (const dialog of dialogs) {
      if (typeof dialog.phraseId === 'string') expect(conceptIds.has(dialog.phraseId)).toBe(true)
      for (const line of dialog.lines ?? []) {
        if (typeof line.phraseId === 'string') expect(conceptIds.has(line.phraseId)).toBe(true)
        for (const choice of line.choices ?? []) {
          if (typeof choice.phraseId === 'string') expect(conceptIds.has(choice.phraseId)).toBe(true)
        }
      }
      for (const choice of dialog.choices ?? []) {
        if (typeof choice.phraseId === 'string') expect(conceptIds.has(choice.phraseId)).toBe(true)
      }
    }
  })

  it('warns when a manifest file is not a lesson, word, help, or preview clip', () => {
    const listed = JSON.parse(readFileSync('public/audio/manifest.json', 'utf8')) as string[]
    const known = knownAudio(catalog)
    const orphans = listed.filter((file) => !known.has(file))
    if (orphans.length > 0) console.error(`orphan audio files:\n${orphans.join('\n')}`)
    expect(orphans).toEqual([])
  })
})
