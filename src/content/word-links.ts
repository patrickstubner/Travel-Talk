import { addressForms } from '../../content/address'
import { linkWords, type WordLink } from '../../content/gloss'
import type { Lang } from '../../content/phrase'
import { optionValue, regionFor } from '../domain/lang-options'
import { contentLang } from '../domain/languages'
import type { Settings } from '../storage/types'

export function addressInsert(lang: Lang, settings: Settings): string {
  const code = contentLang(lang)
  const chosen = optionValue(settings.langOptions, code, 'address')
  const forms = addressForms(code)
  return forms.find((form) => form.id === chosen)?.insert ?? forms[0]?.insert ?? ''
}

export function linksFor(
  conceptId: string,
  targetLang: Lang,
  sourceLang: Lang,
  targetSpeech: string,
  sourceSpeech: string,
  settings: Settings,
): WordLink[] {
  const target = contentLang(targetLang)
  const source = contentLang(sourceLang)
  return linkWords(
    conceptId,
    target,
    regionFor(settings.langOptions, target),
    targetSpeech,
    addressInsert(target, settings),
    source,
    regionFor(settings.langOptions, source),
    sourceSpeech,
    addressInsert(source, settings),
  )
}
