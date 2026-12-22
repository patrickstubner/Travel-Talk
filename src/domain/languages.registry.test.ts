import { readFileSync } from 'node:fs'
import { describe, expect, it } from '@rstest/core'
import { textAll } from './schema'
import { defaultSettings } from './settings'
import { previewFile } from '../audio/voices'
import {
  APP_LANGS,
  LANG_CODES,
  LANGUAGES,
  MELODY_LIMITS,
  SPECTRAL_DISTANCE_MAX,
  TARGET_LANGS,
  dirOf,
  htmlLang,
  isLang,
  languageDef,
  matchAppLang,
  shortLang,
  type Lang,
} from './languages'
import type { LanguageDef } from './languages/type'
import { defaultVoice, VOICES } from './voices'

function isListed(language: LanguageDef): boolean {
  return language.status !== 'hidden'
}

const manifest = new Set(JSON.parse(readFileSync('public/audio/manifest.json', 'utf8')) as string[])

describe('language registry', () => {
  it('keeps codes and short forms unique, and keeps short forms free of hyphens', () => {
    const codes = LANGUAGES.map((language) => language.code)
    const shorts = LANGUAGES.map((language) => language.short)
    expect(new Set(codes).size).toBe(codes.length)
    expect(new Set(shorts).size).toBe(shorts.length)
    for (const language of LANGUAGES) {
      expect(language.short).not.toContain('-')
      expect(language.code.length).toBeGreaterThan(0)
    }
    expect(LANG_CODES).toEqual(['de', 'en', 'pt-BR', 'vi', 'ar-XB'])
    expect([...APP_LANGS]).toEqual(['de', 'en', 'pt-BR', 'vi'])
    expect([...TARGET_LANGS]).toEqual(['de', 'en', 'pt-BR', 'vi'])
  })

  it('ends every fallback at en and does not loop', () => {
    for (const language of LANGUAGES) {
      expect(language.fallback.at(-1)).toBe('en')
      expect(new Set(language.fallback).size).toBe(language.fallback.length)
      const seen = new Set<string>([language.code])
      for (const step of language.fallback) {
        if (step === 'en') break
        expect(seen.has(step), language.code).toBe(false)
        seen.add(step)
        expect(LANGUAGES.some((item) => item.code === step)).toBe(true)
      }
    }
  })

  it('gives every target language a default voice and a preview clip', () => {
    for (const language of LANGUAGES) {
      if (!language.roles.target || !isListed(language)) continue
      const voice = VOICES.find((item) => item.lang === language.code && item.bundled && item.defaultNew)
      expect(voice, language.code).toBeTruthy()
      const file = previewFile(language.code as Lang, voice!)
      expect(manifest.has(file), file).toBe(true)
      expect(defaultVoice(language.code as Lang).id).toBe(voice!.id)
    }
  })

  it('sets a direction and keeps the melody and spectral bands', () => {
    expect(MELODY_LIMITS.de).toEqual({ green: 1.5, yellow: 3 })
    expect(MELODY_LIMITS.en).toEqual({ green: 1.5, yellow: 3 })
    expect(MELODY_LIMITS['pt-BR']).toEqual({ green: 2.5, yellow: 5 })
    expect(MELODY_LIMITS.vi).toEqual({ green: 1.5, yellow: 3 })
    expect(SPECTRAL_DISTANCE_MAX.de).toBe(0.5)
    expect(SPECTRAL_DISTANCE_MAX.en).toBe(0.5)
    expect(SPECTRAL_DISTANCE_MAX['pt-BR']).toBe(0.5)
    expect(SPECTRAL_DISTANCE_MAX.vi).toBe(0.44)
    expect(SPECTRAL_DISTANCE_MAX['ar-XB']).toBe(0.5)
    for (const language of LANGUAGES) {
      expect(language.dir === 'ltr' || language.dir === 'rtl').toBe(true)
      expect(dirOf(language.code)).toBe(language.dir)
      expect(language.melody.green).toBeLessThan(language.melody.yellow)
      expect(language.spectralDistanceMax).toBeGreaterThan(0)
      expect(languageDef(language.code).script.length).toBeGreaterThan(0)
    }
  })

  it('names each language in every app language when the label is not deferred', () => {
    for (const language of LANGUAGES) {
      const def: LanguageDef = language
      if (def.label === 'from-dictionary') continue
      for (const app of APP_LANGS) {
        expect(def.label[app]?.trim().length ?? 0, `${language.code} in ${app}`).toBeGreaterThan(0)
      }
      for (const option of def.options ?? []) {
        for (const app of APP_LANGS) {
          expect(option.label[app]?.trim().length ?? 0, `${language.code} ${option.id}`).toBeGreaterThan(0)
        }
        for (const choice of option.choices) {
          expect(choice.label.trim().length).toBeGreaterThan(0)
          expect(choice.id).toMatch(/^[a-z0-9-]+$/)
          if (!choice.note) continue
          for (const app of APP_LANGS) {
            expect(choice.note[app]?.trim().length ?? 0, `${language.code} ${option.id} ${choice.id}`).toBeGreaterThan(0)
          }
        }
      }
    }
  })

  it('matches a browser tag exactly, then by the primary subtag, and never returns the tag', () => {
    expect(matchAppLang('pt-BR')).toBe('pt-BR')
    expect(matchAppLang('PT-br')).toBe('pt-BR')
    expect(matchAppLang('pt-PT')).toBe('pt-BR')
    expect(matchAppLang('pt')).toBe('pt-BR')
    expect(matchAppLang('de-CH')).toBe('de')
    expect(matchAppLang('en-GB')).toBe('en')
    expect(matchAppLang('vi-VN')).toBe('vi')
    expect(matchAppLang('fr-FR')).toBeNull()
    expect(isLang('pt')).toBe(false)
    expect(isLang('de')).toBe(true)
    expect(shortLang('pt-BR')).toBe('pt')
    expect(htmlLang('de')).toBe('de-CH')
    expect(htmlLang('en')).toBe('en-US')
    expect(htmlLang('pt-BR')).toBe('pt-BR')
    expect(htmlLang('vi')).toBe('vi')
  })

  it('builds a strict text object with one entry per registered language', () => {
    const row = { de: 'a', en: 'b', 'pt-BR': 'c', vi: 'd' }
    expect(textAll.safeParse(row).success).toBe(true)
    expect(textAll.safeParse({ ...row, extra: 'e' }).success).toBe(false)
    expect(textAll.safeParse({ de: 'a', en: 'b', 'pt-BR': 'c' }).success).toBe(false)
    expect(textAll.safeParse({ ...row, de: '' }).success).toBe(false)
  })

  it('keeps the stored settings shape free of a new field', () => {
    expect(Object.keys(defaultSettings).sort()).toEqual([
      'appLang',
      'langOptions',
      'personalNote',
      'retention',
      'speed',
      'targetLang',
    ])
  })
})
