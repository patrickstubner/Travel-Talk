// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { playClip } from '../audio/player'
import { renderWithApp } from '../test/render-with-app'

vi.mock('../audio/player', async () => {
  const { audioPlayerMock: mockPlayer } = await import('../test/audio-fake')
  return mockPlayer()
})

afterEach(() => {
  cleanup()
  vi.mocked(playClip).mockClear()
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
    expect(vi.mocked(playClip).mock.calls[0]?.[0]).toMatch(/\.r70\.m4a$/)
    view.user.click(screen.getByRole('button', { name: '100 %' }))
    expect(await screen.findByRole('button', { name: '100 %', pressed: true })).toBeTruthy()
    expect(screen.getByTestId('speed-now').textContent).toBe('Tempo 100 %')
    expect(screen.queryByText('Fest 100 % für alles Audio, bis du wieder Automatisch wählst.')).toBeNull()
    view.user.click(screen.getByRole('button', { name: 'Erklärungen zum Satz' }))
    expect(screen.getByText('Fest 100 % für alles Audio, bis du wieder Automatisch wählst.')).toBeTruthy()
  })
})
