// @rstest-environment happy-dom
// @rstest-environment-options {"url":"about:blank"}
import 'fake-indexeddb/auto'
import { cleanup, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, rs } from '@rstest/core'
import { seedPassedWords } from '../test-words'
import { audioPlayerMock } from '../test/audio-fake' with { rstest: 'importActual' }
import { renderWithApp } from '../test/render-with-app'

rs.mock('../audio/player', () => audioPlayerMock())

const rtlPerson = {
  name: 'A',
  settings: { appLang: 'ar-XB' as const, appLangSource: 'manual' as const, targetLang: 'vi' as const, onboarded: true },
}

afterEach(() => {
  cleanup()
})

describe('RTL pseudo-language routes', () => {
  it('renders the phrase exercise on practice without crashing', async () => {
    const view = await renderWithApp(null, {
      route: '/practice',
      people: [rtlPerson],
      prepare: () => seedPassedWords(),
    })
    await waitFor(() => {
      expect(document.documentElement.dir).toBe('rtl')
    })
    view.user.click(await screen.findByRole('button', { name: /Weiter/ }))
    view.user.click(await screen.findByRole('button', { name: /Weiter/ }))
    expect(await screen.findByText(/Was bedeutet der Satz/)).toBeTruthy()
    const choice = document.querySelector('.choices button')
    expect(choice).toBeTruthy()
    view.user.click(choice as HTMLButtonElement)
    expect(document.querySelector('.word-gloss')).toBeTruthy()
  })

  it('opens the other learning routes with the pseudo-language', async () => {
    const routes = ['/', '/lookup', '/situation/emergency', '/phrase/emergency.help', '/show/emergency.help', '/culture', '/settings']
    for (const route of routes) {
      cleanup()
      await renderWithApp(null, { route, people: [rtlPerson] })
      await waitFor(() => {
        expect(document.documentElement.lang).toBe('ar-XB')
        expect(document.documentElement.dir).toBe('rtl')
      })
      expect(document.body.textContent?.length ?? 0).toBeGreaterThan(0)
    }
  })
})
