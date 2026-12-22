import { matchAppLang, type Lang } from '../domain/languages'
import type { UiLangSource } from '../domain/settings'

/** Browsers send a handful of tags. A longer list is ignored past this point. */
const MAX_LIST = 32

/** RFC 5646 recommends tags stay at or under 35 characters. Longer values are junk. */
const MAX_TAG = 35

const TAG = /^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{1,8})*$/

type Classified = Lang | 'junk' | 'unsupported'

/**
 * Preselects the app language from a language list and one fallback tag.
 * The list wins when it contains a supported tag. The fallback is used only
 * when the list is missing, empty, or nothing but junk. A real but unsupported
 * tag (for example `fr-FR`) ends as `en` and does not consult the fallback.
 * The raw tag is never returned.
 */
export function resolveInitialUiLang(languages: unknown, fallback?: unknown): Lang {
  const list = asList(languages)
  if (list && list.length > 0) {
    let sawTag = false
    for (const entry of list) {
      const classified = classify(entry)
      if (classified === 'junk') continue
      if (classified === 'unsupported') {
        sawTag = true
        continue
      }
      return classified
    }
    if (sawTag) return 'en'
  }
  const fromFallback = classify(fallback)
  if (fromFallback === 'junk' || fromFallback === 'unsupported') return 'en'
  return fromFallback
}

/** Manual choice wins. Detected profiles follow the browser again on the next start. */
export function effectiveUiLang(
  stored: Lang | null,
  source: UiLangSource | undefined,
  languages: unknown,
  fallback?: unknown,
): Lang {
  if (source === 'manual' && stored) return stored
  if (source === 'detected' || !stored) return resolveInitialUiLang(languages, fallback)
  return stored
}

/** Reads `languages`, then `language`. A missing object or a throwing getter is a missing list. */
export function readNavigatorUiLang(nav: unknown): Lang {
  if (nav == null || (typeof nav !== 'object' && typeof nav !== 'function')) return resolveInitialUiLang(undefined, undefined)
  let languages: unknown
  let language: unknown
  try {
    languages = (nav as { languages?: unknown }).languages
  } catch {
    languages = undefined
  }
  try {
    language = (nav as { language?: unknown }).language
  } catch {
    language = undefined
  }
  return resolveInitialUiLang(languages, language)
}

function asList(value: unknown): unknown[] | null {
  if (Array.isArray(value)) return value.slice(0, MAX_LIST)
  if (value == null || typeof value !== 'object') return null
  let length: unknown
  try {
    length = (value as { length?: unknown }).length
  } catch {
    return null
  }
  if (typeof length !== 'number' || !Number.isInteger(length) || length < 0) return null
  const count = Math.min(length, MAX_LIST)
  const list: unknown[] = []
  for (let index = 0; index < count; index += 1) {
    try {
      list.push((value as Record<number, unknown>)[index])
    } catch {
      list.push(undefined)
    }
  }
  return list
}

function classify(value: unknown): Classified {
  if (typeof value !== 'string') return 'junk'
  const trimmed = value.trim()
  if (trimmed.length < 2 || trimmed.length > MAX_TAG) return 'junk'
  if (!TAG.test(trimmed)) return 'junk'
  return matchAppLang(trimmed) ?? 'unsupported'
}
