import { addressForms } from '../../content/address'
import { linkWords, type WordLink } from '../../content/gloss'
import type { Lang } from '../../content/phrase'
import { optionValue, regionFor } from '../domain/lang-options'
import type { Settings } from '../storage/types'

export function addressInsert(lang: Lang, settings: Settings): string {
  const chosen = optionValue(settings.langOptions, lang, 'address')
  return addressForms(lang).find((form) => form.id === chosen)?.insert ?? addressForms(lang)[0]?.insert ?? ''
}

export function linksFor(
  conceptId: string,
  targetLang: Lang,
  sourceLang: Lang,
  targetSpeech: string,
  sourceSpeech: string,
  settings: Settings,
): WordLink[] {
  return linkWords(
    conceptId,
    targetLang,
    regionFor(settings.langOptions, targetLang),
    targetSpeech,
    addressInsert(targetLang, settings),
    sourceLang,
    regionFor(settings.langOptions, sourceLang),
    sourceSpeech,
    addressInsert(sourceLang, settings),
  )
}
