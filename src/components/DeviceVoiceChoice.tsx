import { useEffect, useState } from 'react'
import type { Dictionary } from '../i18n/dictionary'
import type { Settings } from '../storage/types'
import { deviceListenVoice, withDeviceListenVoice } from '../domain/lang-options'
import {
  DEVICE_PREVIEW_SENTENCE,
  availableGermanVoices,
  speakWithDeviceVoice,
  stopDeviceVoice,
  subscribeVoices,
  type DeviceVoice,
} from '../audio/device-voices'

/**
 * Optional German listening voice from the device. Shown only when German is a
 * learning language and the device has at least one local German voice.
 * Scoring is not affected: the repeat check keeps the bundled reference audio.
 */
export function DeviceVoiceChoice({
  settings,
  copy,
  onChange,
}: {
  settings: Settings
  copy: Dictionary
  onChange: (patch: Pick<Settings, 'langOptions'>) => void
}) {
  const learnsGerman = settings.targetLang === 'de' || (settings.moreTargets ?? []).includes('de')
  const [voices, setVoices] = useState<DeviceVoice[]>(() => availableGermanVoices())
  useEffect(() => {
    const update = () => setVoices(availableGermanVoices())
    update()
    return subscribeVoices(update)
  }, [])
  useEffect(() => () => stopDeviceVoice(), [])

  if (!learnsGerman || voices.length === 0) return null
  const stored = deviceListenVoice(settings.langOptions)
  const value = voices.some((voice) => voice.id === stored) ? stored : ''

  return (
    <section className="card pad stack" data-testid="device-voice">
      <h2>{copy.deviceVoiceTitle}</h2>
      <p className="hint">{copy.deviceVoiceHint}</p>
      <label>
        {copy.deviceVoiceLabel}
        <select
          value={value}
          onChange={(event) => onChange({ langOptions: withDeviceListenVoice(settings.langOptions, event.target.value) })}
        >
          <option value="">{copy.deviceVoiceBundled}</option>
          {voices.map((voice) => (
            <option key={voice.id} value={voice.id}>
              {voice.name} ({voice.lang})
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        disabled={!value}
        aria-label={copy.deviceVoicePreview}
        onClick={() => {
          if (value) void speakWithDeviceVoice(DEVICE_PREVIEW_SENTENCE, value, 1)
        }}
      >
        {copy.deviceVoicePreview}
      </button>
      <p className="hint">{DEVICE_PREVIEW_SENTENCE}</p>
    </section>
  )
}
