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
  dir: 'ltr' | 'rtl'
  script: string
  /** `lang` on `<html>` when it differs from `code`, such as `de-CH`. */
  htmlLang?: string
  fontStack?: string
  regions?: readonly LanguageRegion[]
  tonal?: boolean
  /** Melody bands in semitones. Green is the tighter band. */
  melody: { readonly green: number; readonly yellow: number }
  /** Band-distance limit for the spectral check. */
  spectralDistanceMax: number
  /** App-text fallback chain. The last entry is `en`. */
  fallback: readonly string[]
  options?: readonly LanguageOptionDef[]
  fillers?: readonly string[]
  status: 'live' | 'beta' | 'hidden'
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
