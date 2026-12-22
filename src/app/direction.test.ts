// @rstest-environment happy-dom
// @rstest-environment-options {"url":"about:blank"}
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from '@rstest/core'
import { LANGUAGES, dirOf } from '../domain/languages'
import { resolveInitialUiLang } from './initial-ui-lang'
import { renderWithApp } from '../test/render-with-app'

afterEach(() => {
  cleanup()
})

describe('document direction', () => {
  it('requires dir on every registered language', () => {
    for (const language of LANGUAGES) {
      expect(language.dir === 'ltr' || language.dir === 'rtl').toBe(true)
    }
    expect(dirOf('ar-XB')).toBe('rtl')
    expect(resolveInitialUiLang(['ar-XB'])).toBe('en')
  })

  it('sets html dir and lang from the active profile and updates on switch', async () => {
    await renderWithApp(null, {
      people: [
        { name: 'A', settings: { appLang: 'de', targetLang: 'vi', onboarded: true } },
        { name: 'B', settings: { appLang: 'ar-XB', appLangSource: 'manual', targetLang: 'vi', onboarded: true } },
      ],
    })
    expect(document.documentElement.dir).toBe('ltr')
    expect(document.documentElement.lang).toBe('de-CH')

    fireEvent.click(await screen.findByRole('button', { name: 'Wer lernt?: A' }))
    fireEvent.click(await screen.findByRole('button', { name: 'B' }))
    await waitFor(() => {
      expect(document.documentElement.dir).toBe('rtl')
      expect(document.documentElement.lang).toBe('ar-XB')
      expect(document.documentElement.style.lineHeight).toBe('1.7')
      expect(document.documentElement.style.getPropertyValue('--ui-font')).toContain('Noto Sans Arabic')
    })
  })
})
