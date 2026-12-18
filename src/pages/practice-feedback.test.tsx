// @rstest-environment happy-dom
// @rstest-environment-options {"url":"about:blank"}
import 'fake-indexeddb/auto'
import { freshIndexedDb } from '../test-idb'
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core'
import { seedNamedLearner } from '../test/seed-learner'
import { renderWithApp } from '../test/render-with-app'
import { splitWords } from '../../content/gloss'
import { loadAlignment } from '../audio/align'
import { decodeContourFile, stopClip } from '../audio/player'
import { startMicrophone, type CaptureSession } from '../audio/recorder'
import { reviewCard } from '../srs/scheduler'
import { seedPassedWords } from '../test-words'
import * as alignActual from '../audio/align' with { rstest: 'importActual' }
import * as schedulerActual from '../srs/scheduler' with { rstest: 'importActual' }

rs.mock('../audio/player', () => ({
  playClip: rs.fn(async () => 'file'),
  stopClip: rs.fn(),
  decodeContourFile: rs.fn(async () => null),
}))

rs.mock('../audio/align', () => ({
  ...alignActual,
  loadAlignment: rs.fn(async () => null),
}))

rs.mock('../audio/recorder', () => ({
  startMicrophone: rs.fn(),
}))

rs.mock('../srs/scheduler', () => ({
  ...schedulerActual,
  reviewCard: rs.fn(schedulerActual.reviewCard),
}))

function sine(seconds: number): Float32Array {
  const sampleRate = 16000
  const samples = new Float32Array(Math.floor(sampleRate * seconds))
  let phase = 0
  for (let index = 0; index < samples.length; index += 1) {
    phase += (2 * Math.PI * 220) / sampleRate
    samples[index] = Math.sin(phase) * 0.8
  }
  return samples
}

beforeEach(async () => {
  freshIndexedDb()
  await seedPassedWords()
  rs.mocked(startMicrophone).mockReset()
  rs.mocked(reviewCard).mockClear()
  rs.mocked(loadAlignment).mockReset()
  rs.mocked(loadAlignment).mockResolvedValue(null)
  rs.mocked(decodeContourFile).mockReset()
  rs.mocked(decodeContourFile).mockResolvedValue(null)
})

afterEach(() => {
  cleanup()
})

async function openRepeat(voice?: string): Promise<void> {
  await seedNamedLearner({
    appLang: 'de',
    targetLang: 'vi',
    speed: 'auto',
    ...(voice ? { voices: { vi: voice } } : {}),
  })
  await renderWithApp(null, { route: '/practice', fresh: false })
  fireEvent.click(await screen.findByRole('button', { name: 'Weiter' }))
  await screen.findByRole('button', { name: 'Aufnehmen' })
}

