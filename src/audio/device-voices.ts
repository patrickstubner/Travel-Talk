/**
 * Device voices for listening to German lesson sentences (opt-in, settings).
 * Only voices installed on the device (localService) are offered. Scoring never
 * uses these voices: the repeat check keeps comparing with the bundled reference audio.
 */

import { isDeviceVoiceValue } from '../domain/device-voice-id'

export type DeviceVoice = {
  /** voiceURI of the browser voice. */
  id: string
  name: string
  lang: string
  /** 0 = de-CH, 1 = de-AT, 2 = other German. */
  rank: number
}

function synth(): SpeechSynthesis | null {
  const value = (globalThis as { speechSynthesis?: SpeechSynthesis }).speechSynthesis
  return value && typeof value.getVoices === 'function' ? value : null
}

function normalLang(lang: string): string {
  return lang.replace(/_/g, '-').toLowerCase()
}

/** Local German voices, Swiss first, then Austrian, then other German. */
export function localGermanVoices(voices: readonly SpeechSynthesisVoice[]): DeviceVoice[] {
  const out: DeviceVoice[] = []
  for (const voice of voices) {
    if (!voice.localService) continue
    const lang = normalLang(voice.lang ?? '')
    if (lang !== 'de' && !lang.startsWith('de-')) continue
    if (!isDeviceVoiceValue(voice.voiceURI)) continue
    const rank = lang === 'de-ch' ? 0 : lang === 'de-at' ? 1 : 2
    out.push({ id: voice.voiceURI, name: voice.name || voice.voiceURI, lang: voice.lang, rank })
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
    return api.getVoices().find((voice) => voice.voiceURI === id && voice.localService) ?? null
  } catch {
    return null
  }
}

export function stopDeviceVoice(): void {
  synth()?.cancel()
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
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.voice = voice
    utterance.lang = voice.lang
    utterance.rate = Math.min(1, Math.max(0.5, rate))
    let settled = false
    const finish = (result: 'spoken' | 'stopped') => {
      if (settled) return
      settled = true
      onEnd?.()
      resolve(result)
    }
    utterance.onend = () => finish('spoken')
    utterance.onerror = () => finish('stopped')
    api.cancel()
    api.speak(utterance)
  })
}

export const DEVICE_PREVIEW_SENTENCE = 'Hallo, ich heisse Anna. Ich komme aus der Schweiz.'
