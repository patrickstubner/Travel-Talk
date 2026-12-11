import { DE_ADDRESS, PT_ADDRESS, PT_SPEAKER, VI_ADDRESS } from '../../content/address'
import { splitWords as splitLine } from '../../content/gloss'
import type { WordLink } from '../../content/gloss'
import { applySound } from '../../content/word-sounds'
import type { Lang } from '../domain/languages'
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

/** Northern Vietnamese citation when it differs. Every other language uses `citation`. */
export function spokenCitation(word: Word, lang: Lang, region: 'south' | 'north'): string {
  if (lang === 'vi' && region === 'north' && word.north) return word.north
  return word.citation[lang]
}

/** `{lang}/{id}__region__base.m4a`. The voice folder is added later by `voiceFile`. */
export function wordAudioFile(word: Word, lang: Lang, region: 'south' | 'north'): string {
  const area = lang === 'vi' && word.north ? region : 'any'
  return `${lang}/${word.id}__${area}__base.m4a`
}

export type CatalogQueries = Catalog & {
  situation(id: string): Catalog['situations'][number] | undefined
  conceptsForSituation(id: string): Catalog['concepts']
  concept(id: string): Catalog['concepts'][number] | undefined
  word(id: string): Word | undefined
  wordIds(): string[]
  spokenCitation(word: Word, lang: Lang, region: 'south' | 'north'): string
  wordAudioFile(word: Word, lang: Lang, region: 'south' | 'north'): string
  wordSound(word: Word, target: Lang, app: Lang, region: 'south' | 'north'): { ipa: string; read: string }
  keywordsOf(conceptId: string): Word[]
  splitWords(text: string): string[]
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
      return applySound(entry, word, target, app, region)
    },
    keywordsOf(conceptId) {
      return data.words.filter((word) => word.sentences.includes(conceptId))
    },
    splitWords(text) {
      return splitLine(text)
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
