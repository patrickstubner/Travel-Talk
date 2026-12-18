// @rstest-environment happy-dom
// @rstest-environment-options {"url":"about:blank"}
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, rs } from '@rstest/core'
import { audioPlayerMock } from '../test/audio-fake' with { rstest: 'importActual' }
import { renderWithApp } from '../test/render-with-app'

rs.mock('../audio/player', () => audioPlayerMock())

function follows(earlier: HTMLElement, later: HTMLElement): void {
  expect(earlier.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
}

afterEach(() => {
  cleanup()
})

describe('phrase layout', () => {
  it('puts the line, the tempo and the recording above the notes', async () => {
    const view = await renderWithApp(null, {
      route: '/phrase/emergency.write',
      people: [{ name: 'A', settings: { appLang: 'de', targetLang: 'en', onboarded: true } }],
    })
    const head = await screen.findByTestId('learn-head')
    const actions = screen.getByTestId('learn-actions')
    const record = screen.getByTestId('learn-record')
    const info = screen.getByRole('button', { name: 'Erklärungen zum Satz' })
    expect(head.querySelector('[data-testid="target-line"]')?.textContent).toMatch(/Could/)
    expect(head.querySelector('.gloss, .word-gloss')?.textContent).toMatch(/aufschreiben/)
    follows(head, actions)
    follows(actions, record)
    expect(screen.queryByTestId('learn-notes')).toBeNull()
    expect(actions.textContent).not.toMatch(/Wozu der Satz/)
    expect(head.textContent).not.toMatch(/Beispielsatz/)
    view.user.click(info)
    const notes = screen.getByTestId('learn-notes')
    expect(notes.getAttribute('role')).toBe('dialog')
    expect(notes.textContent).toMatch(/Beispielsatz/)
    expect(notes.textContent).toMatch(/Wozu der Satz/)
    expect(screen.getByTestId('read-aloud').textContent).toMatch(/Vorlesen/)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByTestId('learn-notes')).toBeNull()
  })
})
