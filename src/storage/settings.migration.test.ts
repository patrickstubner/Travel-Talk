import { describe, expect, it } from '@rstest/core'
import { defaultSettings } from '../domain/settings'
import { optionValue } from '../domain/lang-options'
import { EXPORT_FORMAT, parseImport, toExport } from './import'
import { coerceSettings } from './types'

const concepts = new Set(['emergency.help'])

describe('settings migration', () => {
  it('moves the old language fields into langOptions on load', () => {
    const migrated = coerceSettings({
      appLang: 'de',
      targetLang: 'vi',
      addressVi: 'chi',
      addressPt: 'senhor',
      addressDe: 'du',
      ptSpeaker: 'obrigada',
      viContact: 'zalo',
      viRegion: 'north',
    })
    expect(optionValue(migrated.langOptions, 'vi', 'address')).toBe('chi')
    expect(optionValue(migrated.langOptions, 'vi', 'contact')).toBe('zalo')
    expect(optionValue(migrated.langOptions, 'vi', 'region')).toBe('north')
    expect(optionValue(migrated.langOptions, 'pt-BR', 'address')).toBe('senhor')
    expect(optionValue(migrated.langOptions, 'pt-BR', 'speaker')).toBe('obrigada')
    expect(optionValue(migrated.langOptions, 'de', 'address')).toBe('du')
    expect('addressVi' in migrated).toBe(false)
  })

  it('drops a free-text langOptions value and keeps the declared default', () => {
    const migrated = coerceSettings({
      appLang: 'de',
      targetLang: 'vi',
      langOptions: { vi: { address: '../etc/passwd', contact: 'zalo' } },
    })
    expect(optionValue(migrated.langOptions, 'vi', 'address')).toBe('anh')
    expect(optionValue(migrated.langOptions, 'vi', 'contact')).toBe('zalo')
  })

  it('imports a format 3 file and writes format 4 with langOptions', () => {
    const format3 = JSON.stringify({
      app: 'travel-talk',
      format: 3,
      exportedAt: '2026-10-10T00:00:00.000Z',
      settings: {
        appLang: 'de',
        targetLang: 'vi',
        viRegion: 'north',
        addressVi: 'chi',
        addressPt: 'voce',
        addressDe: 'sie',
        ptSpeaker: 'obrigado',
        viContact: 'phone',
        retention: 0.9,
        personalNote: '',
        speed: 'auto',
      },
      cards: [],
    })
    const imported = parseImport(format3, concepts)
    expect(optionValue(imported.snapshot.settings.langOptions, 'vi', 'address')).toBe('chi')
    expect(optionValue(imported.snapshot.settings.langOptions, 'vi', 'region')).toBe('north')

    const written = toExport(
      { settings: { ...defaultSettings, appLang: 'de', targetLang: 'vi', langOptions: imported.snapshot.settings.langOptions }, cards: [] },
      new Date('2026-10-10T12:00:00.000Z'),
    )
    const parsed = JSON.parse(written) as { format: number; people: Array<{ settings: Record<string, unknown> }> }
    expect(parsed.format).toBe(EXPORT_FORMAT)
    expect(parsed.people[0]?.settings.langOptions).toBeTruthy()
    expect(parsed.people[0]?.settings.addressVi).toBeUndefined()
    const roundTrip = parseImport(written, concepts)
    expect(optionValue(roundTrip.snapshot.settings.langOptions, 'vi', 'address')).toBe('chi')
  })

  it('rejects a format 4 file whose langOptions choice is not in the registry', () => {
    const bad = JSON.stringify({
      app: 'travel-talk',
      format: 4,
      exportedAt: '2026-10-10T00:00:00.000Z',
      scope: 'person',
      people: [
        {
          name: 'A',
          level: 0,
          settings: {
            appLang: 'de',
            targetLang: 'vi',
            langOptions: { vi: { address: 'not-a-choice' } },
            retention: 0.9,
            personalNote: '',
            speed: 'auto',
          },
          cards: [],
        },
      ],
    })
    expect(() => parseImport(bad, concepts)).toThrow('IMPORT_REJECTED')
  })

  it('rejects a format 4 file that activates the hidden pseudo-language', () => {
    const bad = JSON.stringify({
      app: 'travel-talk',
      format: 4,
      exportedAt: '2026-10-10T00:00:00.000Z',
      scope: 'person',
      people: [
        {
          name: 'A',
          level: 0,
          settings: {
            appLang: 'ar-XB',
            targetLang: 'vi',
            langOptions: {},
            retention: 0.9,
            personalNote: '',
            speed: 'auto',
          },
          cards: [],
        },
      ],
    })
    expect(() => parseImport(bad, concepts)).toThrow('IMPORT_REJECTED')
  })
})
