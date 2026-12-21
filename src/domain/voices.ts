import { languageDef, type Lang } from './languages'
import { ptBR } from './languages/pt-BR'
import { vi } from './languages/vi'
import { de } from './languages/de'
import { en } from './languages/en'

/**
 * A bundled voice, or a later paid voice that is not in the repo yet.
 * `bundled: false` stays out of the picker. Adding Azure is another entry, not a new field.
 * XTTS clips are pre-rendered. The app does not load that model.
 */
export type VoiceProvider = 'piper' | 'xtts' | 'azure'

export type CatalogVoice = {
  id: string
  lang: Lang
  gender: 'male' | 'female'
  provider: VoiceProvider
  bundled: boolean
  /** Files from before 0.4.0, with no voice folder. */
  legacy: boolean
  /** New users start on this voice. */
  defaultNew: boolean
  order: number
}

/**
 * Trial speaker. She stays until the project owner turns this off.
 * To remove her: set this to false, delete public/audio/pt-BR/claribel-dervla,
 * and delete the Claribel lines in src/i18n/dictionary.ts.
 * The generator entry is the last item of SPEAKERS in tools/generate_xtts.py.
 */
export const SHIP_CLARIBEL = true

const CLARIBEL: CatalogVoice = {
  id: 'claribel-dervla',
  lang: ptBR.code,
  gender: 'female',
  provider: 'xtts',
  bundled: true,
  legacy: false,
  defaultNew: false,
  order: 6,
}

export const VOICES: readonly CatalogVoice[] = [
  { id: 'thorsten-high', lang: de.code, gender: 'male', provider: 'piper', bundled: true, legacy: false, defaultNew: true, order: 1 },
  { id: 'thorsten', lang: de.code, gender: 'male', provider: 'piper', bundled: true, legacy: true, defaultNew: false, order: 2 },
  // MLS speaker 4576, Piper id 153. Optional. CC BY 4.0, trained from scratch. Not the default.
  { id: 'mls-4576', lang: de.code, gender: 'female', provider: 'piper', bundled: true, legacy: false, defaultNew: false, order: 3 },
  { id: 'joe', lang: en.code, gender: 'male', provider: 'piper', bundled: true, legacy: false, defaultNew: true, order: 1 },
  { id: 'ljspeech', lang: en.code, gender: 'female', provider: 'piper', bundled: true, legacy: true, defaultNew: false, order: 2 },
  { id: 'cadu', lang: ptBR.code, gender: 'male', provider: 'piper', bundled: true, legacy: false, defaultNew: true, order: 1 },
  // The Piper model card does not state a gender. The dataset description calls the speaker male:
  // https://mozilladatacollective.com/datasets/cmiupazq801ftnv079bo1zu4h
  { id: 'faber', lang: ptBR.code, gender: 'male', provider: 'piper', bundled: true, legacy: true, defaultNew: false, order: 2 },
  { id: 'daisy-studious', lang: ptBR.code, gender: 'female', provider: 'xtts', bundled: true, legacy: false, defaultNew: false, order: 3 },
  { id: 'gracie-wise', lang: ptBR.code, gender: 'female', provider: 'xtts', bundled: true, legacy: false, defaultNew: false, order: 4 },
  { id: 'tammie-ema', lang: ptBR.code, gender: 'female', provider: 'xtts', bundled: true, legacy: false, defaultNew: false, order: 5 },
  ...(SHIP_CLARIBEL ? [CLARIBEL] : []),
  { id: 'vivos-22', lang: vi.code, gender: 'male', provider: 'piper', bundled: true, legacy: false, defaultNew: true, order: 1 },
  { id: 'vivos-32', lang: vi.code, gender: 'male', provider: 'piper', bundled: true, legacy: false, defaultNew: false, order: 2 },
  { id: 'vais1000', lang: vi.code, gender: 'female', provider: 'piper', bundled: true, legacy: true, defaultNew: false, order: 3 },
]

/**
 * Preview clip for a Piper voice: one greeting and a short introduction, at the
 * normal rate. Not a lesson clip, so there is no slow copy.
 * XTTS stays on the lesson clip. That model is CPML, non-commercial only,
 * so this version does not add a new sample for those speakers.
 */
export const VOICE_SAMPLE = 'voice.sample__any__base.m4a'

export function voicesFor(lang: Lang): CatalogVoice[] {
  return VOICES.filter((voice) => voice.lang === lang && voice.bundled).sort((a, b) => a.order - b.order)
}

/**
 * Male Piper voices used only to judge a pt-BR melody. The selected voice
 * is left out because the page already compares against it, and it is
 * still the one that plays. XTTS stays out: those clips are not male
 * references. No other language has this set.
 */
export function melodyReferenceVoices(lang: Lang, selectedId: string): CatalogVoice[] {
  if (!languageDef(lang).melodyReferences) return []
  return voicesFor(lang).filter((voice) => voice.provider === 'piper' && voice.gender === 'male' && voice.id !== selectedId)
}

/** A stored id is kept only when this build ships that voice. */
export function isBundledVoiceId(lang: Lang, id: string): boolean {
  return VOICES.some((voice) => voice.bundled && voice.lang === lang && voice.id === id)
}

export function legacyVoice(lang: Lang): CatalogVoice {
  const voice = voicesFor(lang).find((item) => item.legacy)
  if (!voice) throw new Error('VOICE_LEGACY')
  return voice
}

export function defaultVoice(lang: Lang): CatalogVoice {
  const voice = voicesFor(lang).find((item) => item.defaultNew)
  if (!voice) throw new Error('VOICE_DEFAULT')
  return voice
}
