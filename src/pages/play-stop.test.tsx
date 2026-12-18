// @rstest-environment happy-dom
// @rstest-environment-options {"url":"about:blank"}
import 'fake-indexeddb/auto'
import { freshIndexedDb } from '../test-idb'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core'
import { playClip } from '../audio/player'
import { AppProviders } from '../app/providers'
import { seedActiveSettings } from '../test/seed-learner'
import { seedPassedWords } from '../test-words'
import { PracticePage } from './Practice'
import { ShowPage } from './Show'
import * as alignActual from '../audio/align' with { rstest: 'importActual' }

rs.mock('../audio/player', () => ({
  playClip: rs.fn(async () => 'file'),
  stopClip: rs.fn(),
  decodeContourFile: rs.fn(async () => null),
  loadManifest: rs.fn(async () => new Set()),
  clearManifestCache: rs.fn(),
}))

rs.mock('../audio/align', () => ({
  ...alignActual,
  loadAlignment: rs.fn(async () => [{ start: 0.2, end: 0.5 }]),
}))

beforeEach(async () => {
  freshIndexedDb()
  await seedActiveSettings()
  await seedPassedWords()
  rs.mocked(playClip).mockImplementation(async (_file, _speech, _lang, _rate, _onEnd, _onTime, _onDuration, onStop) => {
    onStop?.()
    return 'file'
  })
})

afterEach(() => {
  cleanup()
})

describe('stop signal on sentence playback', () => {
  it('returns the practice button when playback stops', async () => {
    render(
      <AppProviders>
          <MemoryRouter initialEntries={['/practice']}>
            <Routes>
              <Route path="/practice" element={<PracticePage />} />
            </Routes>
          </MemoryRouter>
      </AppProviders>,
    )
    await waitFor(() => expect(rs.mocked(playClip).mock.calls.length).toBeGreaterThan(0))
    expect(rs.mocked(playClip).mock.calls.every((call) => typeof call[7] === 'function')).toBe(true)
    expect(screen.queryByRole('button', { name: 'Läuft' })).toBeNull()
    const idle = screen.getByRole('button', { name: 'Anhören' })
    expect(idle.getAttribute('aria-pressed')).not.toBe('true')
  })

  it('returns Anhören in show mode when playback stops', async () => {
    render(
      <AppProviders>
          <MemoryRouter initialEntries={['/show/emergency.help']}>
            <Routes>
              <Route path="/show/:conceptId" element={<ShowPage />} />
            </Routes>
          </MemoryRouter>
      </AppProviders>,
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Anhören' }))
    const button = await screen.findByRole('button', { name: 'Anhören' })
    expect(button.getAttribute('aria-pressed')).not.toBe('true')
    expect(typeof rs.mocked(playClip).mock.calls.at(-1)?.[7]).toBe('function')
  })
})