describe('practice repeat feedback', () => {
  it('keeps the take, shows the result, and does not grade the card', async () => {
    const release = rs.fn()
    const revoke = rs.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
    const samples = sine(1)
    rs.mocked(startMicrophone).mockImplementation(async (onStop) => {
      const session = {
        recorder: {
          stop: () => onStop({ url: 'blob:repeat-take', samples, sampleRate: 16000 }),
          state: 'recording',
          stream: { getTracks: () => [] },
        },
        release,
      }
      return session as unknown as CaptureSession
    })
    await openRepeat()
    fireEvent.click(screen.getByRole('button', { name: 'Aufnehmen' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Stopp' }))
    const view = await screen.findByTestId('repeat-feedback')
    expect(view.hidden).toBe(false)
    expect(screen.getByRole('button', { name: 'Nochmal' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Schwer' })).toBeNull()
    expect(rs.mocked(reviewCard)).not.toHaveBeenCalled()
    expect(screen.queryByText('Nördliche Stimme. Ein Hinweis, keine Note.')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Weiter' }))
    expect(release).toHaveBeenCalled()
    expect(revoke).toHaveBeenCalledWith('blob:repeat-take')
    expect(screen.queryByTestId('repeat-feedback')).toBeNull()
    expect(screen.getByRole('heading', { name: 'Der Satz bleibt sichtbar' })).toBeTruthy()
    revoke.mockRestore()
  })

  it('shows the microphone note and still lets you continue', async () => {
    rs.mocked(startMicrophone).mockResolvedValue(null)
    await openRepeat()
    fireEvent.click(screen.getByRole('button', { name: 'Aufnehmen' }))
    expect(await screen.findByText('Ohne Mikrofon wird nichts aufgenommen. Du kannst weiter.')).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Weiter' }) as HTMLButtonElement).disabled).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'Weiter' }))
    expect(screen.getByRole('heading', { name: 'Der Satz bleibt sichtbar' })).toBeTruthy()
  })

  it('shows the northern hint only for the selected voice vais1000', async () => {
    const samples = sine(1)
    rs.mocked(startMicrophone).mockImplementation(async (onStop) => {
      const session = {
        recorder: {
          stop: () => onStop({ url: 'blob:repeat-north', samples, sampleRate: 16000 }),
          state: 'recording',
          stream: { getTracks: () => [] },
        },
        release: rs.fn(),
      }
      return session as unknown as CaptureSession
    })
    await openRepeat('vais1000')
    fireEvent.click(screen.getByRole('button', { name: 'Aufnehmen' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Stopp' }))
    await screen.findByTestId('repeat-feedback')
    expect(screen.getByText('Nördliche Stimme. Ein Hinweis, keine Note.')).toBeTruthy()
  })

  it('does not say the timings are missing while they are still loading', async () => {
    const samples = sine(1.2)
    let release: (value: { start: number; end: number }[] | null) => void = () => undefined
    rs.mocked(decodeContourFile).mockResolvedValue({ samples, sampleRate: 16000 })
    rs.mocked(loadAlignment).mockImplementation(
      () =>
        new Promise((resolve) => {
          release = resolve
        }),
    )
    rs.mocked(startMicrophone).mockImplementation(async (onStop) => {
      const session = {
        recorder: {
          stop: () => onStop({ url: 'blob:repeat-wait', samples, sampleRate: 16000 }),
          state: 'recording',
          stream: { getTracks: () => [] },
        },
        release: rs.fn(),
      }
      return session as unknown as CaptureSession
    })
    await openRepeat()
    fireEvent.click(screen.getByRole('button', { name: 'Aufnehmen' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Stopp' }))
    await screen.findByTestId('repeat-feedback')
    await waitFor(() => expect(rs.mocked(loadAlignment).mock.calls.length).toBeGreaterThan(0))
    expect(screen.queryByText('Keine Wortzeiten für diese Stimme.')).toBeNull()
    const speech = String(rs.mocked(loadAlignment).mock.calls.at(-1)?.[1] ?? '')
    const count = Math.max(1, splitWords(speech).length)
    release(Array.from({ length: count }, (_, index) => ({ start: index * 0.02, end: index * 0.02 + 0.01 })))
    await waitFor(() => expect(screen.queryByText('Keine Wortzeiten für diese Stimme.')).toBeNull())
  })

  it('hides the northern hint when the selected voice is vivos-22', async () => {
    const samples = sine(1)
    rs.mocked(startMicrophone).mockImplementation(async (onStop) => {
      const session = {
        recorder: {
          stop: () => onStop({ url: 'blob:repeat-south', samples, sampleRate: 16000 }),
          state: 'recording',
          stream: { getTracks: () => [] },
        },
        release: rs.fn(),
      }
      return session as unknown as CaptureSession
    })
    await openRepeat('vivos-22')
    fireEvent.click(screen.getByRole('button', { name: 'Aufnehmen' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Stopp' }))
    await screen.findByTestId('repeat-feedback')
    expect(screen.queryByText('Nördliche Stimme. Ein Hinweis, keine Note.')).toBeNull()
  })

  it('stops the model and disables listen while the microphone is open', async () => {
    let releaseMic: (session: CaptureSession) => void = () => undefined
    rs.mocked(startMicrophone).mockImplementation(
      () =>
        new Promise((resolve) => {
          releaseMic = resolve
        }),
    )
    await openRepeat()
    fireEvent.click(screen.getByRole('button', { name: 'Aufnehmen' }))
    expect(rs.mocked(stopClip)).toHaveBeenCalled()
    await waitFor(() => expect((screen.getByRole('button', { name: 'Anhören' }) as HTMLButtonElement).disabled).toBe(true))
    expect(screen.queryByRole('button', { name: 'Stopp' })).toBeNull()
    releaseMic({
      recorder: { stop: rs.fn(), state: 'recording', stream: { getTracks: () => [] } },
      release: rs.fn(),
    } as unknown as CaptureSession)
    expect(await screen.findByRole('button', { name: 'Stopp' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Weiter' })).toBeNull()
    expect((screen.getByRole('button', { name: 'Anhören' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('keeps colours and both bars across three takes of Nochmal', async () => {
    const sampleRate = 16000
    const length = Math.floor(sampleRate * 1.2)
    const samples = new Float32Array(length)
    let phase = 0
    for (let index = 0; index < length; index += 1) {
      const hz = 140 + 140 * (index / length)
      phase += (2 * Math.PI * hz) / sampleRate
      samples[index] = Math.sin(phase) * 0.8
    }
    rs.mocked(decodeContourFile).mockResolvedValue({ samples, sampleRate })
    rs.mocked(loadAlignment).mockImplementation(async (_file, speech) => {
      const count = Math.max(1, splitWords(speech).length)
      const width = 1.05 / count
      return Array.from({ length: count }, (_, index) => ({ start: 0.05 + index * width, end: 0.05 + (index + 1) * width - 0.02 }))
    })
    rs.mocked(startMicrophone).mockImplementation(async (onStop) => {
      const session = {
        recorder: {
          stop: () => onStop({ url: 'blob:practice-again', samples, sampleRate }),
          state: 'recording',
          stream: { getTracks: () => [] },
        },
        release: rs.fn(),
      }
      return session as unknown as CaptureSession
    })
    await openRepeat()
    for (let take = 0; take < 3; take += 1) {
      fireEvent.click(await screen.findByRole('button', { name: take === 0 ? 'Aufnehmen' : 'Nochmal' }))
      fireEvent.click(await screen.findByRole('button', { name: 'Stopp' }))
      const melody = await screen.findByTestId('melody-bar')
      expect(melody.getAttribute('data-state')).toBeTruthy()
      expect(screen.getByTestId('rhythm-bar').getAttribute('data-state')).toBeTruthy()
      expect(document.querySelector('.word-chip[data-color="green"], .word-chip[data-color="yellow"], .word-chip[data-color="red"]')).toBeTruthy()
    }
  })
})
