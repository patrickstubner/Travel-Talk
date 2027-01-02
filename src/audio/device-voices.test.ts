import { describe, expect, it } from '@rstest/core'
import { localGermanVoices } from './device-voices'
import { cleanLangOptions, deviceListenVoice, withDeviceListenVoice } from '../domain/lang-options'

const voice = (voiceURI: string, lang: string, localService: boolean, name = voiceURI) =>
  ({ voiceURI, lang, localService, name, default: false }) as SpeechSynthesisVoice

describe('localGermanVoices', () => {
  it('keeps only local German voices, Swiss first, then Austrian, then other German', () => {
    const list = localGermanVoices([
      voice('de-de-local', 'de-DE', true),
      voice('de-at-local', 'de-AT', true),
      voice('de-ch-remote', 'de-CH', false),
      voice('de-ch-local', 'de_CH', true),
      voice('en-local', 'en-US', true),
    ])
    expect(list.map((item) => item.id)).toEqual(['de-ch-local', 'de-at-local', 'de-de-local'])
  })

  it('drops a voice id that is not an identifier', () => {
    expect(localGermanVoices([voice('<img src=x>', 'de-CH', true)])).toEqual([])
  })
})

describe('stored German device voice', () => {
  it('stores the choice per profile under langOptions.de and keeps it through cleaning', () => {
    const next = withDeviceListenVoice(undefined, 'com.apple.voice.compact.de-CH.Lana')
    expect(next.de?.['listen-voice']).toBe('com.apple.voice.compact.de-CH.Lana')
    expect(deviceListenVoice(cleanLangOptions(next))).toBe('com.apple.voice.compact.de-CH.Lana')
  })

  it('removes the choice when the bundled voice is chosen', () => {
    const next = withDeviceListenVoice(withDeviceListenVoice(undefined, 'de-ch-local'), '')
    expect(deviceListenVoice(next)).toBe('')
  })

  it('drops unsafe or misplaced values', () => {
    expect(deviceListenVoice(cleanLangOptions({ de: { 'listen-voice': '<script>' } }))).toBe('')
    expect(cleanLangOptions({ en: { 'listen-voice': 'de-ch-local' } }).en?.['listen-voice']).toBeUndefined()
  })
})
