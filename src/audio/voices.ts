import { voiceFile } from '../content/resolve'
import type { Lang } from '../domain/languages'
import { completeSettings, type Settings } from '../domain/settings'
import { VOICE_SAMPLE, defaultVoice, legacyVoice, voicesFor, type CatalogVoice } from '../domain/voices'

export {
  SHIP_CLARIBEL,
  VOICE_SAMPLE,
  VOICES,
  defaultVoice,
  isBundledVoiceId,
  legacyVoice,
  melodyReferenceVoices,
  voicesFor,
  type CatalogVoice,
  type VoiceProvider,
} from '../domain/voices'

/** Same function as {@link completeSettings}. Kept under the old name for one release. */
export function withDefaultVoices(settings: Settings): Settings {
  return completeSettings(settings)
}

const PREVIEW: Record<Lang, string> = {
  de: 'de/emergency.help__any__base.m4a',
  en: 'en/emergency.help__any__base.m4a',
  'pt-BR': 'pt-BR/emergency.help__any__base.m4a',
  vi: 'vi/emergency.help__any__base.m4a',
}

/** Voice ids other people still learn with. The active person's own choice is not included. */
export function voicesKeptByOthers(
  people: readonly { id: string; settings: Settings }[],
  activeId: string | undefined,
  lang: Lang,
): string[] {
  const ids = new Set<string>()
  for (const person of people) {
    if (person.id === activeId) continue
    if (person.settings.appLang !== lang && person.settings.targetLang !== lang && !(person.settings.moreTargets ?? []).includes(lang)) continue
    ids.add(selectedVoice(person.settings, lang).id)
  }
  return [...ids]
}

/** A stored id wins when this build can play it. Otherwise the pre-0.4.0 voice stays. */
export function selectedVoice(settings: Settings, lang: Lang): CatalogVoice {
  const id = settings.voices?.[lang]
  return voicesFor(lang).find((voice) => voice.id === id) ?? legacyVoice(lang)
}

export function spokenFile(settings: Settings, lang: Lang, file: string): string {
  const voice = selectedVoice(settings, lang)
  return voiceFile(file, voice.id, voice.legacy)
}

/**
 * Word clips ship with the default voice of each language, and with vivos-32.
 * thorsten, ljspeech, faber and vais1000 have the sentences only, so a word uses the default voice.
 */
export function spokenWordFile(settings: Settings, lang: Lang, file: string): string {
  const selected = selectedVoice(settings, lang)
  const voice = selected.legacy ? defaultVoice(lang) : selected
  return voiceFile(file, voice.id, false)
}

export function previewFile(lang: Lang, voice: CatalogVoice): string {
  if (voice.provider === 'xtts') return voiceFile(PREVIEW[lang], voice.id, voice.legacy)
  return voiceFile(`${lang}/${VOICE_SAMPLE}`, voice.id, voice.legacy)
}

export function filesForVoice(listed: Iterable<string>, lang: Lang, voice: CatalogVoice): string[] {
  const prefix = voice.legacy ? `${lang}/` : `${lang}/${voice.id}/`
  const files: string[] = []
  for (const file of listed) {
    if (!file.startsWith(prefix)) continue
    if (file.slice(prefix.length).includes('/')) continue
    files.push(file)
  }
  return files
}
