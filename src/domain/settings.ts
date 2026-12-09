import type { Lang } from './languages'
import type { SpeedChoice, SpeedStep } from './speed'
import { defaultVoice, voicesFor } from './voices'

export type VoiceMap = Partial<Record<Lang, string>>

/** Set on the first screen. `manual` wins over the browser from then on. */
export type UiLangSource = 'detected' | 'manual'

/**
 * Learning-language prefs for one profile.
 * Stored only in IndexedDB. The export keeps the active language on the top-level fields.
 */
export type TargetPrefs = {
  speed: SpeedChoice
  learnTempo?: SpeedStep
  wordSpeed?: SpeedStep
  voice?: string
  region?: 'south' | 'north'
}

export type Settings = {
  appLang: Lang | null
  targetLang: Lang | null
  viRegion: 'south' | 'north'
  /**
   * Optional voice id per language.
   * Missing means the voice shipped before 0.4.0.
   * A new user stores the male id. A later paid voice is just another id.
   */
  voices?: VoiceMap
  /** Local only. Not exported, so format 3 stays strict. */
  voiceHintSeen?: boolean
  /** Local only. Missing means the word mark is on. `false` turns it off. */
  highlightWords?: boolean
  addressVi: string
  addressPt: string
  addressDe: string
  ptSpeaker: 'obrigado' | 'obrigada'
  viContact: 'phone' | 'zalo'
  retention: number
  personalNote: string
  /** `auto` follows the card on the phrase page. A number is kept until automatic is chosen again. */
  speed: SpeedChoice
  /**
   * Tempo for a new sentence while practising. Local only, not exported.
   * Missing means slow. Only 0.7, 0.85 and 1 are kept.
   */
  learnTempo?: SpeedStep
  /**
   * Skip the word block and do not grade those cards. Local only, not exported.
   * Missing means the words are shown.
   */
  skipWords?: boolean
  /**
   * Other learning languages besides `targetLang`.
   * Today still practises one. The daily cap counts every direction of this person.
   */
  moreTargets?: Lang[]
  /**
   * Tempo of single words for this person. Missing means 100 %.
   * Sentences keep `speed`. There is no automatic step for words.
   * Optional in the export. Only 0.7, 0.85 or 1 are kept.
   */
  wordSpeed?: SpeedStep
  /**
   * Local only. Not exported.
   * `true` is written only when this person leaves the learning-language screen.
   * The app-language screen before that stores `appLang` and leaves this flag unset.
   * `false` means the learning-language screen is still open. Missing, with both languages, is an older person and counts as done.
   */
  onboarded?: boolean
  /**
   * Local only. Not exported.
   * Missing on an older row means `manual` once `appLang` is set, so a stored choice stays.
   * A new profile starts as `detected` until the person picks a different language.
   */
  appLangSource?: UiLangSource
  /**
   * Local only. Not exported.
   * Speed, tempo and voice for each learning language of this profile.
   * The active language is also copied onto the top-level fields the pages already read.
   */
  perTarget?: Partial<Record<Lang, TargetPrefs>>
}

export const defaultSettings: Settings = {
  appLang: null,
  targetLang: null,
  viRegion: 'south',
  addressVi: 'anh',
  addressPt: 'voce',
  addressDe: 'sie',
  ptSpeaker: 'obrigado',
  viContact: 'phone',
  retention: 0.9,
  personalNote: '',
  speed: 'auto',
}

/** `true` only after Continue on the learning-language screen. An older row with both languages and no flag is already done. */
export function isOnboarded(settings: Settings): boolean {
  if (settings.onboarded === true) return true
  if (settings.onboarded === false) return false
  return settings.appLang != null && settings.targetLang != null
}

/**
 * Fills a missing voice for the app language and the learning language.
 * An id this build does not ship is replaced. The stored row shape does not change.
 * `withDefaultVoices` in `audio/voices.ts` is this function.
 */
export function completeSettings(settings: Settings): Settings {
  const voices = { ...settings.voices }
  for (const lang of [settings.appLang, settings.targetLang]) {
    if (!lang) continue
    if (voices[lang] && voicesFor(lang).some((voice) => voice.id === voices[lang])) continue
    voices[lang] = defaultVoice(lang).id
  }
  return { ...settings, voices, voiceHintSeen: true }
}
