import { dirOf, type Lang } from '../domain/languages'
import { useInterfaceLang } from '../app/use-copy'

/** Reading direction of the active UI language. */
export function useDirection(): 'ltr' | 'rtl' {
  return dirOf(useInterfaceLang())
}

export function directionOf(lang: Lang): 'ltr' | 'rtl' {
  return dirOf(lang)
}
