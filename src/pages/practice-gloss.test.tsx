// @rstest-environment happy-dom
// @rstest-environment-options {"url":"about:blank"}
import 'fake-indexeddb/auto'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, rs } from '@rstest/core'
import { seedPassedWords } from '../test-words'
import { audioPlayerMock } from '../test/audio-fake' with { rstest: 'importActual' }
import { renderWithApp } from '../test/render-with-app'

rs.mock('../audio/player', () => audioPlayerMock())

afterEach(() => {
  cleanup()
})

describe('meaning step', () => {
  it('hides the word gloss until the meaning is chosen', async () => {
    const view = await renderWithApp(null, {
      route: '/practice',
      prepare: () => seedPassedWords(),
    })
    view.user.click(await screen.findByRole('button', { name: 'Weiter' }))
    view.user.click(await screen.findByRole('button', { name: 'Weiter' }))
    expect(await screen.findByText('Was bedeutet der Satz?')).toBeTruthy()
    expect(document.querySelector('.word-gloss')).toBeNull()
    expect(screen.queryByText('Die Wortzuordnung ist nicht geprüft.')).toBeNull()
    const choice = document.querySelector('.choices button')
    expect(choice).toBeTruthy()
    fireEvent.click(choice as HTMLButtonElement)
    expect(document.querySelector('.word-gloss')).toBeTruthy()
    expect(screen.queryByText('Die Wortzuordnung ist nicht geprüft.')).toBeNull()
    const linked = document.querySelectorAll('.karaoke button.linked')
    expect(linked.length).toBeGreaterThan(0)
    for (const node of document.querySelectorAll('.karaoke span')) expect(node.classList.contains('linked')).toBe(false)
    expect(screen.queryByText(/punktierte Linie/)).toBeNull()
    view.user.click(screen.getByRole('button', { name: 'Erklärungen zum Satz' }))
    expect(screen.getByText('Die Wortzuordnung ist nicht geprüft.')).toBeTruthy()
    expect(screen.getByText(/punktierte Linie/)).toBeTruthy()
  })
})
