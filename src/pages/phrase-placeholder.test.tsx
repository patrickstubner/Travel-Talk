// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { freshIndexedDb } from '../test-idb'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppProviders } from '../app/providers'
import { seedActiveSettings } from '../test/seed-learner'
import { PhrasePage } from './Phrase'

vi.mock('../audio/player', () => ({
  playClip: vi.fn(async () => 'file'),
  stopClip: vi.fn(),
  decodeContourFile: vi.fn(async () => null),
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
