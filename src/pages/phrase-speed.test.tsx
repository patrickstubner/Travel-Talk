// @rstest-environment happy-dom
// @rstest-environment-options {"url":"about:blank"}
import { cleanup, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, rs } from '@rstest/core'
import { playClip } from '../audio/player'
import { audioPlayerMock } from '../test/audio-fake' with { rstest: 'importActual' }
import { renderWithApp } from '../test/render-with-app'

rs.mock('../audio/player', () => audioPlayerMock())

afterEach(() => {
  cleanup()
  rs.mocked(playClip).mockClear()
})

describe('phrase speed', () => {
  it('shows one tempo control and keeps a fixed choice', async () => {
    const view = await renderWithApp(null, { route: '/phrase/emergency.help' })
    const control = await screen.findByTestId('speed-control')
    expect(control.querySelectorAll('button')).toHaveLength(4)
    expect(screen.getByRole('button', { name: 'Automatisch', pressed: true })).toBeTruthy()
    expect(screen.getByTestId('speed-now').textContent).toBe('Tempo 70 %')
    expect(screen.queryByRole('button', { name: 'Langsam anhören' })).toBeNull()
    view.user.click(screen.getByRole('button', { name: 'Anhören' }))
    expect(rs.mocked(playClip).mock.calls[0]?.[0]).toMatch(/\.r70\.m4a$/)
    view.user.click(screen.getByRole('button', { name: '100 %' }))
    expect(await screen.findByRole('button', { name: '100 %', pressed: true })).toBeTruthy()
    expect(screen.getByTestId('speed-now').textContent).toBe('Tempo 100 %')
    expect(screen.queryByText('Fest 100 % für alles Audio, bis du wieder Automatisch wählst.')).toBeNull()
    view.user.click(screen.getByRole('button', { name: 'Erklärungen zum Satz' }))
    expect(screen.getByText('Fest 100 % für alles Audio, bis du wieder Automatisch wählst.')).toBeTruthy()
  })
})
