import { createContext, useContext } from 'react'
import type { Lang } from '../../content/phrase'
import { dictionaries } from '../i18n/dictionary'
import { readNavigatorUiLang } from './initial-ui-lang'
import { interfaceLang } from './labels'
import { useSettings } from './providers'

/**
 * Set while the app-language screen is open, so the shell speaks the selected language.
 * Null keeps the stored app language, or German when nothing is stored yet.
 */
export const UiLangOverride = createContext<Lang | null>(null)

export function useInterfaceLang(): Lang {
  const settings = useSettings()
  const override = useContext(UiLangOverride)
  if (override) return override
  if (settings.appLang && settings.appLangSource === 'detected') {
    return readNavigatorUiLang(typeof navigator === 'undefined' ? undefined : navigator)
  }
  return interfaceLang(settings)
}

export function useCopy() {
  return dictionaries[useInterfaceLang()]
}

export { useSettings }
