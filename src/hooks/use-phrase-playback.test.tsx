// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadAlignment } from '../audio/align'
import { playClip, stopClip } from '../audio/player'
import { requireCatalog } from '../content/load'
import { renderWithApp } from '../test/render-with-app'
import { usePhrasePlayback } from './use-phrase-playback'

vi.mock('../audio/player', () => ({
  playClip: vi.fn(async () => 'file' as const),
  stopClip: vi.fn(),
  decodeContourFile: vi.fn(async () => null),
  loadManifest: vi.fn(async () => new Set<string>()),
  clearManifestCache: vi.fn(),
}))

vi.mock('../audio/align', async () => {
  const actual = await vi.importActual<typeof import('../audio/align')>('../audio/align')
  return { ...actual, loadAlignment: vi.fn(async () => [{ start: 0.1, end: 0.4 }]) }
})

const concept = requireCatalog().concepts.find((item) => item.id === 'emergency.help')

function Harness() {
  const playback = usePhrasePlayback(concept)
  const [stopped, setStopped] = useState(false)
  return (
    <div>
      <span data-testid="status">{playback.status}</span>
      <span data-testid="times">{playback.times ? String(playback.times.length) : 'none'}</span>
      <span data-testid="words">{playback.words.length}</span>
      <button type="button" onClick={() => void playback.play()}>
        play
      </button>
      <button
        type="button"
        onClick={() => {
          playback.stop()
          setStopped(true)
        }}
      >
        stop
      </button>
      <span data-testid="stopped">{stopped ? 'yes' : 'no'}</span>
    </div>
  )
}

afterEach(() => {
  cleanup()
  vi.mocked(playClip).mockReset()
  vi.mocked(playClip).mockResolvedValue('file')
  vi.mocked(stopClip).mockClear()
  vi.mocked(loadAlignment).mockReset()
  vi.mocked(loadAlignment).mockResolvedValue([{ start: 0.1, end: 0.4 }])
})

describe('usePhrasePlayback', () => {
  it('loads the line, plays it, and stops it', async () => {
    await renderWithApp(<Harness />)
    await waitFor(() => expect(loadAlignment).toHaveBeenCalled())
    expect(Number(screen.getByTestId('words').textContent)).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: 'play' }))
    await waitFor(() => expect(playClip).toHaveBeenCalled())
    expect(String(vi.mocked(playClip).mock.calls[0]?.[0])).toMatch(/\.r70\.m4a$/)
    expect(screen.getByTestId('status').textContent).toBe('playing')
    fireEvent.click(screen.getByRole('button', { name: 'stop' }))
    expect(stopClip).toHaveBeenCalled()
    expect(screen.getByTestId('status').textContent).not.toBe('playing')
  })

  it('drops timings that run past the clip', async () => {
    vi.mocked(loadAlignment).mockResolvedValue([{ start: 0, end: 9 }])
    vi.mocked(playClip).mockImplementation(async (_file, _speech, _lang, _rate, _onEnd, _onTime, onDuration) => {
      onDuration?.(1)
      return 'file'
    })
    await renderWithApp(<Harness />)
    await waitFor(() => expect(loadAlignment).toHaveBeenCalled())
    fireEvent.click(screen.getByRole('button', { name: 'play' }))
    await waitFor(() => expect(screen.getByTestId('times').textContent).toBe('none'))
  })

  it('stops the clip when the hook unmounts', async () => {
    const view = await renderWithApp(<Harness />)
    await waitFor(() => expect(loadAlignment).toHaveBeenCalled())
    view.unmount()
    expect(stopClip).toHaveBeenCalled()
  })
})
