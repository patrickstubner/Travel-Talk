// @rstest-environment happy-dom
// @rstest-environment-options {"url":"about:blank"}
import 'fake-indexeddb/auto'
import { freshIndexedDb } from '../test-idb'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core'
import { loadAlignment } from '../audio/align'
import { AppProviders } from '../app/providers'
import { seedActiveSettings } from '../test/seed-learner'
import { PhrasePage } from './Phrase'
import * as alignActual from '../audio/align' with { rstest: 'importActual' }

rs.mock('../audio/player', () => ({
  playClip: rs.fn(async () => 'file'),
  stopClip: rs.fn(),
  decodeContourFile: rs.fn(async () => null),
}))

rs.mock('../audio/align', () => ({
  ...alignActual,
  loadAlignment: rs.fn(async () => [{ start: 0.2, end: 0.5 }]),
}))

beforeEach(async () => {
  freshIndexedDb()
  await seedActiveSettings()
  rs.mocked(loadAlignment).mockClear()
})

afterEach(() => {
  cleanup()
})

describe('phrase alignment', () => {
  it('loads the timings of the file that is playing', async () => {
    render(
      <AppProviders>
          <MemoryRouter initialEntries={['/phrase/emergency.help']}>
            <Routes>
              <Route path="/phrase/:conceptId" element={<PhrasePage />} />
            </Routes>
          </MemoryRouter>
      </AppProviders>,
    )
    expect((await screen.findByTestId('speed-now')).textContent).toBe('Tempo 70 %')
    await waitFor(() => {
      const file = rs.mocked(loadAlignment).mock.calls.at(-1)?.[0]
      expect(file).toMatch(/\.r70\.m4a$/)
    })
    fireEvent.click(screen.getByRole('button', { name: '100 %' }))
    await waitFor(() => {
      const file = rs.mocked(loadAlignment).mock.calls.at(-1)?.[0]
      expect(file).toMatch(/\.m4a$/)
      expect(file).not.toMatch(/\.r(?:70|85)\.m4a$/)
    })
  })

  it('keeps the timings of the file that already started', async () => {
    render(
      <AppProviders>
          <MemoryRouter initialEntries={['/phrase/emergency.help']}>
            <Routes>
              <Route path="/phrase/:conceptId" element={<PhrasePage />} />
            </Routes>
          </MemoryRouter>
      </AppProviders>,
    )
    expect((await screen.findByTestId('speed-now')).textContent).toBe('Tempo 70 %')
    await waitFor(() => {
      expect(String(rs.mocked(loadAlignment).mock.calls.at(-1)?.[0])).toMatch(/\.r70\.m4a$/)
    })
    fireEvent.click(screen.getByRole('button', { name: 'Anhören' }))
    expect(await screen.findByRole('button', { name: 'Läuft' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '100 %' }))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: '100 %' }).getAttribute('aria-pressed')).toBe('true')
    })
    expect(rs.mocked(loadAlignment).mock.calls.every(([file]) => String(file).endsWith('.r70.m4a'))).toBe(true)
  })
})
