import { describe, expect, it } from '@rstest/core'
import { APP_LANGS, allDirectionIds, directionId, directionLangs, isLang, legacyDirection } from './direction'

describe('direction', () => {
  it('builds an id from the short language codes and refuses a language with itself', () => {
    expect(directionId('de', 'de')).toBeNull()
    expect(directionId('pt-BR', 'pt-BR')).toBeNull()
    expect(directionId('de', 'pt-BR')).toBe('de-pt')
    expect(directionId('pt-BR', 'vi')).toBe('pt-vi')
    expect(directionId('en', 'de')).toBe('en-de')
  })

  it('round-trips every direction and rejects malformed ids', () => {
    const ids = allDirectionIds()
    expect(ids).toHaveLength(APP_LANGS.length * (APP_LANGS.length - 1))
    for (const id of ids) {
      const langs = directionLangs(id)
      expect(langs).not.toBeNull()
      expect(directionId(langs!.app, langs!.target)).toBe(id)
    }
    expect(directionLangs('xx-de')).toBeNull()
    expect(directionLangs('de')).toBeNull()
    expect(directionLangs('de-de')).toBeNull()
    expect(directionLangs('de-vi-x')).toBeNull()
  })

  it('reads the seven pairs shipped before 0.3.0 and nothing else', () => {
    expect(legacyDirection('de-vi')).toEqual({ app: 'de', target: 'vi' })
    expect(legacyDirection('de-pt')).toEqual({ app: 'de', target: 'pt-BR' })
    expect(legacyDirection('pt-de')).toEqual({ app: 'pt-BR', target: 'de' })
    expect(legacyDirection('en-pt')).toEqual({ app: 'en', target: 'pt-BR' })
    expect(legacyDirection('pt-en')).toEqual({ app: 'pt-BR', target: 'en' })
    expect(legacyDirection('pt-vi')).toEqual({ app: 'pt-BR', target: 'vi' })
    expect(legacyDirection('vi-pt')).toEqual({ app: 'vi', target: 'pt-BR' })
    expect(legacyDirection(null)).toBeNull()
    expect(legacyDirection(undefined)).toBeNull()
    expect(legacyDirection('')).toBeNull()
    expect(legacyDirection('de-en')).toBeNull()
  })

  it('accepts only the four registered language codes', () => {
    expect(isLang('de')).toBe(true)
    expect(isLang('en')).toBe(true)
    expect(isLang('pt-BR')).toBe(true)
    expect(isLang('vi')).toBe(true)
    expect(isLang('pt')).toBe(false)
    expect(isLang('')).toBe(false)
    expect(isLang(1)).toBe(false)
    expect(isLang(null)).toBe(false)
  })
})
