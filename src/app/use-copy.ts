import { createContext, useContext } from 'react'
import type { Lang } from '../../content/phrase'
import { dictionaries } from '../i18n/dictionary'
import { defaultSettings } from '../storage/types'
import { interfaceLang } from './labels'
import { useApp } from './state'

/**
 * Set while the app-language screen is open, so the shell speaks the selected language.
 * Null keeps the stored app language, or German when nothing is stored yet.
 */
export const UiLangOverride = createContext<Lang | null>(null)

export function useInterfaceLang(): Lang {
  const { snapshot } = useApp()
  const override = useContext(UiLangOverride)
  const settings = snapshot?.settings ?? defaultSettings
  return override ?? interfaceLang(settings)
}

export function useCopy() {
  return dictionaries[useInterfaceLang()]
}

export function useSettings() {
  const { snapshot } = useApp()
  return snapshot?.settings ?? defaultSettings
}
