import { describe, expect, it } from '@rstest/core'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { AUDIO_FILE, voiceFile } from '../content/resolve'
import { defaultSettings } from '../storage/types'
import { SHIP_CLARIBEL, VOICE_SAMPLE, filesForVoice, melodyReferenceVoices, previewFile, selectedVoice, spokenFile, spokenWordFile, VOICES, voicesFor, voicesKeptByOthers, withDefaultVoices } from './voices'

describe('voices', () => {
  it('lists faber as a man, with the dataset description rather than the silent model card', () => {
    const faber = voicesFor('pt-BR').find((voice) => voice.id === 'faber')
    const cadu = voicesFor('pt-BR').find((voice) => voice.id === 'cadu')
    expect(faber?.gender).toBe('male')
    expect(cadu?.gender).toBe('male')
    expect(voicesFor('pt-BR').filter((voice) => voice.provider === 'piper').every((voice) => voice.gender === 'male')).toBe(true)
    expect(melodyReferenceVoices('pt-BR', 'cadu').map((voice) => voice.id)).toEqual(['faber'])
    expect(melodyReferenceVoices('pt-BR', 'faber').map((voice) => voice.id)).toEqual(['cadu'])
    expect(melodyReferenceVoices('pt-BR', 'daisy-studious').map((voice) => voice.id)).toEqual(['cadu', 'faber'])
    expect(melodyReferenceVoices('de', 'thorsten-high')).toEqual([])
    expect(melodyReferenceVoices('vi', 'vivos-22')).toEqual([])
  })

  it('keeps the old files when no voice is stored and writes a male voice for a new user', () => {
    const settings = { ...defaultSettings, appLang: 'de' as const, targetLang: 'vi' as const }
    expect(selectedVoice(settings, 'vi').id).toBe('vais1000')
    expect(selectedVoice(settings, 'de').id).toBe('thorsten')
    const next = withDefaultVoices(settings)
    expect(next.voices).toEqual({ de: 'thorsten-high', vi: 'vivos-22' })
    expect(next.voiceHintSeen).toBe(true)
    expect(selectedVoice(next, 'vi').legacy).toBe(false)
  })

  it('plays a missing legacy word clip on the default voice and leaves the sentence file', () => {
    const manifest = JSON.parse(readFileSync(fileURLToPath(new URL('../../public/audio/manifest.json', import.meta.url)), 'utf8')) as string[]
    const cases = [
      ['de', 'thorsten', 'thorsten-high'],
      ['en', 'ljspeech', 'joe'],
      ['pt-BR', 'faber', 'cadu'],
      ['vi', 'vais1000', 'vivos-22'],
    ] as const
    for (const [lang, legacy, fallback] of cases) {
      const settings = { ...defaultSettings, voices: { [lang]: legacy } }
      const word = spokenWordFile(settings, lang, `${lang}/w.water__any__base.m4a`)
      expect(word).toBe(`${lang}/${fallback}/w.water__any__base.m4a`)
      expect(manifest).toContain(word)
      expect(spokenFile(settings, lang, `${lang}/emergency.help__any__base.m4a`)).toBe(`${lang}/emergency.help__any__base.m4a`)
    }
    const north = { ...defaultSettings, voices: { vi: 'vivos-32' } }
    expect(spokenWordFile(north, 'vi', 'vi/w.yes__north__base.m4a')).toBe('vi/vivos-32/w.yes__north__base.m4a')
  })

  it('puts a voice id in the path and leaves the legacy file alone', () => {
    const base = 'vi/emergency.peanut__south__base.m4a'
    expect(voiceFile(base, 'vivos-22', false)).toBe('vi/vivos-22/emergency.peanut__south__base.m4a')
    expect(voiceFile(base, 'vais1000', true)).toBe(base)
    for (const voice of voicesFor('en')) {
      const file = voiceFile('en/emergency.help__any__base.r70.m4a', voice.id, voice.legacy)
      expect(file).toMatch(AUDIO_FILE)
    }
  })

  it('lists only the files of one voice', () => {
    const listed = [
      'de/emergency.help__any__base.m4a',
      'de/emergency.help__any__base.align.json',
      'de/thorsten-high/emergency.help__any__base.m4a',
      'de/thorsten-high/emergency.help__any__base.align.json',
      'en/joe/emergency.help__any__base.m4a',
      'en/joe/emergency.help__any__base.align.json',
    ]
    const high = voicesFor('de').find((voice) => voice.id === 'thorsten-high')
    const legacy = voicesFor('de').find((voice) => voice.legacy)
    expect(filesForVoice(listed, 'de', high!)).toEqual([
      'de/thorsten-high/emergency.help__any__base.m4a',
      'de/thorsten-high/emergency.help__any__base.align.json',
    ])
    expect(filesForVoice(listed, 'de', legacy!)).toEqual([
      'de/emergency.help__any__base.m4a',
      'de/emergency.help__any__base.align.json',
    ])
  })

  it('keeps cadu as the new Portuguese default and offers the XTTS women', () => {
    const manifest = JSON.parse(readFileSync(fileURLToPath(new URL('../../public/audio/manifest.json', import.meta.url)), 'utf8')) as string[]
    const voices = voicesFor('pt-BR')
    const xtts = ['daisy-studious', 'gracie-wise', 'tammie-ema', ...(SHIP_CLARIBEL ? ['claribel-dervla'] : [])]
    expect(voices.map((voice) => voice.id)).toEqual(['cadu', 'faber', ...xtts])
    expect(voices.find((voice) => voice.defaultNew)?.id).toBe('cadu')
    for (const id of xtts) {
      const voice = voices.find((item) => item.id === id)
      expect(voice).toMatchObject({ gender: 'female', provider: 'xtts', bundled: true, legacy: false, defaultNew: false })
      expect(voiceFile('pt-BR/emergency.help__any__base.m4a', id, false)).toMatch(AUDIO_FILE)
      const settings = { ...defaultSettings, voices: { 'pt-BR': id } }
      const word = spokenWordFile(settings, 'pt-BR', 'pt-BR/w.water__any__base.m4a')
      expect(word).toBe(`pt-BR/${id}/w.water__any__base.m4a`)
      expect(manifest).toContain(word)
    }
  })

  it('keeps mls-4576 optional and faber a man', () => {
    expect(voicesFor('de').map((voice) => [voice.id, voice.gender, voice.defaultNew])).toEqual([
      ['thorsten-high', 'male', true],
      ['thorsten', 'male', false],
      ['mls-4576', 'female', false],
    ])
    expect(voicesFor('pt-BR').find((voice) => voice.id === 'faber')?.gender).toBe('male')
  })

  it('gives every Piper voice a normal-tempo sample and leaves XTTS on the lesson clip', () => {
    const manifest = JSON.parse(readFileSync(fileURLToPath(new URL('../../public/audio/manifest.json', import.meta.url)), 'utf8')) as string[]
    const bundled = VOICES.filter((voice) => voice.bundled)
    expect(bundled.length).toBeGreaterThan(0)
    for (const voice of bundled) {
      const file = previewFile(voice.lang, voice)
      if (voice.provider === 'xtts') {
        expect(file.endsWith(VOICE_SAMPLE)).toBe(false)
        expect(file).toContain('emergency.help')
        expect(manifest).toContain(file)
        continue
      }
      expect(file.endsWith(VOICE_SAMPLE)).toBe(true)
      expect(file).not.toMatch(/\.r70\.m4a$|\.r85\.m4a$/)
      expect(manifest).toContain(file)
      expect(filesForVoice(manifest, voice.lang, voice)).toContain(file)
      const bytes = readFileSync(fileURLToPath(new URL(`../../public/audio/${file}`, import.meta.url)))
      expect(bytes.length).toBeLessThan(40_000)
      expect(mp4Seconds(bytes)).toBeGreaterThanOrEqual(2)
    }
  })

  it('keeps another person voice and not the active person own voice', () => {
    const people = [
      { id: 'a', settings: { ...defaultSettings, appLang: 'de' as const, targetLang: 'vi' as const, voices: { vi: 'vivos-22' } } },
      { id: 'b', settings: { ...defaultSettings, appLang: 'pt-BR' as const, targetLang: 'vi' as const, voices: { vi: 'vivos-32' } } },
    ]
    expect(voicesKeptByOthers(people, 'a', 'vi')).toEqual(['vivos-32'])
    expect(voicesKeptByOthers(people, 'b', 'vi')).toEqual(['vivos-22'])
  })
})

