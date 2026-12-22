import { contentLang, type Lang } from '../domain/languages'

/** Catalog text for a UI language. A pseudo-language reads the language it was copied from. */
export function uiText(record: Record<string, string>, lang: Lang): string {
  const key = contentLang(lang)
  return record[key] ?? record.en ?? ''
}
