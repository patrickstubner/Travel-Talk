/** Key in Settings.langOptions.de for the optional German device listening voice. */
export const DEVICE_VOICE_OPTION = 'listen-voice'

const DEVICE_VOICE_VALUE = /^[A-Za-z0-9][A-Za-z0-9 ._:()+-]{0,159}$/

/** A stored device voice id: an identifier, never markup, a path or free text. */
export function isDeviceVoiceValue(value: unknown): value is string {
  return typeof value === 'string' && DEVICE_VOICE_VALUE.test(value)
}
