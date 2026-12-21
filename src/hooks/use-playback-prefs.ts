import { useCallback } from 'react'
import { selectedVoice } from '../audio/voices'
import { wordTempo } from '../audio/word-tempo'
import { useSaveSettings } from '../app/providers'
import { useSettings } from '../app/use-copy'
import type { Lang } from '../domain/languages'
import type { SpeedChoice, SpeedStep } from '../domain/speed'
import type { CatalogVoice } from '../domain/voices'
import { prefsFromSettings, regionFromSettings } from '../storage/types'

/**
 * What the learner hears a line with.
 * `speed` is the stored choice. A new person stays on `auto` (a new line at 70 %).
 * A fixed 100 % for every new person is G1, not this hook.
 */
export type PlaybackPrefs = {
  appLang: Lang | null
  target: Lang | null
  region: string
  voice: CatalogVoice | null
  speed: SpeedChoice
  wordSpeed: SpeedStep
  highlightWords: boolean
  setSpeed(next: SpeedChoice): void
  /** Tags `resolvePlayback` already uses for this language. */
  tags(lang: string): string[]
}

export function usePlaybackPrefs(): PlaybackPrefs {
  const settings = useSettings()
  const saveSettings = useSaveSettings()
  const target = settings.targetLang
  const setSpeed = useCallback(
    (next: SpeedChoice) => {
      void saveSettings({ ...settings, speed: next })
    },
    [saveSettings, settings],
  )
  return {
    appLang: settings.appLang,
    target,
    region: regionFromSettings(settings, settings.targetLang ?? 'de'),
    voice: target ? selectedVoice(settings, target) : null,
    speed: settings.speed,
    wordSpeed: wordTempo(settings),
    highlightWords: settings.highlightWords !== false,
    setSpeed,
    tags(lang: string) {
      return prefsFromSettings(lang, settings)
    },
  }
}
