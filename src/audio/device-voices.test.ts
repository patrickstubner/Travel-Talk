import { afterEach, describe, expect, it } from '@rstest/core'
import { DEVICE_PREVIEW_SENTENCE, localGermanVoices, speakWithDeviceVoice, stopDeviceVoice } from './device-voices'
import { cleanLangOptions, deviceListenVoice, withDeviceListenVoice } from '../domain/lang-options'
import { deviceVoiceId } from '../domain/device-voice-id'
import { defaultSettings } from '../storage/types'
import { parseImport, toExport } from '../storage/import'

const voice = (voiceURI: string, lang: string, localService: boolean, name = voiceURI) =>
  ({ voiceURI, lang, localService, name, default: false }) as SpeechSynthesisVoice

const swiss = voice('com.apple.voice.compact.de-CH.Lana', 'de-CH', true, 'Lana')
const austrian = voice('de-at-local', 'de-AT', true)
const german = voice('de-de-local', 'de-DE', true)
const remote = voice('de-ch-remote', 'de-CH', false)

const originalSynth = Object.getOwnPropertyDescriptor(globalThis, 'speechSynthesis')
const originalUtterance = Object.getOwnPropertyDescriptor(globalThis, 'SpeechSynthesisUtterance')

afterEach(() => {
  stopDeviceVoice()
  if (originalSynth) Object.defineProperty(globalThis, 'speechSynthesis', originalSynth)
  else Reflect.deleteProperty(globalThis, 'speechSynthesis')
  if (originalUtterance) Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', originalUtterance)
  else Reflect.deleteProperty(globalThis, 'SpeechSynthesisUtterance')
})

describe('localGermanVoices', () => {
  it('keeps only local German voices, Swiss first, then Austrian, then other German', () => {
    const list = localGermanVoices([german, austrian, remote, voice('com.apple.voice.compact.de-CH.Lana', 'de_CH', true, 'Lana'), voice('en-local', 'en-US', true)])
    expect(list.map((item) => item.name)).toEqual(['Lana', 'de-at-local', 'de-de-local'])
  })

  it('gives every voice a storable identifier, whatever its browser URI', () => {
    const [item] = localGermanVoices([voice('urn:moz-tts/local?<voice>', 'de-CH', true)])
    expect(item?.id).toMatch(/^voice-[0-9a-f]{8}-[0-9a-f]{8}$/)
  })
})

describe('stored German device voice', () => {
  const id = deviceVoiceId(swiss.voiceURI, swiss.lang, swiss.name)

  it('stores the choice under langOptions.de without touching other options and survives export and import', () => {
    const next = withDeviceListenVoice({ de: { address: 'du' }, vi: { address: 'anh' } }, id)
    expect(next.de).toMatchObject({ address: 'du', 'listen-voice': id })
    expect(next.vi).toEqual({ address: 'anh' })
    expect(deviceListenVoice(cleanLangOptions(next))).toBe(id)
    const written = toExport({ settings: { ...defaultSettings, appLang: 'en', targetLang: 'de', langOptions: next }, cards: [] }, new Date())
    const imported = parseImport(written, new Set())
    expect(deviceListenVoice(imported.snapshot.settings.langOptions)).toBe(id)
  })

  it('keeps two profiles independent', () => {
    const first = withDeviceListenVoice(undefined, id)
    const second = withDeviceListenVoice(undefined, '')
    expect(deviceListenVoice(first)).toBe(id)
    expect(deviceListenVoice(second)).toBe('')
  })

  it('removes the choice when the bundled voice is chosen', () => {
    expect(deviceListenVoice(withDeviceListenVoice(withDeviceListenVoice(undefined, id), ''))).toBe('')
  })

  it('drops unsafe or misplaced values', () => {
    expect(deviceListenVoice(cleanLangOptions({ de: { 'listen-voice': '<script>' } }))).toBe('')
    expect(cleanLangOptions({ en: { 'listen-voice': id } }).en?.['listen-voice']).toBeUndefined()
  })
})

describe('speaking with a device voice', () => {
  function install(voices: SpeechSynthesisVoice[]) {
    const spoken: Array<{ text: string; voice: SpeechSynthesisVoice | null; rate: number; onend: (() => void) | null; onerror: (() => void) | null }> = []
    let cancelled = 0
    class Utterance {
      voice: SpeechSynthesisVoice | null = null
      lang = ''
      rate = 1
      onend: (() => void) | null = null
      onerror: (() => void) | null = null
      constructor(public text: string) {}
    }
    Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', { value: Utterance, configurable: true, writable: true })
    Object.defineProperty(globalThis, 'speechSynthesis', {
      configurable: true,
      writable: true,
      value: {
        getVoices: () => voices,
        speak: (utterance: (typeof spoken)[number]) => spoken.push(utterance),
        cancel: () => {
          cancelled += 1
        },
      },
    })
    return { spoken, cancelled: () => cancelled }
  }

  it('speaks with the selected local voice and stops it', async () => {
    const fake = install([swiss, remote])
    const id = deviceVoiceId(swiss.voiceURI, swiss.lang, swiss.name)
    const played = speakWithDeviceVoice(DEVICE_PREVIEW_SENTENCE, id, 0.7)
    expect(fake.spoken).toHaveLength(1)
    expect(fake.spoken[0]?.voice).toBe(swiss)
    expect(fake.spoken[0]?.rate).toBe(0.7)
    expect(fake.spoken[0]?.text).toBe('Hallo, ich heisse Anna. Ich komme aus der Schweiz.')
    stopDeviceVoice()
    await expect(played).resolves.toBe('stopped')
    expect(fake.cancelled()).toBe(1)
    stopDeviceVoice()
    expect(fake.cancelled()).toBe(1)
  })

  it('does not speak with a remote voice or a missing voice', async () => {
    const fake = install([remote])
    await expect(speakWithDeviceVoice('Hallo', deviceVoiceId(remote.voiceURI, remote.lang, remote.name), 1)).resolves.toBe('missing')
    await expect(speakWithDeviceVoice('Hallo', deviceVoiceId(swiss.voiceURI, swiss.lang, swiss.name), 1)).resolves.toBe('missing')
    expect(fake.spoken).toHaveLength(0)
  })
})