/** Movie header duration. These clips are one audio track, so it is the sample length. */
function mp4Seconds(bytes: Uint8Array): number {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  function u32(at: number): number {
    return view.getUint32(at)
  }
  function walk(start: number, end: number): number | null {
    let offset = start
    while (offset + 8 <= end) {
      let size = u32(offset)
      const type = String.fromCharCode(bytes[offset + 4] ?? 0, bytes[offset + 5] ?? 0, bytes[offset + 6] ?? 0, bytes[offset + 7] ?? 0)
      let header = 8
      if (size === 1) {
        if (offset + 16 > end) return null
        size = Number(view.getBigUint64(offset + 8))
        header = 16
      }
      if (size < header || offset + size > end) return null
      const body = offset + header
      const next = offset + size
      if (type === 'mvhd') {
        const version = bytes[body] ?? 0
        if (version === 0) {
          const timescale = u32(body + 12)
          const duration = u32(body + 16)
          return timescale > 0 ? duration / timescale : null
        }
        const timescale = u32(body + 20)
        const duration = Number(view.getBigUint64(body + 24))
        return timescale > 0 ? duration / timescale : null
      }
      if (type === 'moov' || type === 'trak' || type === 'mdia') {
        const found = walk(body, next)
        if (found != null) return found
      }
      offset = next
    }
    return null
  }
  const seconds = walk(0, bytes.length)
  if (seconds == null) throw new Error('MP4_DURATION')
  return seconds
}
