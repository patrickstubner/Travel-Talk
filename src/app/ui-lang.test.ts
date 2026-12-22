import { describe, expect, it } from '@rstest/core'
import { APP_LANGS, matchAppLang } from '../domain/languages'
import { effectiveUiLang, resolveInitialUiLang } from './initial-ui-lang'

describe('ui language', () => {
  it('picks the first supported tag, including a base-language match', () => {
    expect(resolveInitialUiLang(['de-CH', 'en'])).toBe('de')
    expect(resolveInitialUiLang(['pt-BR'])).toBe('pt-BR')
    expect(resolveInitialUiLang(['pt-PT'])).toBe('pt-BR')
    expect(resolveInitialUiLang(['PT-br'])).toBe('pt-BR')
    expect(resolveInitialUiLang(['fr-FR', 'vi-VN'])).toBe('vi')
    expect(resolveInitialUiLang(['fr', 'ja'])).toBe('en')
    expect(resolveInitialUiLang([])).toBe('en')
  })

  it('never selects a hidden or pseudo language', () => {
    expect(matchAppLang('ar-XB')).toBeNull()
    expect(resolveInitialUiLang(['ar-XB', 'ar'])).toBe('en')
    expect(APP_LANGS.includes('ar-XB')).toBe(false)
  })

  it('lets a manual choice win and re-detects only while the source is detected', () => {
    expect(effectiveUiLang('en', 'manual', ['de-CH'])).toBe('en')
    expect(effectiveUiLang('de', 'detected', ['vi-VN'])).toBe('vi')
    expect(effectiveUiLang(null, undefined, ['pt-PT'])).toBe('pt-BR')
  })
})
