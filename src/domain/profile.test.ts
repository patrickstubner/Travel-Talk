import { describe, expect, it } from 'vitest'
import { defaultSettings } from './settings'
import { canonicalCardId, cardBelongs, commitSettings, migrateCardList, migrateProgressKey, settingsForTarget } from './profile'

const base = { ...defaultSettings, appLang: 'de' as const, targetLang: 'vi' as const, speed: 0.7 as const, voices: { vi: 'vivos-22' } }

describe('progress keys', () => {
  it('maps a direction onto its target language', () => {
    expect(migrateProgressKey('de-vi')).toEqual({ target: 'vi' })
    expect(migrateProgressKey('en-pt')).toEqual({ target: 'pt-BR' })
    expect(migrateProgressKey('vi')).toEqual({ target: 'vi' })
    expect(migrateProgressKey('de-de')).toBeNull()
    expect(canonicalCardId('de-vi:emergency.help')).toBe('vi:emergency.help')
    expect(canonicalCardId('en-pt:w.water')).toBe('pt:w.water')
    expect(canonicalCardId('vi:emergency.help')).toBe('vi:emergency.help')
  })

  it('keeps the stronger card when two directions share a target', () => {
    const weak = { cardId: 'de-vi:emergency.help', reps: 1, last_review: '2026-01-01T00:00:00.000Z' }
    const strong = { cardId: 'en-vi:emergency.help', reps: 4, last_review: '2026-02-01T00:00:00.000Z' }
    const migrated = migrateCardList([weak, strong])
    expect(migrated.changed).toBe(true)
    expect(migrated.cards).toEqual([{ ...strong, cardId: 'vi:emergency.help' }])
  })

  it('finds a legacy direction key and the target key for the same concept', () => {
    expect(cardBelongs('de-vi:emergency.help', 'en-vi', 'emergency.help')).toBe(true)
    expect(cardBelongs('vi:emergency.help', 'de-vi', 'emergency.help')).toBe(true)
    expect(cardBelongs('de-en:emergency.help', 'de-vi', 'emergency.help')).toBe(false)
    expect(cardBelongs('en-pt-BR:emergency.help', 'en-pt-BR', 'emergency.help')).toBe(true)
  })
})

describe('settings per target', () => {
  it('restores the previous tempo and voice when the learning language comes back', () => {
    const away = settingsForTarget(base, 'pt-BR')
    expect(away.targetLang).toBe('pt-BR')
    expect(away.speed).toBe('auto')
    expect(away.perTarget?.vi?.speed).toBe(0.7)
    expect(away.perTarget?.vi?.voice).toBe('vivos-22')
    expect(away.moreTargets).toEqual(['vi'])
    const back = settingsForTarget(away, 'vi')
    expect(back.targetLang).toBe('vi')
    expect(back.speed).toBe(0.7)
    expect(back.voices?.vi).toBe('vivos-22')
  })

  it('treats a later app-language choice as manual', () => {
    const next = commitSettings({ ...defaultSettings, appLangSource: 'detected' }, { ...defaultSettings, appLang: 'en' })
    expect(next.appLang).toBe('en')
    expect(next.appLangSource).toBe('manual')
  })
})
