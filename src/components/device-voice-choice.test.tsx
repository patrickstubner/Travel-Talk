// @rstest-environment happy-dom
// @rstest-environment-options {"url":"about:blank"}
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, rs } from '@rstest/core'
import { useState } from 'react'
import { de } from '../i18n/dictionary'
import { deviceVoiceId } from '../domain/device-voice-id'
import { defaultSettings, type Settings } from '../storage/types'
import { DeviceVoiceChoice } from './DeviceVoiceChoice'

const swiss = { voiceURI: 'swiss', lang: 'de-CH', localService: true, name: 'Lana', default: false } as SpeechSynthesisVoice
const remote = { voiceURI: 'remote', lang: 'de-AT', localService: false, name: 'Remote', default: false } as SpeechSynthesisVoice
const originalSynth = Object.getOwnPropertyDescriptor(globalThis, 'speechSynthesis')
const originalUtterance = Object.getOwnPropertyDescriptor(globalThis, 'SpeechSynthesisUtterance')

afterEach(() => {
  cleanup()
  if (originalSynth) Object.defineProperty(globalThis, 'speechSynthesis', originalSynth)
  else Reflect.deleteProperty(globalThis, 'speechSynthesis')
  if (originalUtterance) Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', originalUtterance)
  else Reflect.deleteProperty(globalThis, 'SpeechSynthesisUtterance')
})

function install(initial: SpeechSynthesisVoice[]) {
  let voices = initial
  const events = new EventTarget()
  const speak = rs.fn()
  class Utterance {
    constructor(public text: string) {}
  }
  Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', { value: Utterance, configurable: true, writable: true })
  Object.defineProperty(globalThis, 'speechSynthesis', {
    configurable: true,
    writable: true,
    value: {
      getVoices: () => voices,
      speak,
      cancel: () => undefined,
      addEventListener: events.addEventListener.bind(events),
      removeEventListener: events.removeEventListener.bind(events),
    },
  })
  return {
    speak,
    load(next: SpeechSynthesisVoice[]) {
      voices = next
      events.dispatchEvent(new Event('voiceschanged'))
    },
  }
}

function Harness({ initial, changed }: { initial: Settings; changed?: (settings: Settings) => void }) {
  const [settings, setSettings] = useState(initial)
  return (
    <DeviceVoiceChoice
      settings={settings}
      copy={de}
      onChange={(patch) => {
        const next = { ...settings, ...patch }
        setSettings(next)
        changed?.(next)
      }}
    />
  )
}

const learningGerman: Settings = { ...defaultSettings, appLang: 'en', targetLang: 'de' }

describe('DeviceVoiceChoice', () => {
  it('is hidden without a local German voice and appears when the browser loads voices', () => {
    const fake = install([remote])
    render(<Harness initial={learningGerman} />)
    expect(screen.queryByTestId('device-voice')).toBeNull()
    act(() => fake.load([remote, swiss]))
    expect(screen.getByTestId('device-voice')).toBeTruthy()
    const options = Array.from(screen.getByRole('combobox').querySelectorAll('option')).map((option) => option.textContent)
    expect(options).toEqual([de.deviceVoiceBundled, 'Lana (de-CH)'])
  })

  it('is hidden when German is not a learning language', () => {
    install([swiss])
    render(<Harness initial={{ ...defaultSettings, appLang: 'de', targetLang: 'en' }} />)
    expect(screen.queryByTestId('device-voice')).toBeNull()
  })

  it('stores the choice, explains that scoring uses the bundled audio, and previews the sample', () => {
    const fake = install([swiss])
    const changed = rs.fn()
    render(<Harness initial={learningGerman} changed={changed} />)
    const id = deviceVoiceId(swiss.voiceURI, swiss.lang, swiss.name)
    expect(screen.getByText(/mitgelieferten Referenzaufnahme/)).toBeTruthy()
    fireEvent.change(screen.getByRole('combobox'), { target: { value: id } })
    expect((changed.mock.calls[0]?.[0] as Settings).langOptions.de?.['listen-voice']).toBe(id)
    fireEvent.click(screen.getByRole('button', { name: de.deviceVoicePreview }))
    expect(fake.speak).toHaveBeenCalledTimes(1)
    expect((fake.speak.mock.calls[0]?.[0] as { text: string }).text).toBe('Hallo, ich heisse Anna. Ich komme aus der Schweiz.')
  })
})
