/** Key in Settings.langOptions.de for the optional German device listening voice. */
export const DEVICE_VOICE_OPTION = 'listen-voice'

/** A stored id fits the existing langOptions value pattern, so exports and imports stay valid. */
export function isDeviceVoiceValue(value: unknown): value is string {
  return typeof value === 'string' && /^voice-[0-9a-f]{8}-[0-9a-f]{8}$/.test(value)
}

function fnv(text: string, seed: number): string {
  let hash = seed
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(16).padStart(8, '0')
}

/** Stable identifier of a browser voice. Not a security hash; it only selects a voice on the device. */
export function deviceVoiceId(voiceURI: string, lang: string, name = ''): string {
  const key = JSON.stringify([voiceURI, lang.replace(/_/g, '-').toLowerCase(), name])
  return 'voice-' + fnv(key, 0x811c9dc5) + '-' + fnv(key, 0x9e3779b9)
}
