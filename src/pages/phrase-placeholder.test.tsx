// @rstest-environment happy-dom
// @rstest-environment-options {"url":"about:blank"}
import 'fake-indexeddb/auto'
import { freshIndexedDb } from '../test-idb'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core'
import { AppProviders } from '../app/providers'
import { seedActiveSettings } from '../test/seed-learner'
import { PhrasePage } from './Phrase'

rs.mock('../audio/player', () => ({
  playClip: rs.fn(async () => 'file'),
  stopClip: rs.fn(),
  decodeContourFile: rs.fn(async () => null),
}))

beforeEach(async () => {
  freshIndexedDb()
  await seedActiveSettings()
})

afterEach(() => {
  cleanup()
})

describe('placeholder line', () => {
  it('keeps the written slot next to the spoken line', async () => {
    render(
      <AppProviders>
          <MemoryRouter initialEntries={['/phrase/meet.name']}>
            <Routes>
              <Route path="/phrase/:conceptId" element={<PhrasePage />} />
            </Routes>
          </MemoryRouter>
      </AppProviders>,
    )
    expect(await screen.findByRole('heading', { name: 'Tôi tên là Anna.' })).toBeTruthy()
    expect(screen.getByTestId('placeholder-line').textContent).toContain('[tên]')
  })
})
