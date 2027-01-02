/**
 * Device voices for listening to German lesson sentences (opt-in, settings).
 * Only voices installed on the device (localService) are offered. Scoring never
 * uses these voices: the repeat check keeps comparing with the bundled reference audio.
 */

import { deviceVoiceId } from '../domain/device-voice-id'

export type DeviceVoice = {
  /** Stable stored identifier derived from the browser voice. */
  id: string
  name: string
  lang: string
  /** 0 = de-CH, 1 = de-AT, 2 = other German. */
  rank: number
}

let active: SpeechSynthesisUtterance | null = null

function synth(): SpeechSynthesis | null {
  const value = (globalThis as { speechSynthesis?: SpeechSynthesis }).speechSynthesis
  return value && typeof value.getVoices === 'function' ? value : null
}

function normalLang(lang: string): string {
  return lang.replace(/_/g, '-').toLowerCase()
}

function germanLocal(voice: SpeechSynthesisVoice): boolean {
  if (voice.localService !== true) return false
  const lang = normalLang(voice.lang ?? '')
  return lang === 'de' || lang.startsWith('de-')
}

function idOf(voice: SpeechSynthesisVoice): string {
  return deviceVoiceId(voice.voiceURI ?? '', voice.lang ?? '', voice.name ?? '')
}

/** Local German voices, Swiss first, then Austrian, then other German. */
export function localGermanVoices(voices: readonly SpeechSynthesisVoice[]): DeviceVoice[] {
  const out: DeviceVoice[] = []
  const seen = new Set<string>()
  for (const voice of voices) {
    if (!germanLocal(voice)) continue
    const id = idOf(voice)
    if (seen.has(id)) continue
    seen.add(id)
    const lang = normalLang(voice.lang ?? '')
    const rank = lang === 'de-ch' ? 0 : lang === 'de-at' ? 1 : 2
    out.push({ id, name: voice.name || voice.voiceURI, lang: voice.lang, rank })
  }
  return out.sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name))
}

export function availableGermanVoices(): DeviceVoice[] {
  const api = synth()
  if (!api) return []
  try {
    return localGermanVoices(api.getVoices())
  } catch {
    return []
  }
}

/** Calls back when the browser voice list changes. Returns an unsubscribe function. */
export function subscribeVoices(listener: () => void): () => void {
  const api = synth()
  if (!api || typeof api.addEventListener !== 'function') return () => undefined
  api.addEventListener('voiceschanged', listener)
  return () => api.removeEventListener('voiceschanged', listener)
}

function findVoice(id: string): SpeechSynthesisVoice | null {
  const api = synth()
  if (!api || !id) return null
  try {
    return api.getVoices().find((voice) => germanLocal(voice) && idOf(voice) === id) ?? null
  } catch {
    return null
  }
}

let cancelActive: (() => void) | null = null

/** Stops only a lesson or preview utterance started here, not an explanation read aloud. */
export function stopDeviceVoice(): void {
  if (!active) return
  const cancel = cancelActive
  active = null
  cancelActive = null
  synth()?.cancel()
  cancel?.()
}

/**
 * Speaks a German lesson sentence with a local device voice.
 * Resolves 'missing' when the stored voice is not on this device, so the caller plays the bundled clip.
 */
export function speakWithDeviceVoice(
  text: string,
  voiceId: string,
  rate: number,
  onEnd?: () => void,
): Promise<'spoken' | 'missing' | 'stopped'> {
  const api = synth()
  const voice = findVoice(voiceId)
  if (!api || !voice || typeof SpeechSynthesisUtterance === 'undefined' || !text.trim()) return Promise.resolve('missing')
  return new Promise((resolve) => {
    stopDeviceVoice()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.voice = voice
    utterance.lang = voice.lang
    utterance.rate = Math.min(1, Math.max(0.5, rate))
    let settled = false
    const finish = (result: 'spoken' | 'missing' | 'stopped') => {
      if (settled) return
      settled = true
      if (active === utterance) {
        active = null
        cancelActive = null
      }
      onEnd?.()
      resolve(result)
    }
    utterance.onend = () => finish('spoken')
    utterance.onerror = (event) => {
      const error = (event as SpeechSynthesisErrorEvent | undefined)?.error
      finish(error === 'canceled' || error === 'interrupted' ? 'stopped' : 'missing')
    }
    active = utterance
    cancelActive = () => finish('stopped')
    try {
      api.speak(utterance)
    } catch {
      finish('missing')
    }
  })
}

export const DEVICE_PREVIEW_SENTENCE = 'Hallo, ich heisse Anna. Ich komme aus der Schweiz.'
