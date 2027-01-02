/** One registered language. Pages do not branch on the code; they read this record. */
export type LanguageDef = {
  /** BCP 47 code, for example `de` or `pt-BR`. */
  code: string
  /** Short token used in direction ids and file stems. No hyphen. */
  short: string
  roles: { app: boolean; target: boolean }
  /**
   * Name of this language in other languages, keyed by language code.
   * The value under this language's own code is the sentence form.
   * `from-dictionary` is reserved for a later split of the UI strings.
   */
  label: Record<string, string> | 'from-dictionary'
  /** Name in the language picker, in this language. */
  endonym: string
  /** Required. There is no default: a missing value fails the typecheck. */
  dir: 'ltr' | 'rtl'
  script: string
  /** `lang` on `<html>` when it differs from `code`, such as `de-CH`. */
  htmlLang?: string
  fontStack?: string
  /** Extra line height for scripts that need it, such as Arabic. */
  lineHeight?: number
  regions?: readonly LanguageRegion[]
  tonal?: boolean
  /** Words bar is shown but does not change the star count. */
  wordsInfoOnly?: boolean
  /** Use the Portuguese content-word rate and grammar pass. */
  portugueseSpeech?: boolean
  /**
   * Fair word-first stars (German, approved by the project owner on 2 Jan 2027):
   * recognised words give at least 3 stars, and melody and rhythm only decide
   * between 3, 4 and 5. Also enables the tolerant German word matching and the
   * rhythm comparison against the normal-speed reference.
   */
  fairWordStars?: boolean
  /** Compare melody against the other male Piper voices of this language. */
  melodyReferences?: boolean
  /** Word split. `segmenter` uses `Intl.Segmenter` when the browser has it. */
  wordSplit?: 'space' | 'segmenter'
  /** Melody bands in semitones. Green is the tighter band. */
  melody: { readonly green: number; readonly yellow: number }
  /** Band-distance limit for the spectral check. */
  spectralDistanceMax: number
  /** Rhythm weight used when scoring stars. */
  rhythmStarWeight?: number
  /** App-text fallback chain. The last entry is `en`. */
  fallback: readonly string[]
  options?: readonly LanguageOptionDef[]
  fillers?: readonly string[]
  status: 'live' | 'beta' | 'hidden'
  /** Pseudo-language for RTL tests. Never chosen by browser detection. */
  pseudo?: boolean
  /** Content language copied when this language is a pseudo-language. */
  pseudoFrom?: string
}

export type LanguageRegion = {
  id: string
  label: Record<string, string>
  default?: boolean
}

export type LanguageOptionDef = {
  id: string
  label: Record<string, string>
  choices: readonly {
    id: string
    label: string
    note?: Record<string, string>
    default?: boolean
  }[]
}

export type MelodyLimits = { readonly green: number; readonly yellow: number }
