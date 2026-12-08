// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useRepeatTake } from './use-repeat-take'

class FakeRecorder {
  static last: FakeRecorder | null = null
  state = 'inactive'
  mimeType = 'audio/webm'
  stream = { getTracks: () => [{ stop: vi.fn() }] }
  private listeners = new Map<string, Array<() => void>>()

  constructor() {
    FakeRecorder.last = this
  }

  addEventListener(type: string, listener: () => void): void {
    const list = this.listeners.get(type) ?? []
    list.push(listener)
    this.listeners.set(type, list)
  }

  start(): void {
    this.state = 'recording'
  }

  stop = vi.fn(() => {
    if (this.state === 'inactive') return
    this.state = 'inactive'
    for (const listener of this.listeners.get('stop') ?? []) listener()
  })
}

function Harness() {
  const take = useRepeatTake()
  return (
    <div>
      <span data-testid="state">{take.state}</span>
      <span data-testid="url">{take.take?.url ?? ''}</span>
      <button type="button" onClick={() => void take.start()}>
        start
      </button>
      <button type="button" onClick={() => take.reset()}>
        reset
      </button>
    </div>
  )
}

function installMicrophone(): void {
  FakeRecorder.last = null
  vi.stubGlobal('MediaRecorder', FakeRecorder)
  vi.stubGlobal(
    'AudioContext',
    class {
      decodeAudioData = vi.fn(async () => ({
        numberOfChannels: 1,
        length: 16,
        sampleRate: 16000,
        getChannelData: () => new Float32Array(16),
      }))
      close = vi.fn(async () => undefined)
    },
  )
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia: vi.fn(async () => ({ getTracks: () => [{ stop: vi.fn() }] })) },
  })
}

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('useRepeatTake', () => {
  it('reports denied when the microphone permission fails', async () => {
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn(async () => {
          throw new Error('denied')
        }),
      },
    })
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'start' }))
    await waitFor(() => expect(screen.getByTestId('state').textContent).toBe('denied'))
  })

  it('reports unsupported when the browser has no microphone', async () => {
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: undefined })
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'start' }))
    await waitFor(() => expect(screen.getByTestId('state').textContent).toBe('unsupported'))
  })

  it('stops the take after 15 seconds', async () => {
    vi.useFakeTimers()
    installMicrophone()
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'start' }))
    await act(async () => {
      await Promise.resolve()
    })
    expect(screen.getByTestId('state').textContent).toBe('recording')
    await vi.advanceTimersByTimeAsync(14_999)
    expect(FakeRecorder.last?.stop).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(FakeRecorder.last?.stop).toHaveBeenCalledOnce()
  })

  it('revokes the object URL on reset', async () => {
    installMicrophone()
    const revoke = vi.fn()
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:take')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(revoke)
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'start' }))
    await waitFor(() => expect(screen.getByTestId('state').textContent).toBe('recording'))
    FakeRecorder.last?.stop()
    await waitFor(() => expect(screen.getByTestId('url').textContent).toBe('blob:take'))
    fireEvent.click(screen.getByRole('button', { name: 'reset' }))
    expect(revoke).toHaveBeenCalledWith('blob:take')
    expect(screen.getByTestId('url').textContent).toBe('')
    expect(screen.getByTestId('state').textContent).toBe('idle')
  })
})
