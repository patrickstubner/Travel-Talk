// @rstest-environment happy-dom
// @rstest-environment-options {"url":"about:blank"}
import 'fake-indexeddb/auto'
import { freshIndexedDb } from '../test-idb'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core'
import { clearManifestCache } from '../audio/player'
import { AppProviders } from '../app/providers'
import { seedActiveSettings } from '../test/seed-learner'
import { PhrasePage } from './Phrase'

beforeEach(async () => {
  freshIndexedDb()
  await seedActiveSettings()
  clearManifestCache()
})

afterEach(() => {
  cleanup()
  rs.unstubAllGlobals()
  clearManifestCache()
})

describe('phrase playback refusal', () => {
  it('returns Anhören when a cached play() is refused', async () => {
    const created: string[] = []
    rs.stubGlobal(
      'Audio',
      class {
        playbackRate = 1
        constructor(public src: string) {
          created.push(src)
        }
        pause(): void {}
        play(): Promise<void> {
          return Promise.reject(new DOMException('not allowed', 'NotAllowedError'))
        }
      },
    )
    rs.stubGlobal('caches', {
      keys: async () => ['travel-talk-audio'],
      open: async () => ({ match: async () => new Response('audio') }),
    })
    rs.stubGlobal(
      'fetch',
      rs.fn(async (url: string) => {
        if (String(url).includes('manifest.json')) {
          return {
            ok: true,
            json: async () => ['vi/vivos-22/emergency.help__any__base.r70.m4a'],
          }
        }
        return { ok: false, json: async () => null }
      }),
    )
    render(
      <AppProviders>
          <MemoryRouter initialEntries={['/phrase/emergency.help']}>
            <Routes>
              <Route path="/phrase/:conceptId" element={<PhrasePage />} />
            </Routes>
          </MemoryRouter>
      </AppProviders>,
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Anhören' }))
    await waitFor(() => expect(created.length).toBe(1))
    const button = await screen.findByRole('button', { name: 'Anhören' })
    expect(button.getAttribute('aria-pressed')).not.toBe('true')
  })
})
