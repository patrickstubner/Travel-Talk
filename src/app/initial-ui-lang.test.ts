import { describe, expect, it } from '@rstest/core'
import { readNavigatorUiLang, resolveInitialUiLang } from './initial-ui-lang'

describe('resolveInitialUiLang', () => {
  it('picks the first supported tag and maps the four families', () => {
    expect(resolveInitialUiLang(['de-CH', 'en-US'])).toBe('de')
    expect(resolveInitialUiLang(['DE-de'])).toBe('de')
    expect(resolveInitialUiLang(['de'])).toBe('de')
    expect(resolveInitialUiLang(['en-GB', 'de-CH'])).toBe('en')
    expect(resolveInitialUiLang(['en'])).toBe('en')
    expect(resolveInitialUiLang(['pt-PT'])).toBe('pt-BR')
    expect(resolveInitialUiLang(['pt-BR'])).toBe('pt-BR')
    expect(resolveInitialUiLang(['pt'])).toBe('pt-BR')
    expect(resolveInitialUiLang(['vi-VN'])).toBe('vi')
    expect(resolveInitialUiLang(['vi'])).toBe('vi')
    expect(resolveInitialUiLang(['fr-FR', 'pt-PT'])).toBe('pt-BR')
  })

  it('uses the fallback only when the list is missing, empty, or junk', () => {
    expect(resolveInitialUiLang(undefined, 'de-CH')).toBe('de')
    expect(resolveInitialUiLang(null, 'vi-VN')).toBe('vi')
    expect(resolveInitialUiLang([], 'pt-PT')).toBe('pt-BR')
    expect(resolveInitialUiLang(['', '   ', 12, null, { toString: () => 'de' }], 'en-US')).toBe('en')
    expect(resolveInitialUiLang(['<img src=x onerror=alert(1)>'], 'vi-VN')).toBe('vi')
    expect(resolveInitialUiLang('de-CH', 'en-US')).toBe('en')
  })

  it('does not let an unsupported tag fall through to the fallback', () => {
    expect(resolveInitialUiLang(['fr-FR'], 'de-CH')).toBe('en')
    expect(resolveInitialUiLang(['zh-Hans'], 'vi-VN')).toBe('en')
    expect(resolveInitialUiLang(undefined, 'fr-FR')).toBe('en')
    expect(resolveInitialUiLang(undefined, '')).toBe('en')
    expect(resolveInitialUiLang(undefined, undefined)).toBe('en')
  })

  it('skips junk in front of a match and ignores a very long list past the cap', () => {
    expect(resolveInitialUiLang(['!!!', 'not a tag', 'pt-PT', 'de-CH'])).toBe('pt-BR')
    const padded = Array.from({ length: 40 }, () => 'fr-FR')
    padded[35] = 'de-CH'
    expect(resolveInitialUiLang(padded, 'de-CH')).toBe('en')
  })

  it('reads an array-like list and a throwing getter without keeping the raw value', () => {
    const list = { length: 2, 0: '<script>alert(1)</script>', 1: 'de-AT' }
    expect(resolveInitialUiLang(list)).toBe('de')
    const nav = {
      get languages(): unknown {
        throw new Error('blocked')
      },
      language: 'vi-VN',
    }
    expect(readNavigatorUiLang(nav)).toBe('vi')
    expect(readNavigatorUiLang(undefined)).toBe('en')
    expect(readNavigatorUiLang({ languages: [], language: 'fr-FR' })).toBe('en')
    expect(readNavigatorUiLang({ language: 'de-CH' })).toBe('de')
  })
})
