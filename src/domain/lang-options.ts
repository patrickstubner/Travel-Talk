import { LANGUAGES, isLang, languageDef, type Lang } from './languages'
import { de } from './languages/de'
import { ptBR } from './languages/pt-BR'
import { vi } from './languages/vi'
import type { LanguageOptionDef } from './languages/type'
import { DEVICE_VOICE_OPTION, isDeviceVoiceValue } from './device-voice-id'

export type LangOptions = Partial<Record<Lang, Record<string, string>>>

const OPTION_ID = /^[a-z][a-z0-9-]{0,31}$/
const CHOICE_ID = /^[a-z0-9-]{1,40}$/

/** Default choice for one option: the marked default, otherwise the first choice. */
export function defaultChoice(option: LanguageOptionDef): string {
  return option.choices.find((choice) => choice.default)?.id ?? option.choices[0]?.id ?? ''
}

/** Defaults for every registered language that declares options. */
export function defaultLangOptions(): LangOptions {
  const options: LangOptions = {}
  for (const language of LANGUAGES) {
    if (!languageDef(language.code).options || languageDef(language.code).options!.length === 0) continue
    const row: Record<string, string> = {}
    for (const option of languageDef(language.code).options ?? []) {
      const value = defaultChoice(option)
      if (value) row[option.id] = value
    }
    options[language.code] = row
  }
  return options
}

/** Stored German device voice for listening, or '' for the bundled voice. */
export function deviceListenVoice(options: LangOptions | undefined): string {
  const stored = options?.de?.[DEVICE_VOICE_OPTION]
  return isDeviceVoiceValue(stored) ? stored : ''
}

export function withDeviceListenVoice(options: LangOptions | undefined, voiceId: string): LangOptions {
  const base: LangOptions = { ...defaultLangOptions(), ...options }
  const de = { ...base.de }
  if (isDeviceVoiceValue(voiceId)) de[DEVICE_VOICE_OPTION] = voiceId
  else delete de[DEVICE_VOICE_OPTION]
  return { ...base, de }
}

export function optionValue(options: LangOptions | undefined, lang: Lang, optionId: string): string {
  const stored = options?.[lang]?.[optionId]
  const def = languageDef(lang).options?.find((option) => option.id === optionId)
  if (!def) return ''
  if (stored && def.choices.some((choice) => choice.id === stored)) return stored
  return defaultChoice(def)
}

export function withOption(options: LangOptions | undefined, lang: Lang, optionId: string, choiceId: string): LangOptions {
  const def = languageDef(lang).options?.find((option) => option.id === optionId)
  if (!def || !def.choices.some((choice) => choice.id === choiceId)) return options ?? defaultLangOptions()
  return {
    ...defaultLangOptions(),
    ...options,
    [lang]: { ...defaultLangOptions()[lang], ...options?.[lang], [optionId]: choiceId },
  }
}

/**
 * Keeps only declared option ids and choice ids.
 * Unknown languages, free text, and prototype keys are dropped.
 */
export function cleanLangOptions(value: unknown): LangOptions {
  const cleaned: LangOptions = { ...defaultLangOptions() }
  if (value == null || typeof value !== 'object' || Array.isArray(value)) return cleaned
  for (const [lang, row] of Object.entries(value)) {
    if (!isLang(lang) || row == null || typeof row !== 'object' || Array.isArray(row)) continue
    const def = languageDef(lang)
    if (!def.options) continue
    const next: Record<string, string> = { ...cleaned[lang] }
    for (const [optionId, choiceId] of Object.entries(row as Record<string, unknown>)) {
      // German listening voice: a device voice URI, kept only when it looks like an identifier.
      if (lang === 'de' && optionId === DEVICE_VOICE_OPTION) {
        if (isDeviceVoiceValue(choiceId)) next[optionId] = choiceId
        continue
      }
      if (!OPTION_ID.test(optionId) || typeof choiceId !== 'string' || !CHOICE_ID.test(choiceId)) continue
      const option = def.options.find((item) => item.id === optionId)
      if (!option || !option.choices.some((choice) => choice.id === choiceId)) continue
      next[optionId] = choiceId
    }
    cleaned[lang] = next
  }
  return cleaned
}

type LegacyFields = {
  addressVi?: unknown
  addressPt?: unknown
  addressDe?: unknown
  ptSpeaker?: unknown
  viContact?: unknown
  viRegion?: unknown
  langOptions?: unknown
}

/** Old per-language fields become `langOptions`. Declared values win over defaults. */
export function migrateLangOptions(raw: LegacyFields): LangOptions {
  const fromNew = raw.langOptions != null ? cleanLangOptions(raw.langOptions) : defaultLangOptions()
  const next: LangOptions = { ...fromNew }
  const viRow = { ...next[vi.code] }
  const ptRow = { ...next[ptBR.code] }
  const deRow = { ...next[de.code] }
  if (typeof raw.addressVi === 'string') viRow.address = raw.addressVi
  if (typeof raw.viContact === 'string') viRow.contact = raw.viContact
  if (typeof raw.viRegion === 'string') viRow.region = raw.viRegion
  if (typeof raw.addressPt === 'string') ptRow.address = raw.addressPt
  if (typeof raw.ptSpeaker === 'string') ptRow.speaker = raw.ptSpeaker
  if (typeof raw.addressDe === 'string') deRow.address = raw.addressDe
  if (raw.langOptions == null) {
    next[vi.code] = viRow
    next[ptBR.code] = ptRow
    next[de.code] = deRow
  }
  return cleanLangOptions(next)
}

/**
 * Region for one language. A language without regions uses the region-bearing
 * language of the profile (target first, then app), matching the top bar.
 */
export function regionFromSettings(settings: { langOptions?: LangOptions; targetLang: Lang | null; appLang: Lang | null }, lang?: Lang | null): string {
  if (lang && languageDef(lang).regions) return regionFor(settings.langOptions, lang)
  const bearing = [settings.targetLang, settings.appLang].find((code) => code && languageDef(code).regions)
  if (bearing) return regionFor(settings.langOptions, bearing)
  const code = lang ?? settings.targetLang ?? settings.appLang
  if (!code) return 'south'
  return regionFor(settings.langOptions, code)
}

export function regionFor(options: LangOptions | undefined, lang: Lang): string {
  const def = languageDef(lang)
  const stored = optionValue(options, lang, 'region')
  if (def.regions?.some((region) => region.id === stored)) return stored
  return def.regions?.find((region) => region.default)?.id ?? def.regions?.[0]?.id ?? 'south'
}

export function languagesWithOptions(langs: readonly (Lang | null | undefined)[]): Lang[] {
  const seen = new Set<Lang>()
  const list: Lang[] = []
  for (const lang of langs) {
    if (!lang || seen.has(lang)) continue
    if ((languageDef(lang).options?.length ?? 0) === 0) continue
    seen.add(lang)
    list.push(lang)
  }
  return list
}
