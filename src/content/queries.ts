import { DE_ADDRESS, PT_ADDRESS, PT_SPEAKER, VI_ADDRESS } from '../../content/address'
import { splitWords as splitLine } from '../../content/gloss'
import type { WordLink } from '../../content/gloss'
import { applySound } from '../../content/word-sounds'
import { contentLang, languageDef, type Lang } from '../domain/languages'
import type { Catalog, Word } from '../domain/schema'

export type { Word }
import { conceptsForSituation as conceptsInSituation } from './resolve'
import { requireCatalog } from './load'

export type { WordLink }
export { splitLine as splitWords }

export type AddressLists = {
  vi: typeof VI_ADDRESS
  pt: typeof PT_ADDRESS
  ptSpeaker: typeof PT_SPEAKER
  de: typeof DE_ADDRESS
}

export function addressLists(): AddressLists {
  return { vi: VI_ADDRESS, pt: PT_ADDRESS, ptSpeaker: PT_SPEAKER, de: DE_ADDRESS }
}

/** Regional citation when the language declares regions and a northern form exists. */
export function spokenCitation(word: Word, lang: Lang, region: string): string {
  const code = contentLang(lang)
  if (languageHasRegions(code) && region === 'north' && word.north) return word.north
  return word.citation[code] ?? word.citation.de
}

/** `{lang}/{id}__region__base.m4a`. The voice folder is added later by `voiceFile`. */
export function wordAudioFile(word: Word, lang: Lang, region: string): string {
  const code = contentLang(lang)
  const area = languageHasRegions(code) && word.north ? region : 'any'
  return `${code}/${word.id}__${area}__base.m4a`
}

function languageHasRegions(lang: Lang): boolean {
  return Boolean(languageDef(lang).regions)
}

export type CatalogQueries = Catalog & {
  situation(id: string): Catalog['situations'][number] | undefined
  conceptsForSituation(id: string): Catalog['concepts']
  concept(id: string): Catalog['concepts'][number] | undefined
  word(id: string): Word | undefined
  wordIds(): string[]
  spokenCitation(word: Word, lang: Lang, region: string): string
  wordAudioFile(word: Word, lang: Lang, region: string): string
  wordSound(word: Word, target: Lang, app: Lang, region: string): { ipa: string; read: string }
  keywordsOf(conceptId: string): Word[]
  splitWords(text: string, lang?: string): string[]
  address: AddressLists
}

export function createQueries(catalog: Catalog): CatalogQueries {
  const data: Catalog = {
    situations: catalog.situations,
    concepts: catalog.concepts,
    cultureNotes: catalog.cultureNotes,
    infoCards: catalog.infoCards,
    pairNotes: catalog.pairNotes,
    words: catalog.words,
    wordSounds: catalog.wordSounds,
  }
  const byWord = new Map(data.words.map((word) => [word.id, word]))
  const bySound = new Map(data.wordSounds.map((sound) => [sound.id, sound]))
  return {
    ...data,
    situation(id) {
      return data.situations.find((row) => row.id === id)
    },
    conceptsForSituation(id) {
      return conceptsInSituation(data, id)
    },
    concept(id) {
      return data.concepts.find((row) => row.id === id)
    },
    word(id) {
      return byWord.get(id)
    },
    wordIds() {
      return data.words.map((word) => word.id)
    },
    spokenCitation(word, lang, region) {
      return spokenCitation(word, lang, region)
    },
    wordAudioFile(word, lang, region) {
      return wordAudioFile(word, lang, region)
    },
    wordSound(word, target, app, region) {
      const entry = bySound.get(word.id)
      if (!entry) throw new Error('WORD_SOUND')
      return applySound(entry as Parameters<typeof applySound>[0], word, target, app, region)
    },
    keywordsOf(conceptId) {
      return data.words.filter((word) => word.sentences.includes(conceptId))
    },
    splitWords(text, lang) {
      return splitLine(text, lang)
    },
    address: addressLists(),
  }
}

export function emptyQueries(): CatalogQueries {
  return createQueries({
    situations: [],
    concepts: [],
    cultureNotes: [],
    infoCards: [],
    pairNotes: [],
    words: [],
    wordSounds: [],
  })
}

let cached: CatalogQueries | null = null

/** The validated catalog as queries. Pages pass the hook value instead of calling this. */
export function catalogQueries(): CatalogQueries {
  cached ??= createQueries(requireCatalog())
  return cached
}
