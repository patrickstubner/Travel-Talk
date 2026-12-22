import { describe, expect, it } from '@rstest/core'
import { defaultLangOptions, regionFromSettings, withOption } from './lang-options'

describe('regionFromSettings', () => {
  it('reads the Vietnamese region when Vietnamese is the app language', () => {
    const langOptions = withOption(defaultLangOptions(), 'vi', 'region', 'north')
    const settings = { appLang: 'vi' as const, targetLang: 'pt-BR' as const, langOptions }
    expect(regionFromSettings(settings, 'vi')).toBe('north')
    expect(regionFromSettings(settings, 'pt-BR')).toBe('north')
    expect(regionFromSettings(settings)).toBe('north')
  })
})
