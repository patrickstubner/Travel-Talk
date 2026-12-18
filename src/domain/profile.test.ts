import { describe, expect, it } from '@rstest/core'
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
    expect(canonicalCardId(42)).toBeNull()
    expect(canonicalCardId('de-vi:Upper_Case')).toBeNull()
  })

  it('keeps the stronger card when two directions share a target', () => {
    const weak = { cardId: 'de-vi:emergency.help', reps: 1, last_review: '2026-01-01T00:00:00.000Z' }
    const strong = { cardId: 'en-vi:emergency.help', reps: 4, last_review: '2026-02-01T00:00:00.000Z' }
    const migrated = migrateCardList([weak, strong])
    expect(migrated.changed).toBe(true)
    expect(migrated.cards).toEqual([{ ...strong, cardId: 'vi:emergency.help' }])
  })

  it('breaks a tie by due, then stability, then the smaller source id', () => {
    const early = {
      cardId: 'de-vi:emergency.help',
      reps: 3,
      last_review: '2026-01-01T00:00:00.000Z',
      due: '2026-01-02T00:00:00.000Z',
      stability: 99,
      lapses: 0,
      state: 2,
    }
    const later = {
      cardId: 'en-vi:emergency.help',
      reps: 3,
      last_review: '2026-01-01T00:00:00.000Z',
      due: '2026-03-01T00:00:00.000Z',
      stability: 4,
      lapses: 5,
      state: 1,
    }
    const merged = migrateCardList([early, later]).cards[0]
    expect(merged?.due).toBe(later.due)
    expect(merged?.state).toBe(1)
    expect(merged?.stability).toBe(4)
    expect(merged?.lapses).toBe(5)
    expect(merged?.reps).toBe(3)
    expect(migrateCardList([later, early]).cards[0]).toEqual(merged)

    const low = { ...early, due: later.due, stability: 1, lapses: 0 }
    const high = { ...later, due: later.due, stability: 99, lapses: 2 }
    expect(migrateCardList([low, high]).cards[0]?.stability).toBe(99)
    expect(migrateCardList([high, low]).cards[0]?.lapses).toBe(2)

    const fromEnglish = { ...early, due: later.due, stability: 3, lapses: 1, cardId: 'en-vi:emergency.help' }
    const fromGerman = { ...early, due: later.due, stability: 3, lapses: 4, cardId: 'de-vi:emergency.help' }
    const bySource = migrateCardList([fromEnglish, fromGerman]).cards[0]
    expect(bySource?.lapses).toBe(4)
    expect(migrateCardList([fromGerman, fromEnglish]).cards[0]).toEqual(bySource)
  })

  it('keeps the later review and the larger lapse count when the review counts match', () => {
    const older = {
      cardId: 'de-vi:emergency.help',
      reps: 2,
      last_review: '2026-01-01T00:00:00.000Z',
      due: '2026-01-08T00:00:00.000Z',
      stability: 99,
      lapses: 0,
      state: 2,
    }
    const newer = {
      cardId: 'en-vi:emergency.help',
      reps: 2,
      last_review: '2026-06-01T00:00:00.000Z',
      due: '2026-06-08T00:00:00.000Z',
      stability: 1,
      lapses: 5,
      state: 1,
    }
    const merged = migrateCardList([older, newer]).cards[0]
    expect(merged?.cardId).toBe('vi:emergency.help')
    expect(merged?.last_review).toBe(newer.last_review)
    expect(merged?.due).toBe(newer.due)
    expect(merged?.stability).toBe(1)
    expect(merged?.lapses).toBe(5)
    expect(migrateCardList([newer, older]).cards[0]).toEqual(merged)
  })

  it('keeps a row it cannot recognise', () => {
    const rows = [
      { cardId: 'xx:foo', reps: 1 },
      { cardId: 'de-de:foo', reps: 2 },
      { cardId: 'de-vi:Upper_Case', reps: 3 },
      { cardId: 42, reps: 4 },
    ]
    const migrated = migrateCardList(rows)
    expect(migrated.changed).toBe(false)
    expect(migrated.cards).toEqual([])
    expect(migrated.kept).toEqual(rows)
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
